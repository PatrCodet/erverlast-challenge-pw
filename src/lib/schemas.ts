import { z } from 'zod';

// ============================================
// Enums and Basic Types
// ============================================

export const EnrichmentModeSchema = z.enum([
  'note',
  'email',
  'tasks',
  'summary',
  'polish',
  'translate',
  'code',
  'template',
]);

export const TranscriptionModeSchema = z.enum(['online', 'offline']);

export const ThemeSchema = z.enum(['dark', 'light']);

export const TemplateCategorySchema = z.enum(['work', 'social', 'personal', 'custom']);

export const MoodTypeSchema = z.enum(['positive', 'neutral', 'negative']);

export const DetectedContextSchema = z.enum([
  'email',
  'meeting',
  'task',
  'social',
  'code',
  'general',
]);

export const CalendarProviderSchema = z.enum(['google', 'outlook', 'apple', 'none']);

// ============================================
// Hotkey Configuration
// ============================================

export const HotkeyActionSchema = z.enum([
  'toggle-recording',
  'auto-paste',
  'export',
  'settings',
  'clipboard-history-1',
  'clipboard-history-2',
  'clipboard-history-3',
  'clipboard-history-4',
  'clipboard-history-5',
  'clipboard-history-6',
  'clipboard-history-7',
  'clipboard-history-8',
  'clipboard-history-9',
  'clipboard-history-0',
  'toggle-widget',
  'start-continuous',
  'add-bookmark',
]);

export const HotkeyConfigSchema = z.object({
  id: z.string().min(1, 'ID is required'),
  action: HotkeyActionSchema,
  shortcut: z.string().min(1, 'Shortcut is required'),
  enabled: z.boolean(),
  label: z.string().min(1, 'Label is required'),
});

// ============================================
// Template System
// ============================================

export const TemplateSchema = z.object({
  id: z.string().min(1, 'Template ID is required'),
  name: z
    .string()
    .min(1, 'Template name is required')
    .max(100, 'Template name must be at most 100 characters'),
  description: z.string().max(500, 'Description must be at most 500 characters'),
  prompt: z
    .string()
    .min(1, 'Prompt is required')
    .max(5000, 'Prompt must be at most 5000 characters'),
  icon: z.string(),
  category: TemplateCategorySchema,
  createdAt: z.number(),
  isBuiltIn: z.boolean(),
});

export const TemplateVariableSchema = z.object({
  name: z.string().min(1, 'Variable name is required'),
  description: z.string(),
  defaultValue: z.string().optional(),
});

// ============================================
// Speaker Profiles & Multi-Speaker
// ============================================

export const SpeakerProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Speaker name is required'),
  enrollmentAudioPath: z.string().min(1),
  voiceEmbedding: z.array(z.number()).optional(),
  enrolledAt: z.number(),
  color: z.string().optional(),
});

export const SpeakerSegmentSchema = z.object({
  speakerId: z.string(),
  speakerName: z.string(),
  text: z.string(),
  startTime: z.number().min(0, 'Start time must be non-negative'),
  endTime: z.number().min(0, 'End time must be non-negative'),
});

export const DiarizedTranscriptSchema = z.object({
  segments: z.array(SpeakerSegmentSchema),
  fullText: z.string(),
});

// ============================================
// Clipboard History
// ============================================

export const ClipboardHistoryItemSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  mode: EnrichmentModeSchema,
  timestamp: z.number(),
  pinned: z.boolean(),
  templateId: z.string().optional(),
});

// ============================================
// Voice Journal
// ============================================

export const JournalEntrySchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  transcript: z.string(),
  enrichedText: z.string(),
  mood: MoodTypeSchema.optional(),
  moodScore: z
    .number()
    .min(-1, 'Mood score must be at least -1')
    .max(1, 'Mood score must be at most 1')
    .optional(),
  tags: z.array(z.string()),
  audioPath: z.string().optional(),
  duration: z.number().min(0).optional(),
});

// ============================================
// Statistics
// ============================================

export const DailyStatsSchema = z.object({
  date: z.string(),
  wordCount: z.number().min(0),
  recordingCount: z.number().min(0),
  totalDuration: z.number().min(0),
  modeUsage: z.record(EnrichmentModeSchema, z.number().optional()),
});

export const UsageStatsSchema = z.object({
  totalWords: z.number().min(0),
  totalRecordings: z.number().min(0),
  totalDuration: z.number().min(0),
  modeUsage: z.record(EnrichmentModeSchema, z.number()),
  dailyStats: z.record(z.string(), DailyStatsSchema),
  streakDays: z.number().min(0),
  lastActiveDate: z.string(),
});

// ============================================
// Integrations
// ============================================

export const NotionIntegrationSchema = z.object({
  enabled: z.boolean(),
  apiKey: z.string(),
  defaultDatabaseId: z.string().optional(),
});

export const ObsidianIntegrationSchema = z.object({
  enabled: z.boolean(),
  vaultPath: z.string(),
  defaultFolder: z.string().optional(),
});

export const SlackIntegrationSchema = z.object({
  enabled: z.boolean(),
  webhookUrl: z.string(),
  defaultChannel: z.string().optional(),
});

export const TeamsIntegrationSchema = z.object({
  enabled: z.boolean(),
  webhookUrl: z.string(),
});

export const CalendarIntegrationSchema = z.object({
  enabled: z.boolean(),
  provider: CalendarProviderSchema,
  calendarId: z.string().optional(),
  useGoogleApi: z.boolean().optional(),
});

export const GoogleOAuthConfigSchema = z.object({
  clientId: z.string(),
  clientSecret: z.string(),
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  tokenExpiry: z.number().optional(),
});

