use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

const WIDGET_LABEL: &str = "widget";
const WIDGET_WIDTH: f64 = 80.0;
const WIDGET_HEIGHT: f64 = 80.0;

/// Create or show the floating widget window
#[tauri::command]
pub async fn show_widget(app: AppHandle, x: f64, y: f64) -> Result<(), String> {
    // Check if widget window already exists
    if let Some(window) = app.get_webview_window(WIDGET_LABEL) {
        // Window exists, just show and focus it
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
        return Ok(());
    }

    // Create new widget window
    let url = WebviewUrl::App("/widget".into());

    WebviewWindowBuilder::new(&app, WIDGET_LABEL, url)
        .title("Vision of Language Widget")
        .inner_size(WIDGET_WIDTH, WIDGET_HEIGHT)
        .position(x, y)
        .decorations(false)
        .always_on_top(true)
        .transparent(true)
        .skip_taskbar(true)
        .resizable(false)
        .visible(true)
        .build()
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Hide the widget window
#[tauri::command]
pub async fn hide_widget(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(WIDGET_LABEL) {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Close the widget window
#[tauri::command]
pub async fn close_widget(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(WIDGET_LABEL) {
        window.close().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Toggle widget visibility
#[tauri::command]
pub async fn toggle_widget(app: AppHandle, x: f64, y: f64) -> Result<bool, String> {
    if let Some(window) = app.get_webview_window(WIDGET_LABEL) {
        let is_visible = window.is_visible().map_err(|e| e.to_string())?;
        if is_visible {
            window.hide().map_err(|e| e.to_string())?;
            return Ok(false);
        } else {
            window.show().map_err(|e| e.to_string())?;
            window.set_focus().map_err(|e| e.to_string())?;
            return Ok(true);
        }
    }

    // Widget doesn't exist, create it
    show_widget(app, x, y).await?;
    Ok(true)
}

/// Update widget position
#[tauri::command]
pub async fn set_widget_position(app: AppHandle, x: f64, y: f64) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(WIDGET_LABEL) {
        window
            .set_position(tauri::Position::Physical(tauri::PhysicalPosition {
                x: x as i32,
                y: y as i32,
            }))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Get widget visibility status
#[tauri::command]
pub async fn is_widget_visible(app: AppHandle) -> Result<bool, String> {
    if let Some(window) = app.get_webview_window(WIDGET_LABEL) {
        return window.is_visible().map_err(|e| e.to_string());
    }
    Ok(false)
}
