use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize)]
pub struct TranscriptionResult {
    pub text: String,
    pub language: Option<String>,
}

/// Get the default models directory
fn get_models_dir() -> PathBuf {
    // Use app data directory or fallback to current directory
    if let Some(data_dir) = dirs::data_local_dir() {
        data_dir.join("vision-of-language").join("models")
    } else {
        PathBuf::from("models")
    }
}

/// Get the full path to a model file
fn get_model_path(model_name: &str) -> PathBuf {
    let models_dir = get_models_dir();
    let filename = if model_name.ends_with(".bin") {
        model_name.to_string()
    } else {
        format!("ggml-{}.bin", model_name)
    };
    models_dir.join(filename)
}

/// Check if whisper feature is enabled
#[tauri::command]
pub async fn is_whisper_available() -> bool {
    cfg!(feature = "whisper")
}

/// Check if a whisper model exists locally
#[tauri::command]
pub async fn check_model_exists(model_name: String) -> Result<bool, String> {
    let model_path = get_model_path(&model_name);
    Ok(model_path.exists())
}

/// Get the models directory path
#[tauri::command]
pub async fn get_models_directory() -> Result<String, String> {
    let models_dir = get_models_dir();
    // Create directory if it doesn't exist
    if !models_dir.exists() {
        std::fs::create_dir_all(&models_dir)
            .map_err(|e| format!("Failed to create models directory: {}", e))?;
    }
    Ok(models_dir.to_string_lossy().to_string())
}

/// Transcribe audio using Whisper.cpp (offline mode)
/// Only available when compiled with the "whisper" feature
#[tauri::command]
pub async fn transcribe_offline(
    audio_path: String,
    model_name: Option<String>,
) -> Result<TranscriptionResult, String> {
    #[cfg(feature = "whisper")]
    {
        transcribe_with_whisper(audio_path, model_name).await
    }

    #[cfg(not(feature = "whisper"))]
    {
        let _ = (audio_path, model_name); // Suppress unused warnings
        Err(
            "Offline transcription is not enabled. The app needs to be compiled with LLVM installed. \
            See the Setup Guide for instructions on how to enable offline mode.".to_string()
        )
    }
}

#[cfg(feature = "whisper")]
async fn transcribe_with_whisper(
    audio_path: String,
    model_name: Option<String>,
) -> Result<TranscriptionResult, String> {
    use whisper_rs::{FullParams, SamplingStrategy, WhisperContext, WhisperContextParameters};

    let audio_path = PathBuf::from(&audio_path);

    // Validate that audio file exists
    if !audio_path.exists() {
        return Err(format!("Audio file not found: {}", audio_path.display()));
    }

    let model_name = model_name.unwrap_or_else(|| "base.en".to_string());
    let model_path = get_model_path(&model_name);

    // Check if model exists
    if !model_path.exists() {
        return Err(format!(
            "Whisper model not found: {}. Please download the model and place it in: {}",
            model_name,
            get_models_dir().display()
        ));
    }

    // Load audio file
    let audio_data = load_audio_file(&audio_path)
        .map_err(|e| format!("Failed to load audio file: {}", e))?;

    // Create whisper context
    let model_path_str = model_path
        .to_str()
        .ok_or_else(|| format!("Model path contains invalid UTF-8: {}", model_path.display()))?;

    let ctx = WhisperContext::new_with_params(
        model_path_str,
        WhisperContextParameters::default(),
    )
    .map_err(|e| format!("Failed to load whisper model: {}", e))?;

    // Create state
    let mut state = ctx
        .create_state()
        .map_err(|e| format!("Failed to create whisper state: {}", e))?;

    // Configure parameters
    let mut params = FullParams::new(SamplingStrategy::Greedy { best_of: 1 });
    params.set_print_special(false);
    params.set_print_progress(false);
    params.set_print_realtime(false);
    params.set_print_timestamps(false);
    params.set_suppress_blank(true);
    params.set_language(Some("auto")); // Auto-detect language

    // Run transcription
    state
        .full(params, &audio_data)
        .map_err(|e| format!("Transcription failed: {}", e))?;

    // Extract text from segments
    let num_segments = state
        .full_n_segments()
        .map_err(|e| format!("Failed to get segments: {}", e))?;

    let mut text = String::new();
    for i in 0..num_segments {
        if let Ok(segment) = state.full_get_segment_text(i) {
            text.push_str(&segment);
            text.push(' ');
        }
    }

    // Try to detect language (if available)
    let language = state.full_lang_id().ok().and_then(|lang_id| {
        whisper_rs::get_lang_str(lang_id).map(|s| s.to_string())
    });

    Ok(TranscriptionResult {
        text: text.trim().to_string(),
        language,
    })
}

