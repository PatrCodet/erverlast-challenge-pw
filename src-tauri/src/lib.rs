mod clipboard;
mod hotkeys;
mod keychain;
mod settings;
mod speaker;
mod whisper;
mod widget;

#[allow(unused_imports)]
use tauri::Manager;

/// Application error type for graceful error handling
#[derive(Debug)]
pub enum AppError {
    TauriError(tauri::Error),
    SetupError(String),
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            AppError::TauriError(e) => write!(f, "Tauri error: {}", e),
            AppError::SetupError(msg) => write!(f, "Setup error: {}", msg),
        }
    }
}

impl std::error::Error for AppError {}

impl From<tauri::Error> for AppError {
    fn from(err: tauri::Error) -> Self {
        AppError::TauriError(err)
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    if let Err(e) = run_app() {
        eprintln!("Fatal error: {}", e);
        // Log to file for post-mortem analysis
        log_fatal_error(&e);
        std::process::exit(1);
    }
}

/// Main application runner with proper error handling
fn run_app() -> Result<(), AppError> {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .setup(|app| {
            // Register global hotkeys
            if let Err(e) = hotkeys::register_hotkeys(app.handle()) {
                eprintln!("Warning: Failed to register hotkeys: {}. Global shortcuts may not work.", e);
            }

            // Initialize settings
            settings::init_settings(app.handle())?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            clipboard::copy_to_clipboard,
            clipboard::auto_paste,
            settings::get_settings,
            settings::save_settings,
            settings::get_notes,
            settings::save_notes,
            whisper::transcribe_offline,
            whisper::check_model_exists,
            whisper::get_models_directory,
            whisper::is_whisper_available,
            hotkeys::register_custom_hotkey,
            hotkeys::unregister_hotkey,
            hotkeys::update_hotkeys,
            hotkeys::validate_shortcut,
            hotkeys::are_hotkeys_available,
            hotkeys::get_hotkey_error,
            keychain::get_api_key,
            keychain::save_api_key,
            keychain::has_api_key,
            widget::show_widget,
            widget::hide_widget,
            widget::close_widget,
            widget::toggle_widget,
            widget::set_widget_position,
            widget::is_widget_visible,
            speaker::enroll_speaker,
            speaker::delete_speaker_enrollment,
            speaker::get_speaker_enrollment_audio,
            speaker::speaker_enrollment_exists,
        ])
        .run(tauri::generate_context!())?;

    Ok(())
}

/// Log fatal errors to a file for debugging
fn log_fatal_error(error: &AppError) {
    // Attempt to write error to a log file in the user's data directory
    if let Some(data_dir) = dirs::data_local_dir() {
        let log_dir = data_dir.join("vision-of-language").join("logs");
        if std::fs::create_dir_all(&log_dir).is_ok() {
            let log_file = log_dir.join("crash.log");
            let timestamp = chrono::Utc::now().format("%Y-%m-%d %H:%M:%S UTC");
            let log_entry = format!("[{}] Fatal error: {}\n", timestamp, error);
            // Append to existing log or create new one
            if let Ok(mut file) = std::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(&log_file)
            {
                use std::io::Write;
                let _ = file.write_all(log_entry.as_bytes());
            }
        }
    }
}
