use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};
use crate::settings::HotkeyConfig;

static HOTKEYS_REGISTERED: AtomicBool = AtomicBool::new(false);
static HOTKEY_ERROR: std::sync::OnceLock<String> = std::sync::OnceLock::new();

/// Register all global hotkeys for the application using default configuration
pub fn register_hotkeys(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let app_handle = app.clone();

    // Parse shortcuts - store them for comparison
    let toggle_recording: Shortcut = "ctrl+shift+space".parse()?;
    let auto_paste: Shortcut = "ctrl+shift+v".parse()?;
    let export_result: Shortcut = "ctrl+shift+e".parse()?;
    let open_settings: Shortcut = "ctrl+shift+s".parse()?;

    // Clone shortcuts for the closure
    let toggle_recording_clone = toggle_recording;
    let auto_paste_clone = auto_paste;
    let export_result_clone = export_result;
    let open_settings_clone = open_settings;

    let shortcuts = [
        toggle_recording,
        auto_paste,
        export_result,
        open_settings,
    ];

    // Unregister all existing shortcuts first to avoid conflicts
    let _ = app.global_shortcut().unregister_all();

    // Register handler for all shortcuts
    app.global_shortcut().on_shortcuts(shortcuts, move |_app, shortcut, event| {
        if event.state == ShortcutState::Pressed {
            // Match against the actual shortcut objects for reliable comparison
            let event_name = if *shortcut == toggle_recording_clone {
                "hotkey:toggle-recording"
            } else if *shortcut == auto_paste_clone {
                "hotkey:auto-paste"
            } else if *shortcut == export_result_clone {
                "hotkey:export"
            } else if *shortcut == open_settings_clone {
                "hotkey:settings"
            } else {
                return;
            };

            // Emit event to frontend
            if let Some(window) = app_handle.get_webview_window("main") {
                let _ = window.emit(event_name, ());
                // Show and focus window when hotkey is pressed
                let _ = window.show();
                let _ = window.set_focus();
            }
        }
    })?;

    HOTKEYS_REGISTERED.store(true, Ordering::SeqCst);
    Ok(())
}

/// Register hotkeys from settings configuration
pub fn register_hotkeys_from_settings(
    app: &AppHandle,
    hotkeys: Vec<HotkeyConfig>,
) -> Result<(), Box<dyn std::error::Error>> {
    let app_handle = app.clone();

    // Unregister all existing shortcuts first
    let _ = app.global_shortcut().unregister_all();

    // Collect enabled hotkeys and their parsed shortcuts
    let mut shortcuts: Vec<Shortcut> = Vec::new();
    let mut shortcut_actions: Vec<(Shortcut, String)> = Vec::new();

    for config in hotkeys {
        if config.enabled {
            match config.shortcut.to_lowercase().parse::<Shortcut>() {
                Ok(parsed) => {
                    shortcuts.push(parsed);
                    shortcut_actions.push((parsed, config.action.clone()));
                }
                Err(e) => {
                    eprintln!("Failed to parse shortcut '{}': {}", config.shortcut, e);
                }
            }
        }
    }

    if shortcuts.is_empty() {
        return Ok(());
    }

    // Clone for the closure
    let actions = shortcut_actions.clone();

    // Register handler for all shortcuts
    app.global_shortcut().on_shortcuts(shortcuts, move |_app, shortcut, event| {
        if event.state == ShortcutState::Pressed {
            // Find the matching action
            for (s, action) in &actions {
                if shortcut == s {
                    let event_name = format!("hotkey:{}", action);

                    // Emit event to frontend
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.emit(&event_name, ());
                        // Show and focus window when hotkey is pressed
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                    break;
                }
            }
        }
    })?;

    HOTKEYS_REGISTERED.store(true, Ordering::SeqCst);
    Ok(())
}

/// Update all hotkeys from settings (called when settings change)
#[tauri::command]
pub async fn update_hotkeys(
    app: AppHandle,
    hotkeys: Vec<HotkeyConfig>,
) -> Result<(), String> {
    register_hotkeys_from_settings(&app, hotkeys)
        .map_err(|e| e.to_string())
}

/// Register a custom hotkey at runtime
#[tauri::command]
pub async fn register_custom_hotkey(
    app: AppHandle,
    shortcut: String,
    event_name: String,
) -> Result<(), String> {
    let parsed: Shortcut = shortcut.parse().map_err(|e| format!("Invalid shortcut: {}", e))?;

    let app_handle = app.clone();
    let event = event_name.clone();

    app.global_shortcut()
        .on_shortcut(parsed, move |_app, _shortcut, ev| {
            if ev.state == ShortcutState::Pressed {
                if let Some(window) = app_handle.get_webview_window("main") {
                    let _ = window.emit(&event, ());
                }
            }
        })
        .map_err(|e| e.to_string())?;

    app.global_shortcut()
        .register(parsed)
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Unregister a hotkey
#[tauri::command]
pub async fn unregister_hotkey(app: AppHandle, shortcut: String) -> Result<(), String> {
    let parsed: Shortcut = shortcut.parse().map_err(|e| format!("Invalid shortcut: {}", e))?;

    app.global_shortcut()
        .unregister(parsed)
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Check if a shortcut is valid (can be parsed)
#[tauri::command]
pub async fn validate_shortcut(shortcut: String) -> Result<bool, String> {
    match shortcut.to_lowercase().parse::<Shortcut>() {
        Ok(_) => Ok(true),
        Err(e) => Err(format!("Invalid shortcut: {}", e)),
    }
}

/// Check if hotkeys are available
#[tauri::command]
pub fn are_hotkeys_available() -> Result<bool, String> {
    Ok(HOTKEYS_REGISTERED.load(Ordering::SeqCst))
}

/// Get hotkey registration error if any
#[tauri::command]
pub fn get_hotkey_error() -> Option<String> {
    HOTKEY_ERROR.get().cloned()
}