export const IntegrationSettingsSchema = z.object({
  notion: NotionIntegrationSchema,
  obsidian: ObsidianIntegrationSchema,
  slack: SlackIntegrationSchema,
  teams: TeamsIntegrationSchema,
  calendar: CalendarIntegrationSchema,
});

// ============================================
// Audio Features
// ============================================

export const AudioBookmarkSchema = z.object({
  id: z.string().min(1),
  timestamp: z.number().min(0),
  label: z.string().optional(),
  color: z.string().optional(),
});

export const RecordingSegmentSchema = z.object({
  id: z.string().min(1),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  audioBlob: z.instanceof(Blob).optional(),
  transcript: z.string().optional(),
  processed: z.boolean(),
});

// ============================================
// Enrichment Cache
// ============================================

export const CacheEntrySchema = z.object({
  hash: z.string().min(1),
  mode: EnrichmentModeSchema,
  result: z.string(),
  createdAt: z.number(),
  expiresAt: z.number(),
});

// ============================================
// Ollama / Offline LLM
// ============================================

export const OllamaConfigSchema = z.object({
  enabled: z.boolean(),
  endpoint: z.string().url('Invalid endpoint URL'),
  model: z.string().min(1, 'Model name is required'),
  fallbackToGemini: z.boolean(),
});

// ============================================
// Widget Position
// ============================================

export const WidgetPositionSchema = z.object({
  x: z.number(),
  y: z.number(),
});

// ============================================
// Context Detection
// ============================================

export const ContextSuggestionSchema = z.object({
  detectedContext: DetectedContextSchema,
  suggestedMode: EnrichmentModeSchema,
  confidence: z.number().min(0).max(1),
});

// ============================================
// Transcription Result
// ============================================

export const TranscriptionResultSchema = z.object({
  text: z.string(),
  language: z.string().optional(),
});

// ============================================
// History Item
// ============================================

export const HistoryItemSchema = z.object({
  id: z.string().min(1),
  timestamp: z.number(),
  originalText: z.string(),
  enrichedText: z.string(),
  mode: EnrichmentModeSchema,
});

// ============================================
// Mode Config
// ============================================

export const ModeConfigSchema = z.object({
  id: EnrichmentModeSchema,
  label: z.string(),
  icon: z.string(),
  description: z.string(),
  shortcut: z.string(),
});

// ============================================
// Settings Schema
// ============================================

export const SettingsSchema = z.object({
  // Existing settings
  apiKey: z.string(),
  transcriptionMode: TranscriptionModeSchema,
  whisperModel: z.string(),
  autoPasteEnabled: z.boolean(),
  alwaysOnTop: z.boolean(),
  selectedMode: EnrichmentModeSchema,
  soundsEnabled: z.boolean(),
  theme: ThemeSchema,

  // Hotkeys
  customHotkeys: z.array(HotkeyConfigSchema),

  // Templates
  templates: z.array(TemplateSchema),
  selectedTemplateId: z.string().optional(),

  // Clipboard History
  clipboardHistoryEnabled: z.boolean(),
  clipboardHistorySize: z.number().int().min(1).max(100),

  // Ollama / Offline LLM
  ollamaEnabled: z.boolean(),
  ollamaEndpoint: z.string(),
  ollamaModel: z.string(),
  ollamaFallbackToGemini: z.boolean(),

  // Floating Widget
  floatingWidgetEnabled: z.boolean(),
  floatingWidgetPosition: WidgetPositionSchema,

  // Multi-Speaker
  multiSpeakerEnabled: z.boolean(),
  enrolledSpeakers: z.array(SpeakerProfileSchema),

  // Journal
  journalEnabled: z.boolean(),

  // Continuous Recording
  continuousRecordingEnabled: z.boolean(),
  continuousSegmentDuration: z.number().int().min(10).max(600),

  // Context Detection
  contextDetectionEnabled: z.boolean(),

  // Integrations
  integrations: IntegrationSettingsSchema,

  // Google OAuth
  googleOAuth: GoogleOAuthConfigSchema,

  // Cache
  enrichmentCacheEnabled: z.boolean(),
  enrichmentCacheTTL: z.number().int().min(1).max(365),

  // Follow-up Questions
  followUpQuestionsEnabled: z.boolean(),
});

// ============================================
// Type Exports (inferred from schemas)
// ============================================

export type EnrichmentModeSchemaType = z.infer<typeof EnrichmentModeSchema>;
export type TranscriptionModeSchemaType = z.infer<typeof TranscriptionModeSchema>;
export type ThemeSchemaType = z.infer<typeof ThemeSchema>;
export type HotkeyActionSchemaType = z.infer<typeof HotkeyActionSchema>;
export type HotkeyConfigSchemaType = z.infer<typeof HotkeyConfigSchema>;
export type TemplateSchemaType = z.infer<typeof TemplateSchema>;
export type SpeakerProfileSchemaType = z.infer<typeof SpeakerProfileSchema>;
export type SpeakerSegmentSchemaType = z.infer<typeof SpeakerSegmentSchema>;
export type DiarizedTranscriptSchemaType = z.infer<typeof DiarizedTranscriptSchema>;
export type ClipboardHistoryItemSchemaType = z.infer<typeof ClipboardHistoryItemSchema>;
export type JournalEntrySchemaType = z.infer<typeof JournalEntrySchema>;
export type SettingsSchemaType = z.infer<typeof SettingsSchema>;
export type HistoryItemSchemaType = z.infer<typeof HistoryItemSchema>;
export type CacheEntrySchemaType = z.infer<typeof CacheEntrySchema>;
