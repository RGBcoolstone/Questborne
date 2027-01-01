use serde::{Deserialize, Serialize};
use std::fs;
use tauri::{AppHandle, Manager};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct DesktopRuntime {
    app_version: &'static str,
    operating_system: &'static str,
    architecture: &'static str,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DesktopSettings {
    presence_status: String,
}

impl Default for DesktopSettings {
    fn default() -> Self {
        Self {
            presence_status: "invisible".to_string(),
        }
    }
}


const KEYRING_SERVICE: &str = "com.coolstone.questborne.desktop";

#[tauri::command]
fn store_desktop_refresh_token(refresh_token: String) -> Result<(), String> {
    if refresh_token.len() < 20 || refresh_token.len() > 8192 {
        return Err("Invalid desktop credential.".to_string());
    }
    #[cfg(windows)]
    {
        let entry = keyring::Entry::new(KEYRING_SERVICE, "firebase-refresh-token")
            .map_err(|_| "Windows Credential Manager is unavailable.".to_string())?;
        entry.set_password(&refresh_token)
            .map_err(|_| "Could not save the session in Windows Credential Manager.".to_string())
    }
    #[cfg(not(windows))]
    {
        let _ = refresh_token;
        Err("Secure desktop credential storage is currently supported on Windows only.".to_string())
    }
}

#[tauri::command]
fn has_desktop_refresh_token() -> Result<bool, String> {
    #[cfg(windows)]
    {
        let entry = keyring::Entry::new(KEYRING_SERVICE, "firebase-refresh-token")
            .map_err(|_| "Windows Credential Manager is unavailable.".to_string())?;
        match entry.get_password() {
            Ok(_) => Ok(true),
            Err(keyring::Error::NoEntry) => Ok(false),
            Err(_) => Err("Could not inspect the session in Windows Credential Manager.".to_string()),
        }
    }
    #[cfg(not(windows))]
    {
        Err("Secure desktop credential storage is currently supported on Windows only.".to_string())
    }
}

#[tauri::command]
fn clear_desktop_refresh_token() -> Result<(), String> {
    #[cfg(windows)]
    {
        let entry = keyring::Entry::new(KEYRING_SERVICE, "firebase-refresh-token")
            .map_err(|_| "Windows Credential Manager is unavailable.".to_string())?;
        match entry.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(_) => Err("Could not remove the session from Windows Credential Manager.".to_string()),
        }
    }
    #[cfg(not(windows))]
    {
        Err("Secure desktop credential storage is currently supported on Windows only.".to_string())
    }
}


#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct DesktopRestoreResponse {
    custom_token: Option<String>,
    refresh_token: Option<String>,
    error: Option<String>,
}

#[tauri::command]
async fn restore_desktop_session() -> Result<String, String> {
    #[cfg(windows)]
    {
        let entry = keyring::Entry::new(KEYRING_SERVICE, "firebase-refresh-token")
            .map_err(|_| "Windows Credential Manager is unavailable.".to_string())?;
        let refresh_token = entry.get_password()
            .map_err(|_| "No saved Questborne desktop session was found.".to_string())?;
        let response = reqwest::Client::new()
            .post("https://questborne-git-feature-mivax-a-8a8802-natpro123x-7221s-projects.vercel.app/api/desktop")
            .json(&serde_json::json!({ "action": "restore", "refreshToken": refresh_token }))
            .send().await
            .map_err(|_| "Could not reach Questborne to restore this desktop session.".to_string())?;
        let status = response.status();
        let body = response.json::<DesktopRestoreResponse>().await
            .map_err(|_| "Questborne returned an invalid session response.".to_string())?;
        if !status.is_success() {
            if status == reqwest::StatusCode::UNAUTHORIZED || status == reqwest::StatusCode::FORBIDDEN {
                let _ = entry.delete_credential();
            }
            return Err(body.error.unwrap_or_else(|| "This desktop session could not be restored.".to_string()));
        }
        let refresh_token = body.refresh_token
            .ok_or_else(|| "Questborne did not return a refreshed desktop credential.".to_string())?;
        entry.set_password(&refresh_token)
            .map_err(|_| "Could not update the credential in Windows Credential Manager.".to_string())?;
        body.custom_token.ok_or_else(|| "Questborne did not return a desktop session.".to_string())
    }
    #[cfg(not(windows))]
    {
        Err("Secure desktop session restoration is currently supported on Windows only.".to_string())
    }
}

fn settings_file(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    let directory = app.path().app_config_dir().map_err(|error| error.to_string())?;
    fs::create_dir_all(&directory).map_err(|error| error.to_string())?;
    Ok(directory.join("settings.json"))
}

#[tauri::command]
fn desktop_runtime() -> DesktopRuntime {
    DesktopRuntime {
        app_version: env!("CARGO_PKG_VERSION"),
        operating_system: std::env::consts::OS,
        architecture: std::env::consts::ARCH,
    }
}

#[tauri::command]
fn load_desktop_settings(app: AppHandle) -> Result<DesktopSettings, String> {
    let path = settings_file(&app)?;
    if !path.exists() {
        return Ok(DesktopSettings::default());
    }

    let contents = fs::read_to_string(path).map_err(|error| error.to_string())?;
    serde_json::from_str(&contents).map_err(|error| error.to_string())
}

#[tauri::command]
fn save_desktop_settings(app: AppHandle, settings: DesktopSettings) -> Result<(), String> {
    const ALLOWED_STATUSES: [&str; 5] = ["online", "studying", "gaming", "away", "invisible"];
    if !ALLOWED_STATUSES.contains(&settings.presence_status.as_str()) {
        return Err("Unsupported Presence status".to_string());
    }

    let path = settings_file(&app)?;
    let contents = serde_json::to_vec_pretty(&settings).map_err(|error| error.to_string())?;
    fs::write(path, contents).map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            desktop_runtime,
            load_desktop_settings,
            save_desktop_settings,
            store_desktop_refresh_token,
            has_desktop_refresh_token,
            restore_desktop_session,
            clear_desktop_refresh_token
        ])
        .run(tauri::generate_context!())
        .expect("error while running Questborne Desktop");
}
