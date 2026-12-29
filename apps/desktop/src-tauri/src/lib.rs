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
        .invoke_handler(tauri::generate_handler![
            desktop_runtime,
            load_desktop_settings,
            save_desktop_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while running Questborne Desktop");
}
