export type EnrichmentMode =
  | 'note'
  | 'email'
  | 'tasks'
  | 'summary'
  | 'polish'
  | 'translate'
  | 'code'
  | 'template'; // For custom templates

export type TranscriptionMode = 'online' | 'offline';

export type TranslateLanguage =
  | 'English'
  | 'German'
  | 'Spanish'
  | 'French'
  | 'Italian'
  | 'Portuguese'
  | 'Japanese'
  | 'Chinese'
  | 'Korean'
  | 'Arabic'
  | 'Russian'
  | 'Hindi'
  | 'Dutch'
  | 'Polish'
  | 'Turkish'
  | 'Swedish'
  | 'Czech'
  | 'Romanian'
  | 'Ukrainian';

export const TRANSLATE_LANGUAGES: { id: TranslateLanguage; label: string; flag: string }[] = [
  { id: 'English', label: 'English', flag: '🇬🇧' },
  { id: 'German', label: 'Deutsch', flag: '🇩🇪' },
  { id: 'Spanish', label: 'Español', flag: '🇪🇸' },
  { id: 'French', label: 'Français', flag: '🇫🇷' },
  { id: 'Italian', label: 'Italiano', flag: '🇮🇹' },
  { id: 'Portuguese', label: 'Português', flag: '🇵🇹' },
  { id: 'Japanese', label: '日本語', flag: '🇯🇵' },
  { id: 'Chinese', label: '中文', flag: '🇨🇳' },
  { id: 'Korean', label: '한국어', flag: '🇰🇷' },
  { id: 'Arabic', label: 'العربية', flag: '🇸🇦' },
  { id: 'Russian', label: 'Русский', flag: '🇷🇺' },
  { id: 'Hindi', label: 'हिन्दी', flag: '🇮🇳' },
  { id: 'Dutch', label: 'Nederlands', flag: '🇳🇱' },
  { id: 'Polish', label: 'Polski', flag: '🇵🇱' },
  { id: 'Turkish', label: 'Türkçe', flag: '🇹🇷' },
  { id: 'Swedish', label: 'Svenska', flag: '🇸🇪' },
  { id: 'Czech', label: 'Čeština', flag: '🇨🇿' },
  { id: 'Romanian', label: 'Română', flag: '🇷🇴' },
  { id: 'Ukrainian', label: 'Українська', flag: '🇺🇦' },
];

export type Theme = 'dark' | 'light';

// ============================================
// Hotkey Configuration
// ============================================

export type HotkeyAction =
  | 'toggle-recording'
  | 'auto-paste'
  | 'export'
  | 'settings'
  | 'clipboard-history-1'
  | 'clipboard-history-2'
  | 'clipboard-history-3'
  | 'clipboard-history-4'
  | 'clipboard-history-5'
  | 'clipboard-history-6'
  | 'clipboard-history-7'
  | 'clipboard-history-8'
  | 'clipboard-history-9'
  | 'clipboard-history-0'
  | 'toggle-widget'
  | 'start-continuous'
  | 'add-bookmark';

export interface HotkeyConfig {
  id: string;
  action: HotkeyAction;
  shortcut: string;
  enabled: boolean;
  label: string;
}

// ============================================
// Template System
// ============================================

export type TemplateCategory = 'work' | 'social' | 'personal' | 'custom';

export interface Template {
  id: string;
  name: string;
  description: string;
  prompt: string;
  icon: string;
  category: TemplateCategory;
  createdAt: number;
  isBuiltIn: boolean;
}

export interface TemplateVariable {
  name: string;
  description: string;
  defaultValue?: string;
}

// ============================================
// Speaker Profiles & Multi-Speaker
// ============================================

export interface SpeakerProfile {
  id: string;
  name: string;
  enrollmentAudioPath: string;
  voiceEmbedding?: number[]; // Stored as regular array for JSON serialization
  enrolledAt: number;
  color?: string; // For UI differentiation
}

export interface SpeakerSegment {
  speakerId: string;
  speakerName: string;
  text: string;
  startTime: number;
  endTime: number;
}

export interface DiarizedTranscript {
  segments: SpeakerSegment[];
  fullText: string;
}

// ============================================
// Clipboard History
// ============================================

export interface ClipboardHistoryItem {
  id: string;
  text: string;
  mode: EnrichmentMode;
  timestamp: number;
  pinned: boolean;
  templateId?: string;
}

// ============================================
// Voice Journal
// ============================================

export type MoodType = 'positive' | 'neutral' | 'negative';

export interface JournalEntry {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  transcript: string;
  enrichedText: string;
  mood?: MoodType;
  moodScore?: number; // -1 to 1
  tags: string[];
  audioPath?: string;
  duration?: number;
}

// ============================================
// Notes with Calendar
// ============================================

