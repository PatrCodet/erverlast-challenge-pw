use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

/// Maximum allowed audio file size (10 MB)
const MAX_AUDIO_SIZE: usize = 10 * 1024 * 1024;

/// Minimum audio file size to be considered valid (1 KB)
const MIN_AUDIO_SIZE: usize = 1024;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpeakerProfile {
    pub id: String,
    pub name: String,
    pub enrollment_audio_path: String,
    pub enrolled_at: i64,
    pub color: Option<String>,
}

fn get_speakers_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;

    let speakers_dir = app_dir.join("speakers");

    if !speakers_dir.exists() {
        fs::create_dir_all(&speakers_dir)
            .map_err(|e| format!("Failed to create speakers directory: {}", e))?;
    }

    Ok(speakers_dir)
}

/// Validate speaker ID format
fn validate_speaker_id(id: &str) -> Result<(), String> {
    if id.is_empty() {
        return Err("Speaker ID cannot be empty".to_string());
    }
    if id.len() > 128 {
        return Err("Speaker ID is too long (max 128 characters)".to_string());
    }
    // Prevent path traversal attacks
    if id.contains("..") || id.contains('/') || id.contains('\\') {
        return Err("Speaker ID contains invalid characters".to_string());
    }
    Ok(())
}

/// Validate speaker name
fn validate_speaker_name(name: &str) -> Result<(), String> {
    if name.is_empty() {
        return Err("Speaker name cannot be empty".to_string());
    }
    if name.len() > 256 {
        return Err("Speaker name is too long (max 256 characters)".to_string());
    }
    Ok(())
}

/// Validate audio data
fn validate_audio_data(audio_data: &[u8]) -> Result<(), String> {
    if audio_data.is_empty() {
        return Err("Audio data cannot be empty".to_string());
    }
    if audio_data.len() < MIN_AUDIO_SIZE {
        return Err(format!(
            "Audio data too small: {} bytes (minimum: {} bytes). Recording may be too short.",
            audio_data.len(),
            MIN_AUDIO_SIZE
        ));
    }
    if audio_data.len() > MAX_AUDIO_SIZE {
        return Err(format!(
            "Audio data too large: {} bytes (maximum: {} bytes)",
            audio_data.len(),
            MAX_AUDIO_SIZE
        ));
    }
    Ok(())
}

/// Enroll a new speaker by saving their audio sample
#[tauri::command]
pub async fn enroll_speaker(
    app: AppHandle,
    id: String,
    name: String,
    audio_data: Vec<u8>,
) -> Result<SpeakerProfile, String> {
    // Validate all inputs before proceeding
    validate_speaker_id(&id)?;
    validate_speaker_name(&name)?;
    validate_audio_data(&audio_data)?;

    let speakers_dir = get_speakers_dir(&app)?;

    // Save audio file
    let audio_filename = format!("{}.webm", id);
    let audio_path = speakers_dir.join(&audio_filename);

    fs::write(&audio_path, audio_data)
        .map_err(|e| format!("Failed to save enrollment audio: {}", e))?;

    let profile = SpeakerProfile {
        id,
        name,
        enrollment_audio_path: audio_path.to_string_lossy().to_string(),
        enrolled_at: chrono::Utc::now().timestamp_millis(),
        color: None,
    };

    Ok(profile)
}

/// Delete a speaker's enrollment data
#[tauri::command]
pub async fn delete_speaker_enrollment(
    app: AppHandle,
    speaker_id: String,
) -> Result<(), String> {
    // Validate speaker ID to prevent path traversal
    validate_speaker_id(&speaker_id)?;

    let speakers_dir = get_speakers_dir(&app)?;
    let audio_path = speakers_dir.join(format!("{}.webm", speaker_id));

    if audio_path.exists() {
        fs::remove_file(&audio_path)
            .map_err(|e| format!("Failed to delete enrollment audio: {}", e))?;
    }

    Ok(())
}

/// Get enrollment audio data for a speaker
#[tauri::command]
pub async fn get_speaker_enrollment_audio(
    app: AppHandle,
    speaker_id: String,
) -> Result<Vec<u8>, String> {
    // Validate speaker ID to prevent path traversal
    validate_speaker_id(&speaker_id)?;

    let speakers_dir = get_speakers_dir(&app)?;
    let audio_path = speakers_dir.join(format!("{}.webm", speaker_id));

    if !audio_path.exists() {
        return Err("Enrollment audio not found".to_string());
    }

    fs::read(&audio_path)
        .map_err(|e| format!("Failed to read enrollment audio: {}", e))
}

/// Check if speaker enrollment exists
#[tauri::command]
pub async fn speaker_enrollment_exists(
    app: AppHandle,
    speaker_id: String,
) -> Result<bool, String> {
    // Validate speaker ID to prevent path traversal
    validate_speaker_id(&speaker_id)?;

    let speakers_dir = get_speakers_dir(&app)?;
    let audio_path = speakers_dir.join(format!("{}.webm", speaker_id));
    Ok(audio_path.exists())
}
