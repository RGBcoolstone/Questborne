#[tauri::command]
fn desktop_runtime() -> String {
    format!("{}-{}", std::env::consts::OS, std::env::consts::ARCH)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![desktop_runtime])
        .run(tauri::generate_context!())
        .expect("error while running Questborne Desktop");
}
