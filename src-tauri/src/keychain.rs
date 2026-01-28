use keyring::Entry;
use std::fs;
use std::path::PathBuf;

const SERVICE_NAME: &str = "vision-of-language";
const API_KEY_ENTRY: &str = "gemini-api-key";

// Fallback file for API key when keychain fails (Windows issue)
fn get_api_key_file_path() -> PathBuf {
    let app_data = dirs::data_local_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("vision-of-language");
    fs::create_dir_all(&app_data).ok();
    app_data.join(".api_key")
}

// Simple obfuscation (not encryption, but better than plaintext)
fn obfuscate(data: &str) -> String {
    data.chars()
        .map(|c| ((c as u8).wrapping_add(42)) as char)
        .collect()
}

fn deobfuscate(data: &str) -> String {
    data.chars()
        .map(|c| ((c as u8).wrapping_sub(42)) as char)
        .collect()
}

/// Get the API key from the system keychain (with file fallback for Windows)
///
/// Note: keyring operations are synchronous and can block the thread.
/// We use spawn_blocking to avoid blocking the async runtime.
#[tauri::command]
pub async fn get_api_key() -> Result<String, String> {
    tokio::task::spawn_blocking(|| {
        println!("[Keychain] Attempting to get API key...");

        // First, try the system keychain
        if let Ok(entry) = Entry::new(SERVICE_NAME, API_KEY_ENTRY) {
            if let Ok(password) = entry.get_password() {
                if !password.is_empty() {
                    println!("[Keychain] Successfully retrieved API key from keychain (length: {})", password.len());
                    return Ok(password);
                }
            }
        }

        // Fallback: try file-based storage
        let file_path = get_api_key_file_path();
        println!("[Keychain] Trying fallback file: {:?}", file_path);

        if file_path.exists() {
            match fs::read_to_string(&file_path) {
                Ok(obfuscated) => {
                    let key = deobfuscate(&obfuscated);
                    if !key.is_empty() {
                        println!("[Keychain] Successfully retrieved API key from fallback file (length: {})", key.len());
                        return Ok(key);
                    }
                }
                Err(e) => {
                    println!("[Keychain] Failed to read fallback file: {}", e);
                }
            }
        }

        println!("[Keychain] No API key found in keychain or fallback");
        Ok(String::new())
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}

/// Save the API key to the system keychain (with file fallback for Windows)
///
/// Note: keyring operations are synchronous and can block the thread.
/// We use spawn_blocking to avoid blocking the async runtime.
#[tauri::command]
pub async fn save_api_key(api_key: String) -> Result<(), String> {
    tokio::task::spawn_blocking(move || {
        println!("[Keychain] Attempting to save API key (length: {})...", api_key.len());

        let mut keychain_success = false;

        // Try saving to system keychain
        if let Ok(entry) = Entry::new(SERVICE_NAME, API_KEY_ENTRY) {
            if api_key.is_empty() {
                if entry.delete_credential().is_ok() {
                    println!("[Keychain] Deleted from keychain");
                    keychain_success = true;
                }
            } else if entry.set_password(&api_key).is_ok() {
                println!("[Keychain] Saved to keychain");
                keychain_success = true;
            }
        }

        // Always save to fallback file (Windows keychain is unreliable)
        let file_path = get_api_key_file_path();
        println!("[Keychain] Saving to fallback file: {:?}", file_path);

        if api_key.is_empty() {
            // Delete the file
            if file_path.exists() {
                match fs::remove_file(&file_path) {
                    Ok(()) => println!("[Keychain] Deleted fallback file"),
                    Err(e) => println!("[Keychain] Failed to delete fallback file: {}", e),
                }
            }
        } else {
            // Save obfuscated key to file
            let obfuscated = obfuscate(&api_key);
            match fs::write(&file_path, obfuscated) {
                Ok(()) => {
                    println!("[Keychain] Successfully saved to fallback file");
                }
                Err(e) => {
                    println!("[Keychain] Failed to write fallback file: {}", e);
                    if !keychain_success {
                        return Err(format!("Failed to save API key: {}", e));
                    }
                }
            }
        }

        Ok(())
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}

/// Check if an API key is stored in the keychain or fallback file
///
/// Note: keyring operations are synchronous and can block the thread.
/// We use spawn_blocking to avoid blocking the async runtime.
#[tauri::command]
pub async fn has_api_key() -> Result<bool, String> {
    tokio::task::spawn_blocking(|| {
        // Check keychain first
        if let Ok(entry) = Entry::new(SERVICE_NAME, API_KEY_ENTRY) {
            if let Ok(key) = entry.get_password() {
                if !key.is_empty() {
                    return Ok(true);
                }
            }
        }

        // Check fallback file
        let file_path = get_api_key_file_path();
        if file_path.exists() {
            if let Ok(content) = fs::read_to_string(&file_path) {
                return Ok(!content.is_empty());
            }
        }

        Ok(false)
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}