#[cfg(feature = "whisper")]
/// Load and convert audio file to f32 samples at 16kHz mono
fn load_audio_file(path: &PathBuf) -> Result<Vec<f32>, Box<dyn std::error::Error>> {
    let reader = hound::WavReader::open(path)?;
    let spec = reader.spec();

    // Read samples
    let samples: Vec<f32> = match spec.sample_format {
        hound::SampleFormat::Float => {
            reader.into_samples::<f32>().filter_map(Result::ok).collect()
        }
        hound::SampleFormat::Int => {
            let bits = spec.bits_per_sample;
            let max_val = (1 << (bits - 1)) as f32;
            reader
                .into_samples::<i32>()
                .filter_map(Result::ok)
                .map(|s| s as f32 / max_val)
                .collect()
        }
    };

    // Convert to mono if stereo
    let mono_samples = if spec.channels == 2 {
        samples
            .chunks(2)
            .filter_map(|chunk| {
                // Safely get both channels, skip if chunk is incomplete
                let left = chunk.first()?;
                let right = chunk.get(1).unwrap_or(left);
                Some((left + right) / 2.0)
            })
            .collect()
    } else {
        samples
    };

    // Resample to 16kHz if needed
    let target_rate = 16000;
    if spec.sample_rate != target_rate {
        // Validate sample rate before resampling
        if spec.sample_rate == 0 {
            return Err("Invalid audio file: sample rate is 0".into());
        }
        let resampled = resample(&mono_samples, spec.sample_rate, target_rate);
        if resampled.is_empty() && !mono_samples.is_empty() {
            return Err("Failed to resample audio: resampling produced no output".into());
        }
        Ok(resampled)
    } else {
        Ok(mono_samples)
    }
}

#[cfg(feature = "whisper")]
/// Simple linear resampling
///
/// # Arguments
/// * `samples` - Input audio samples
/// * `from_rate` - Source sample rate in Hz
/// * `to_rate` - Target sample rate in Hz (must be non-zero)
///
/// # Returns
/// Resampled audio samples, or empty vector if inputs are invalid
fn resample(samples: &[f32], from_rate: u32, to_rate: u32) -> Vec<f32> {
    // Guard against division by zero and invalid inputs
    if to_rate == 0 {
        eprintln!("Warning: resample called with to_rate=0, returning empty samples");
        return Vec::new();
    }
    if from_rate == 0 {
        eprintln!("Warning: resample called with from_rate=0, returning empty samples");
        return Vec::new();
    }
    if samples.is_empty() {
        return Vec::new();
    }

    let ratio = from_rate as f64 / to_rate as f64;
    let new_len = (samples.len() as f64 / ratio) as usize;

    // Guard against edge case where new_len could be 0
    if new_len == 0 {
        return Vec::new();
    }

    (0..new_len)
        .map(|i| {
            let src_idx = i as f64 * ratio;
            let idx = src_idx as usize;
            let frac = src_idx - idx as f64;

            let s0 = samples.get(idx).copied().unwrap_or(0.0);
            let s1 = samples.get(idx + 1).copied().unwrap_or(s0);

            s0 + (s1 - s0) * frac as f32
        })
        .collect()
}
