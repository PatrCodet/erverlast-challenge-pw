use enigo::{Direction, Enigo, Key, Keyboard, Settings};
use tauri::AppHandle;
use tauri_plugin_clipboard_manager::ClipboardExt;

/// Copy text to the system clipboard
#[tauri::command]
pub async fn copy_to_clipboard(app: AppHandle, text: String) -> Result<(), String> {
    app.clipboard()
        .write_text(&text)
        .map_err(|e| format!("Failed to copy to clipboard: {}", e))?;

    Ok(())
}

/// Auto-paste: Copy text to clipboard and simulate Ctrl+V / Cmd+V
///
/// This function copies the text to clipboard and then simulates
/// a paste keystroke to insert the text into the active window.
#[tauri::command]
pub async fn auto_paste(app: AppHandle, text: String) -> Result<(), String> {
    // First, copy text to clipboard
    app.clipboard()
        .write_text(&text)
        .map_err(|e| format!("Failed to copy to clipboard: {}", e))?;

    // Small delay to ensure clipboard is ready
    tokio::time::sleep(tokio::time::Duration::from_millis(100)).await;

    // Simulate paste keystroke using enigo
    simulate_paste()?;

    Ok(())
}

/// Simulate Ctrl+V (Windows/Linux) or Cmd+V (macOS) using enigo
fn simulate_paste() -> Result<(), String> {
    let mut enigo = Enigo::new(&Settings::default())
        .map_err(|e| format!("Failed to initialize keyboard simulation: {}", e))?;

    #[cfg(target_os = "macos")]
    let modifier = Key::Meta; // Cmd key on macOS

    #[cfg(not(target_os = "macos"))]
    let modifier = Key::Control; // Ctrl key on Windows/Linux

    // Press modifier key
    enigo
        .key(modifier, Direction::Press)
        .map_err(|e| format!("Failed to press modifier key: {}", e))?;

    // Press and release 'v'
    enigo
        .key(Key::Unicode('v'), Direction::Click)
        .map_err(|e| format!("Failed to press 'v' key: {}", e))?;

    // Release modifier key
    enigo
        .key(modifier, Direction::Release)
        .map_err(|e| format!("Failed to release modifier key: {}", e))?;

    Ok(())
}