export type NoteColor = 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'orange';

export const NOTE_COLORS: { id: NoteColor; hex: string; label: string }[] = [
  { id: 'blue', hex: '#3B82F6', label: 'Blau' },
  { id: 'green', hex: '#10B981', label: 'Grün' },
  { id: 'yellow', hex: '#F59E0B', label: 'Gelb' },
  { id: 'red', hex: '#EF4444', label: 'Rot' },
  { id: 'purple', hex: '#8B5CF6', label: 'Lila' },
  { id: 'orange', hex: '#F97316', label: 'Orange' },
];

export interface Note {
  id: string;
  title: string;
  content: string;
  date: string; // ISO date YYYY-MM-DD
  time?: string; // HH:MM format
  color: NoteColor;
  createdAt: number; // Unix timestamp
  updatedAt: number;
  completed?: boolean;
  completedAt?: number; // Unix timestamp when marked as done
  syncedToGoogle?: boolean;
  googleEventId?: string;
}

// ============================================
// Statistics
// ============================================

export interface DailyStats {
  date: string;
  wordCount: number;
  recordingCount: number;
  totalDuration: number; // in seconds
  modeUsage: Partial<Record<EnrichmentMode, number>>;
}

export interface UsageStats {
  totalWords: number;
  totalRecordings: number;
  totalDuration: number;
  modeUsage: Record<EnrichmentMode, number>;
  dailyStats: Record<string, DailyStats>;
  streakDays: number;
  lastActiveDate: string;
}

// ============================================
// Integrations
// ============================================

export interface NotionIntegration {
  enabled: boolean;
  apiKey: string;
  defaultDatabaseId?: string;
}

export interface ObsidianIntegration {
  enabled: boolean;
  vaultPath: string;
  defaultFolder?: string;
}

export interface SlackIntegration {
  enabled: boolean;
  webhookUrl: string;
  defaultChannel?: string;
}

export interface TeamsIntegration {
  enabled: boolean;
  webhookUrl: string;
}

export interface CalendarIntegration {
  enabled: boolean;
  provider: 'google' | 'outlook' | 'apple' | 'none';
  calendarId?: string;
  useGoogleApi?: boolean;
}

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: number; // Unix timestamp ms
}

export interface IntegrationSettings {
  notion: NotionIntegration;
  obsidian: ObsidianIntegration;
  slack: SlackIntegration;
  teams: TeamsIntegration;
  calendar: CalendarIntegration;
}

// ============================================
// Audio Features
// ============================================

export interface AudioBookmark {
  id: string;
  timestamp: number; // Position in recording (ms)
  label?: string;
  color?: string;
}

export interface RecordingSegment {
  id: string;
  startTime: number;
  endTime: number;
  audioBlob?: Blob;
  transcript?: string;
  processed: boolean;
}

// ============================================
// Continuous Recording Sessions
// ============================================

export interface ContinuousRecordingSegment {
  id: string;
  segmentIndex: number;
  startTime: number;
  endTime: number;
  transcript: string;
  enrichedText: string;
  processedAt: number;
}

export interface ContinuousRecordingSession {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  totalDuration: number;
  mode: EnrichmentMode;
  segments: ContinuousRecordingSegment[];
  fullText: string;
  isComplete: boolean;
}

// ============================================
// Enrichment Cache
// ============================================

export interface CacheEntry {
  hash: string;
  mode: EnrichmentMode;
  result: string;
  createdAt: number;
  expiresAt: number;
}

// ============================================
// Ollama / Offline LLM
// ============================================

export interface OllamaConfig {
  enabled: boolean;
  endpoint: string;
  model: string;
  fallbackToGemini: boolean;
}

// ============================================
// Floating Widget
// ============================================

export interface WidgetPosition {
  x: number;
  y: number;
}

// ============================================
// Context Detection
// ============================================

export type DetectedContext =
  | 'email'
  | 'meeting'
  | 'task'
  | 'social'
  | 'code'
  | 'general';

export interface ContextSuggestion {
  detectedContext: DetectedContext;
  suggestedMode: EnrichmentMode;
  confidence: number;
}

// ============================================
// AI Chat Types
// ============================================

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  action?: ChatAction;
}

export type ChatActionType = 'open_panel' | 'show_item' | 'search' | 'explain' | 'change_setting';

export interface ChatAction {
  type: ChatActionType;
  target?: string;
  params?: Record<string, unknown>;
  executed?: boolean;
}

export interface ChatContext {
  // Data counts
  historyCount: number;
  journalCount: number;
  clipboardCount: number;
  sessionsCount: number;
  templateCount: number;

  // Statistics
  totalWords: number;
  totalRecordings: number;
  streakDays: number;
  mostUsedMode: EnrichmentMode | null;

