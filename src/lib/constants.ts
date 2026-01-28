// ============================================
// API & Network Timing
// ============================================

/** Default timeout for API requests in milliseconds */
export const API_TIMEOUT_MS = 60000;

/** Timeout for transcription API requests (longer due to audio processing) */
export const TRANSCRIPTION_TIMEOUT_MS = 120000;

/** Timeout for enrichment API requests */
export const ENRICHMENT_TIMEOUT_MS = 30000;

/** Debounce delay for settings auto-save in milliseconds */
export const SETTINGS_SAVE_DEBOUNCE_MS = 500;

/** Retry delay for failed API requests in milliseconds */
export const API_RETRY_DELAY_MS = 1000;

/** Maximum number of API retry attempts */
export const API_MAX_RETRIES = 3;

// ============================================
// Recording Limits
// ============================================

/** Maximum recording duration in seconds (5 minutes) */
export const MAX_RECORDING_DURATION_SECONDS = 300;

/** Minimum recording duration in seconds */
export const MIN_RECORDING_DURATION_SECONDS = 1;

/** Default segment duration for continuous recording in seconds */
export const DEFAULT_CONTINUOUS_SEGMENT_DURATION_SECONDS = 60;

/** Minimum segment duration for continuous recording in seconds */
export const MIN_CONTINUOUS_SEGMENT_DURATION_SECONDS = 10;

/** Maximum segment duration for continuous recording in seconds */
export const MAX_CONTINUOUS_SEGMENT_DURATION_SECONDS = 600;

// ============================================
// Audio Constraints
// ============================================

/** Maximum audio file size in bytes (25MB) */
export const MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024;

/** Allowed audio MIME types for transcription */
export const ALLOWED_AUDIO_TYPES = [
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/mp4',
  'audio/mp4;codecs=aac',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'audio/mpeg',
  'audio/mp3',
];

/** Preferred audio format for recording */
export const PREFERRED_AUDIO_FORMAT = 'audio/webm;codecs=opus';

/** Audio sample rate in Hz */
export const AUDIO_SAMPLE_RATE = 16000;

/** Audio bit depth */
export const AUDIO_BIT_DEPTH = 16;

// ============================================
// History & Cache Limits
// ============================================

/** Maximum number of items in transcription history */
export const MAX_HISTORY_ITEMS = 20;

/** Maximum number of entries in the enrichment cache */
export const MAX_CACHE_ENTRIES = 100;

/** Default cache TTL in days */
export const DEFAULT_CACHE_TTL_DAYS = 7;

/** Maximum cache TTL in days */
export const MAX_CACHE_TTL_DAYS = 365;

/** Maximum number of clipboard history items */
export const MAX_CLIPBOARD_HISTORY_ITEMS = 100;

/** Default clipboard history size */
export const DEFAULT_CLIPBOARD_HISTORY_SIZE = 10;

// ============================================
// UI Constants
// ============================================

/** Amplification factor for audio level visualization */
export const AUDIO_LEVEL_AMPLIFICATION = 5;

/** Minimum audio level threshold to show activity */
export const AUDIO_LEVEL_THRESHOLD = 0.01;

/** Animation duration for UI transitions in milliseconds */
export const ANIMATION_DURATION_MS = 200;

/** Toast notification duration in milliseconds */
export const TOAST_DURATION_MS = 3000;

/** Toast duration for error messages */
export const TOAST_ERROR_DURATION_MS = 5000;

/** Default widget position */
export const DEFAULT_WIDGET_POSITION = { x: 100, y: 100 };

// ============================================
// Template Constraints
// ============================================

/** Maximum template name length */
export const MAX_TEMPLATE_NAME_LENGTH = 100;

/** Maximum template description length */
export const MAX_TEMPLATE_DESCRIPTION_LENGTH = 500;

/** Maximum template prompt length */
export const MAX_TEMPLATE_PROMPT_LENGTH = 5000;

/** Maximum number of custom templates */
export const MAX_CUSTOM_TEMPLATES = 50;

// ============================================
// Speaker Identification
// ============================================

/** Maximum number of enrolled speakers */
export const MAX_ENROLLED_SPEAKERS = 10;

/** Minimum enrollment audio duration in seconds */
export const MIN_ENROLLMENT_DURATION_SECONDS = 5;

/** Maximum enrollment audio duration in seconds */
export const MAX_ENROLLMENT_DURATION_SECONDS = 60;

/** Speaker embedding dimension */
export const SPEAKER_EMBEDDING_DIMENSION = 256;

// ============================================
// Journal & Statistics
// ============================================

/** Maximum journal entries per day */
export const MAX_JOURNAL_ENTRIES_PER_DAY = 50;

/** Maximum number of tags per journal entry */
export const MAX_TAGS_PER_ENTRY = 20;

/** Maximum tag length */
export const MAX_TAG_LENGTH = 50;

/** Statistics retention period in days */
export const STATS_RETENTION_DAYS = 365;

// ============================================
// Ollama / Offline LLM
// ============================================

/** Default Ollama endpoint */
export const DEFAULT_OLLAMA_ENDPOINT = 'http://localhost:11434';

/** Default Ollama model */
export const DEFAULT_OLLAMA_MODEL = 'llama2';

/** Ollama connection timeout in milliseconds */
export const OLLAMA_TIMEOUT_MS = 120000;

// ============================================
// Integrations
// ============================================

/** Maximum webhook URL length */
export const MAX_WEBHOOK_URL_LENGTH = 2048;

/** Maximum file path length */
export const MAX_FILE_PATH_LENGTH = 4096;

// ============================================
// Keyboard Shortcuts
// ============================================

/** Default hotkey for toggle recording */
export const DEFAULT_HOTKEY_TOGGLE_RECORDING = 'Ctrl+Shift+Space';

/** Default hotkey for auto-paste */
export const DEFAULT_HOTKEY_AUTO_PASTE = 'Ctrl+Shift+V';

/** Default hotkey for export */
export const DEFAULT_HOTKEY_EXPORT = 'Ctrl+Shift+E';

/** Default hotkey for settings */
export const DEFAULT_HOTKEY_SETTINGS = 'Ctrl+Shift+S';

// ============================================
// Validation Patterns
// ============================================

/** ISO date format regex (YYYY-MM-DD) */
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** UUID format regex */
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Semantic version format regex */
export const SEMVER_PATTERN = /^\d+\.\d+\.\d+(-[a-zA-Z0-9]+)?$/;

// ============================================
// Feature Flags (for development)
// ============================================

/** Enable debug logging */
export const DEBUG_MODE = process.env.NODE_ENV === 'development';

/** Enable performance monitoring */
export const PERF_MONITORING_ENABLED = process.env.NODE_ENV === 'development';
