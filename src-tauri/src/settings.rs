use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};
use tauri_plugin_store::StoreExt;

const SETTINGS_FILE: &str = "settings.json";

// ============================================
// Hotkey Configuration
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HotkeyConfig {
    pub id: String,
    pub action: String,
    pub shortcut: String,
    pub enabled: bool,
    pub label: String,
}

impl Default for HotkeyConfig {
    fn default() -> Self {
        Self {
            id: String::new(),
            action: String::new(),
            shortcut: String::new(),
            enabled: false,
            label: String::new(),
        }
    }
}

fn default_hotkeys() -> Vec<HotkeyConfig> {
    vec![
        HotkeyConfig { id: "hk-toggle-recording".into(), action: "toggle-recording".into(), shortcut: "Ctrl+Shift+Space".into(), enabled: true, label: "Toggle Recording".into() },
        HotkeyConfig { id: "hk-auto-paste".into(), action: "auto-paste".into(), shortcut: "Ctrl+Shift+V".into(), enabled: true, label: "Auto-Paste".into() },
        HotkeyConfig { id: "hk-export".into(), action: "export".into(), shortcut: "Ctrl+Shift+E".into(), enabled: true, label: "Export".into() },
        HotkeyConfig { id: "hk-settings".into(), action: "settings".into(), shortcut: "Ctrl+Shift+S".into(), enabled: true, label: "Open Settings".into() },
        HotkeyConfig { id: "hk-clip-1".into(), action: "clipboard-history-1".into(), shortcut: "Ctrl+Shift+1".into(), enabled: true, label: "Clipboard Slot 1".into() },
        HotkeyConfig { id: "hk-clip-2".into(), action: "clipboard-history-2".into(), shortcut: "Ctrl+Shift+2".into(), enabled: true, label: "Clipboard Slot 2".into() },
        HotkeyConfig { id: "hk-clip-3".into(), action: "clipboard-history-3".into(), shortcut: "Ctrl+Shift+3".into(), enabled: true, label: "Clipboard Slot 3".into() },
        HotkeyConfig { id: "hk-clip-4".into(), action: "clipboard-history-4".into(), shortcut: "Ctrl+Shift+4".into(), enabled: true, label: "Clipboard Slot 4".into() },
        HotkeyConfig { id: "hk-clip-5".into(), action: "clipboard-history-5".into(), shortcut: "Ctrl+Shift+5".into(), enabled: true, label: "Clipboard Slot 5".into() },
        HotkeyConfig { id: "hk-clip-6".into(), action: "clipboard-history-6".into(), shortcut: "Ctrl+Shift+6".into(), enabled: false, label: "Clipboard Slot 6".into() },
        HotkeyConfig { id: "hk-clip-7".into(), action: "clipboard-history-7".into(), shortcut: "Ctrl+Shift+7".into(), enabled: false, label: "Clipboard Slot 7".into() },
        HotkeyConfig { id: "hk-clip-8".into(), action: "clipboard-history-8".into(), shortcut: "Ctrl+Shift+8".into(), enabled: false, label: "Clipboard Slot 8".into() },
        HotkeyConfig { id: "hk-clip-9".into(), action: "clipboard-history-9".into(), shortcut: "Ctrl+Shift+9".into(), enabled: false, label: "Clipboard Slot 9".into() },
        HotkeyConfig { id: "hk-clip-0".into(), action: "clipboard-history-0".into(), shortcut: "Ctrl+Shift+0".into(), enabled: false, label: "Clipboard Slot 10".into() },
        HotkeyConfig { id: "hk-widget".into(), action: "toggle-widget".into(), shortcut: "Ctrl+Shift+W".into(), enabled: false, label: "Toggle Widget".into() },
        HotkeyConfig { id: "hk-continuous".into(), action: "start-continuous".into(), shortcut: "Ctrl+Shift+C".into(), enabled: false, label: "Start Continuous Recording".into() },
        HotkeyConfig { id: "hk-bookmark".into(), action: "add-bookmark".into(), shortcut: "Ctrl+Shift+B".into(), enabled: false, label: "Add Bookmark".into() },
    ]
}

// ============================================
// Template System
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Template {
    pub id: String,
    pub name: String,
    pub description: String,
    pub prompt: String,
    pub icon: String,
    pub category: String,
    pub created_at: i64,
    pub is_built_in: bool,
}

// ============================================
// Speaker Profiles
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpeakerProfile {
    pub id: String,
    pub name: String,
    pub enrollment_audio_path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub voice_embedding: Option<Vec<f32>>,
    pub enrolled_at: i64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
}

// ============================================
// Widget Position
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetPosition {
    pub x: f64,
    pub y: f64,
}

impl Default for WidgetPosition {
    fn default() -> Self {
        Self { x: 100.0, y: 100.0 }
    }
}

// ============================================
// Integration Settings
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotionIntegration {
    pub enabled: bool,
    pub api_key: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub default_database_id: Option<String>,
}