  // Recent data
  recentHistory: { mode: EnrichmentMode; timestamp: number; preview: string }[];
  recentJournal: { date: string; mood?: MoodType; preview: string }[];
  recentSessions: { name: string; date: string; duration: number; segmentCount: number; preview: string; isComplete: boolean }[];
  recentNotes: { title: string; date: string; color: NoteColor; completed: boolean; preview: string }[];

  // Data counts (continued)
  notesCount: number;

  // Current state
  currentMode: EnrichmentMode;
  isRecording: boolean;
  hasResult: boolean;

  // Feature settings (enabled/disabled)
  journalEnabled: boolean;
  continuousEnabled: boolean;
  clipboardHistoryEnabled: boolean;
  ollamaEnabled: boolean;
  multiSpeakerEnabled: boolean;
  contextDetectionEnabled: boolean;
  followUpQuestionsEnabled: boolean;
  autoPasteEnabled: boolean;
  soundsEnabled: boolean;

  // Configuration
  transcriptionMode: TranscriptionMode;
  hasApiKey: boolean;
}

// ============================================
// Extended Settings Interface
// ============================================

export interface Settings {
  // Existing settings
  apiKey: string;
  transcriptionMode: TranscriptionMode;
  whisperModel: string;
  autoPasteEnabled: boolean;
  alwaysOnTop: boolean;
  selectedMode: EnrichmentMode;
  soundsEnabled: boolean;
  theme: Theme;

  // Hotkeys
  customHotkeys: HotkeyConfig[];

  // Templates
  templates: Template[];
  selectedTemplateId?: string;

  // Clipboard History
  clipboardHistoryEnabled: boolean;
  clipboardHistorySize: number;

  // Ollama / Offline LLM
  ollamaEnabled: boolean;
  ollamaEndpoint: string;
  ollamaModel: string;
  ollamaFallbackToGemini: boolean;

  // Floating Widget
  floatingWidgetEnabled: boolean;
  floatingWidgetPosition: WidgetPosition;

  // Multi-Speaker
  multiSpeakerEnabled: boolean;
  enrolledSpeakers: SpeakerProfile[];

  // Journal
  journalEnabled: boolean;

  // Continuous Recording
  continuousRecordingEnabled: boolean;
  continuousSegmentDuration: number; // in seconds

  // Context Detection
  contextDetectionEnabled: boolean;

  // Integrations
  integrations: IntegrationSettings;

  // Google OAuth
  googleOAuth: GoogleOAuthConfig;

  // Cache
  enrichmentCacheEnabled: boolean;
  enrichmentCacheTTL: number; // in days

  // Follow-up Questions
  followUpQuestionsEnabled: boolean;

  // Translate target language
  translateTargetLanguage: TranslateLanguage;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  originalText: string;
  enrichedText: string;
  mode: EnrichmentMode;
}

export interface TranscriptionResult {
  text: string;
  language?: string;
}

export interface ModeConfig {
  id: EnrichmentMode;
  label: string;
  icon: string;
  description: string;
  shortcut: string;
}

export const ENRICHMENT_MODES: ModeConfig[] = [
  {
    id: 'note',
    label: 'Note',
    icon: 'FileText',
    description: 'Structured note with markdown formatting',
    shortcut: '1',
  },
  {
    id: 'email',
    label: 'Email',
    icon: 'Mail',
    description: 'Professional email draft',
    shortcut: '2',
  },
  {
    id: 'tasks',
    label: 'Tasks',
    icon: 'CheckSquare',
    description: 'Extract action items as a todo list',
    shortcut: '3',
  },
  {
    id: 'summary',
    label: 'Summary',
    icon: 'ClipboardList',
    description: 'Compact summary of the content',
    shortcut: '4',
  },
  {
    id: 'polish',
    label: 'Polish',
    icon: 'Sparkles',
    description: 'Improve grammar and style',
    shortcut: '5',
  },
  {
    id: 'translate',
    label: 'Translate',
    icon: 'Globe',
    description: 'Translate to any language',
    shortcut: '6',
  },
  {
    id: 'code',
    label: 'Code',
    icon: 'Code',
    description: 'Technical documentation format',
    shortcut: '7',
  },
  {
    id: 'template',
    label: 'Template',
    icon: 'LayoutTemplate',
    description: 'Eigene Verarbeitungsanweisungen definieren — z.B. Meeting-Protokolle, Social-Media-Posts oder Tabellen-Extraktion',
    shortcut: '8',
  },
];

// ============================================
// Default Hotkeys Configuration
// ============================================

