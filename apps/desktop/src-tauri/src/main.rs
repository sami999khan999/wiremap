// No console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod folders;
mod scan;

use tauri::Manager;

fn main() {
    tauri::Builder::default()
        // First, so a second start ends before it does anything else.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .manage(folders::Folders::default())
        .invoke_handler(tauri::generate_handler![
            folders::list_folders,
            folders::pick_folder,
            folders::forget_folder,
            scan::read_folder,
        ])
        .run(tauri::generate_context!())
        .expect("Wiremap could not start");
}