impl Default for NotionIntegration {
    fn default() -> Self {
        Self {
            enabled: false,
            api_key: String::new(),
            default_database_id: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ObsidianIntegration {
    pub enabled: bool,
    pub vault_path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub default_folder: Option<String>,
}

impl Default for ObsidianIntegration {
    fn default() -> Self {
        Self {
            enabled: false,
            vault_path: String::new(),
            default_folder: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SlackIntegration {
    pub enabled: bool,
    pub webhook_url: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub default_channel: Option<String>,
}

impl Default for SlackIntegration {
    fn default() -> Self {
        Self {
            enabled: false,
            webhook_url: String::new(),
            default_channel: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TeamsIntegration {
    pub enabled: bool,
    pub webhook_url: String,
}

impl Default for TeamsIntegration {
    fn default() -> Self {
        Self {
            enabled: false,
            webhook_url: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalendarIntegration {
    pub enabled: bool,
    pub provider: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub calendar_id: Option<String>,
    #[serde(default)]
    pub use_google_api: Option<bool>,
}

impl Default for CalendarIntegration {
    fn default() -> Self {
        Self {
            enabled: false,
            provider: "none".to_string(),
            calendar_id: None,
            use_google_api: None,
        }
    }
}

// ============================================
// Google OAuth Config
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleOAuthConfig {
    #[serde(default)]
    pub client_id: String,
    #[serde(default)]
    pub client_secret: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub access_token: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub refresh_token: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub token_expiry: Option<i64>,
}

impl Default for GoogleOAuthConfig {
    fn default() -> Self {
        Self {
            client_id: String::new(),
            client_secret: String::new(),
            access_token: None,
            refresh_token: None,
            token_expiry: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct IntegrationSettings {
    #[serde(default)]
    pub notion: NotionIntegration,
    #[serde(default)]
    pub obsidian: ObsidianIntegration,
    #[serde(default)]
    pub slack: SlackIntegration,
    #[serde(default)]
    pub teams: TeamsIntegration,
    #[serde(default)]
    pub calendar: CalendarIntegration,
}

// ============================================
// Main Settings Struct
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    // Existing settings
    #[serde(default)]
    pub api_key: String,

    #[serde(default = "default_transcription_mode")]
    pub transcription_mode: String,

    #[serde(default = "default_whisper_model")]
    pub whisper_model: String,

    #[serde(default)]
    pub auto_paste_enabled: bool,

    #[serde(default)]
    pub always_on_top: bool,

    #[serde(default = "default_selected_mode")]
    pub selected_mode: String,

    #[serde(default = "default_sounds_enabled")]
    pub sounds_enabled: bool,

    #[serde(default = "default_theme")]
    pub theme: String,

    // Hotkeys
    #[serde(default = "default_hotkeys")]
    pub custom_hotkeys: Vec<HotkeyConfig>,

    // Templates
    #[serde(default)]
    pub templates: Vec<Template>,

    #[serde(skip_serializing_if = "Option::is_none")]
    pub selected_template_id: Option<String>,

    // Clipboard History
    #[serde(default = "default_clipboard_history_enabled")]
    pub clipboard_history_enabled: bool,

    #[serde(default = "default_clipboard_history_size")]
    pub clipboard_history_size: u32,

    // Ollama / Offline LLM
    #[serde(default)]
    pub ollama_enabled: bool,

    #[serde(default = "default_ollama_endpoint")]
    pub ollama_endpoint: String,

    #[serde(default = "default_ollama_model")]
    pub ollama_model: String,

    #[serde(default = "default_ollama_fallback")]
    pub ollama_fallback_to_gemini: bool,

    // Floating Widget
    #[serde(default)]
    pub floating_widget_enabled: bool,

    #[serde(default)]
    pub floating_widget_position: WidgetPosition,

    // Multi-Speaker
    #[serde(default)]
    pub multi_speaker_enabled: bool,

    #[serde(default)]
    pub enrolled_speakers: Vec<SpeakerProfile>,

    // Journal
    #[serde(default)]
    pub journal_enabled: bool,

    // Continuous Recording
    #[serde(default)]
    pub continuous_recording_enabled: bool,

    #[serde(default = "default_continuous_segment_duration")]
    pub continuous_segment_duration: u32,

    // Context Detection
    #[serde(default)]
    pub context_detection_enabled: bool,

    // Integrations
    #[serde(default)]
    pub integrations: IntegrationSettings,

    // Google OAuth
    #[serde(default, rename = "googleOAuth")]
    pub google_oauth: GoogleOAuthConfig,

    // Cache
    #[serde(default = "default_enrichment_cache_enabled")]
    pub enrichment_cache_enabled: bool,

    #[serde(default = "default_enrichment_cache_ttl")]
    pub enrichment_cache_ttl: u32,

    // Follow-up Questions
    #[serde(default)]
    pub follow_up_questions_enabled: bool,

    // Translate target language
    #[serde(default = "default_translate_target_language")]
    pub translate_target_language: String,
}

// ============================================
// Default Functions
// ============================================

fn default_transcription_mode() -> String {
    "online".to_string()
}

fn default_whisper_model() -> String {
    "base.en".to_string()
}

fn default_selected_mode() -> String {
    "note".to_string()
}

fn default_theme() -> String {
    "dark".to_string()
}

fn default_sounds_enabled() -> bool {
    true
}

fn default_clipboard_history_enabled() -> bool {
    true
}

fn default_clipboard_history_size() -> u32 {
    10
}

fn default_ollama_endpoint() -> String {
    "http://localhost:11434".to_string()
}

fn default_ollama_model() -> String {
    "llama2".to_string()
}

fn default_ollama_fallback() -> bool {
    true
}

fn default_continuous_segment_duration() -> u32 {
    60
}

fn default_enrichment_cache_enabled() -> bool {
    true
}

fn default_enrichment_cache_ttl() -> u32 {
    7
}

fn default_translate_target_language() -> String {
    "English".to_string()
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            api_key: String::new(),
            transcription_mode: default_transcription_mode(),
            whisper_model: default_whisper_model(),
            auto_paste_enabled: false,
            always_on_top: false,
            selected_mode: default_selected_mode(),
            sounds_enabled: default_sounds_enabled(),
            theme: default_theme(),
            custom_hotkeys: default_hotkeys(),
            templates: Vec::new(),
            selected_template_id: None,
            clipboard_history_enabled: default_clipboard_history_enabled(),
            clipboard_history_size: default_clipboard_history_size(),
            ollama_enabled: false,
            ollama_endpoint: default_ollama_endpoint(),
            ollama_model: default_ollama_model(),
            ollama_fallback_to_gemini: default_ollama_fallback(),
            floating_widget_enabled: false,
            floating_widget_position: WidgetPosition::default(),
            multi_speaker_enabled: false,
            enrolled_speakers: Vec::new(),
            journal_enabled: false,
            continuous_recording_enabled: false,
            continuous_segment_duration: default_continuous_segment_duration(),
            context_detection_enabled: false,
            integrations: IntegrationSettings::default(),
            google_oauth: GoogleOAuthConfig::default(),
            enrichment_cache_enabled: default_enrichment_cache_enabled(),
            enrichment_cache_ttl: default_enrichment_cache_ttl(),
            follow_up_questions_enabled: false,
            translate_target_language: default_translate_target_language(),
        }
    }
}

// ============================================
// Tauri Commands
// ============================================

/// Initialize settings on app startup
pub fn init_settings(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let store = app.store(SETTINGS_FILE)?;

    // Load existing settings or create defaults
    if store.get("settings").is_none() {
        let default_settings = Settings::default();
        store.set("settings", serde_json::to_value(&default_settings)?);
        store.save()?;
    }

    Ok(())
}

/// Get current settings
#[tauri::command]
pub async fn get_settings(app: AppHandle) -> Result<Settings, String> {
    let store = app.store(SETTINGS_FILE).map_err(|e| e.to_string())?;

    match store.get("settings") {
        Some(value) => {
            serde_json::from_value(value.clone())
                .map_err(|e| format!("Failed to parse settings: {}", e))
        }
        None => Ok(Settings::default()),
    }
}

/// Save settings
#[tauri::command]
pub async fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    let store = app.store(SETTINGS_FILE).map_err(|e| e.to_string())?;

    let value = serde_json::to_value(&settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;

    store.set("settings", value);
    store.save().map_err(|e| format!("Failed to save settings: {}", e))?;

    // Apply always-on-top setting
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_always_on_top(settings.always_on_top);
    }

    Ok(())
}

// ============================================
// Notes Storage
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: String,
    pub title: String,
    pub content: String,
    pub date: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub time: Option<String>,
    pub color: String,
    pub created_at: i64,
    pub updated_at: i64,
    #[serde(default)]
    pub completed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub completed_at: Option<i64>,
    #[serde(default)]
    pub synced_to_google: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub google_event_id: Option<String>,
}

/// Get all notes
#[tauri::command]
pub async fn get_notes(app: AppHandle) -> Result<Vec<Note>, String> {
    let store = app.store(SETTINGS_FILE).map_err(|e| e.to_string())?;

    match store.get("notes") {
        Some(value) => {
            serde_json::from_value(value.clone())
                .map_err(|e| format!("Failed to parse notes: {}", e))
        }
        None => Ok(Vec::new()),
    }
}

/// Save all notes
#[tauri::command]
pub async fn save_notes(app: AppHandle, notes: Vec<Note>) -> Result<(), String> {
    let store = app.store(SETTINGS_FILE).map_err(|e| e.to_string())?;

    let value = serde_json::to_value(&notes)
        .map_err(|e| format!("Failed to serialize notes: {}", e))?;

    store.set("notes", value);
    store.save().map_err(|e| format!("Failed to save notes: {}", e))?;

    Ok(())
}