export const DEFAULT_HOTKEYS: HotkeyConfig[] = [
  { id: 'hk-toggle-recording', action: 'toggle-recording', shortcut: 'Ctrl+Shift+Space', enabled: true, label: 'Toggle Recording' },
  { id: 'hk-auto-paste', action: 'auto-paste', shortcut: 'Ctrl+Shift+V', enabled: true, label: 'Auto-Paste' },
  { id: 'hk-export', action: 'export', shortcut: 'Ctrl+Shift+E', enabled: true, label: 'Export' },
  { id: 'hk-settings', action: 'settings', shortcut: 'Ctrl+Shift+S', enabled: true, label: 'Open Settings' },
  { id: 'hk-clip-1', action: 'clipboard-history-1', shortcut: 'Ctrl+Shift+1', enabled: true, label: 'Clipboard Slot 1' },
  { id: 'hk-clip-2', action: 'clipboard-history-2', shortcut: 'Ctrl+Shift+2', enabled: true, label: 'Clipboard Slot 2' },
  { id: 'hk-clip-3', action: 'clipboard-history-3', shortcut: 'Ctrl+Shift+3', enabled: true, label: 'Clipboard Slot 3' },
  { id: 'hk-clip-4', action: 'clipboard-history-4', shortcut: 'Ctrl+Shift+4', enabled: true, label: 'Clipboard Slot 4' },
  { id: 'hk-clip-5', action: 'clipboard-history-5', shortcut: 'Ctrl+Shift+5', enabled: true, label: 'Clipboard Slot 5' },
  { id: 'hk-clip-6', action: 'clipboard-history-6', shortcut: 'Ctrl+Shift+6', enabled: false, label: 'Clipboard Slot 6' },
  { id: 'hk-clip-7', action: 'clipboard-history-7', shortcut: 'Ctrl+Shift+7', enabled: false, label: 'Clipboard Slot 7' },
  { id: 'hk-clip-8', action: 'clipboard-history-8', shortcut: 'Ctrl+Shift+8', enabled: false, label: 'Clipboard Slot 8' },
  { id: 'hk-clip-9', action: 'clipboard-history-9', shortcut: 'Ctrl+Shift+9', enabled: false, label: 'Clipboard Slot 9' },
  { id: 'hk-clip-0', action: 'clipboard-history-0', shortcut: 'Ctrl+Shift+0', enabled: false, label: 'Clipboard Slot 10' },
  { id: 'hk-widget', action: 'toggle-widget', shortcut: 'Ctrl+Shift+W', enabled: false, label: 'Toggle Widget' },
  { id: 'hk-continuous', action: 'start-continuous', shortcut: 'Ctrl+Shift+C', enabled: false, label: 'Start Continuous Recording' },
  { id: 'hk-bookmark', action: 'add-bookmark', shortcut: 'Ctrl+Shift+B', enabled: false, label: 'Add Bookmark' },
];

// ============================================
// Default Integration Settings
// ============================================

export const DEFAULT_INTEGRATIONS: IntegrationSettings = {
  notion: { enabled: false, apiKey: '' },
  obsidian: { enabled: false, vaultPath: '' },
  slack: { enabled: false, webhookUrl: '' },
  teams: { enabled: false, webhookUrl: '' },
  calendar: { enabled: false, provider: 'none' },
};

// ============================================
// Default Settings
// ============================================

export const DEFAULT_SETTINGS: Settings = {
  // Existing settings
  apiKey: '',
  transcriptionMode: 'online',
  whisperModel: 'base.en',
  autoPasteEnabled: false,
  alwaysOnTop: false,
  selectedMode: 'note',
  soundsEnabled: true,
  theme: 'dark',

  // Hotkeys
  customHotkeys: DEFAULT_HOTKEYS,

  // Templates
  templates: [],
  selectedTemplateId: undefined,

  // Clipboard History
  clipboardHistoryEnabled: true,
  clipboardHistorySize: 10,

  // Ollama / Offline LLM
  ollamaEnabled: false,
  ollamaEndpoint: 'http://localhost:11434',
  ollamaModel: 'llama2',
  ollamaFallbackToGemini: true,

  // Floating Widget
  floatingWidgetEnabled: false,
  floatingWidgetPosition: { x: 100, y: 100 },

  // Multi-Speaker
  multiSpeakerEnabled: false,
  enrolledSpeakers: [],

  // Journal
  journalEnabled: false,

  // Continuous Recording
  continuousRecordingEnabled: false,
  continuousSegmentDuration: 60,

  // Context Detection
  contextDetectionEnabled: false,

  // Integrations
  integrations: DEFAULT_INTEGRATIONS,

  // Google OAuth
  googleOAuth: { clientId: '', clientSecret: '' },

  // Cache
  enrichmentCacheEnabled: true,
  enrichmentCacheTTL: 7,

  // Follow-up Questions
  followUpQuestionsEnabled: false,

  // Translate target language
  translateTargetLanguage: 'English',
};
