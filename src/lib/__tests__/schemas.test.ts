import { describe, it, expect } from 'vitest';
import {
  EnrichmentModeSchema,
  TranscriptionModeSchema,
  ThemeSchema,
  TemplateCategorySchema,
  MoodTypeSchema,
  DetectedContextSchema,
  CalendarProviderSchema,
  HotkeyActionSchema,
  HotkeyConfigSchema,
  TemplateSchema,
  TemplateVariableSchema,
  SpeakerProfileSchema,
  SpeakerSegmentSchema,
  DiarizedTranscriptSchema,
  ClipboardHistoryItemSchema,
  JournalEntrySchema,
  DailyStatsSchema,
  UsageStatsSchema,
  NotionIntegrationSchema,
  ObsidianIntegrationSchema,
  SlackIntegrationSchema,
  TeamsIntegrationSchema,
  CalendarIntegrationSchema,
  IntegrationSettingsSchema,
  AudioBookmarkSchema,
  RecordingSegmentSchema,
  CacheEntrySchema,
  OllamaConfigSchema,
  WidgetPositionSchema,
  ContextSuggestionSchema,
  TranscriptionResultSchema,
  HistoryItemSchema,
  ModeConfigSchema,
  SettingsSchema,
} from '../schemas';
import { DEFAULT_SETTINGS } from '@/types';

describe('EnrichmentModeSchema', () => {
  const validModes = ['note', 'email', 'tasks', 'summary', 'polish', 'translate', 'code', 'template'];

  it.each(validModes)('should accept valid mode: %s', (mode) => {
    expect(EnrichmentModeSchema.safeParse(mode).success).toBe(true);
  });

  it('should reject invalid mode', () => {
    expect(EnrichmentModeSchema.safeParse('invalid').success).toBe(false);
  });
});

describe('TranscriptionModeSchema', () => {
  it('should accept online mode', () => {
    expect(TranscriptionModeSchema.safeParse('online').success).toBe(true);
  });

  it('should accept offline mode', () => {
    expect(TranscriptionModeSchema.safeParse('offline').success).toBe(true);
  });

  it('should reject invalid mode', () => {
    expect(TranscriptionModeSchema.safeParse('hybrid').success).toBe(false);
  });
});

describe('ThemeSchema', () => {
  it('should accept dark theme', () => {
    expect(ThemeSchema.safeParse('dark').success).toBe(true);
  });

  it('should accept light theme', () => {
    expect(ThemeSchema.safeParse('light').success).toBe(true);
  });

  it('should reject invalid theme', () => {
    expect(ThemeSchema.safeParse('auto').success).toBe(false);
  });
});

describe('TemplateCategorySchema', () => {
  const validCategories = ['work', 'social', 'personal', 'custom'];

  it.each(validCategories)('should accept valid category: %s', (category) => {
    expect(TemplateCategorySchema.safeParse(category).success).toBe(true);
  });

  it('should reject invalid category', () => {
    expect(TemplateCategorySchema.safeParse('invalid').success).toBe(false);
  });
});

describe('MoodTypeSchema', () => {
  const validMoods = ['positive', 'neutral', 'negative'];

  it.each(validMoods)('should accept valid mood: %s', (mood) => {
    expect(MoodTypeSchema.safeParse(mood).success).toBe(true);
  });

  it('should reject invalid mood', () => {
    expect(MoodTypeSchema.safeParse('happy').success).toBe(false);
  });
});

describe('DetectedContextSchema', () => {
  const validContexts = ['email', 'meeting', 'task', 'social', 'code', 'general'];

  it.each(validContexts)('should accept valid context: %s', (context) => {
    expect(DetectedContextSchema.safeParse(context).success).toBe(true);
  });

  it('should reject invalid context', () => {
    expect(DetectedContextSchema.safeParse('chat').success).toBe(false);
  });
});

describe('CalendarProviderSchema', () => {
  const validProviders = ['google', 'outlook', 'apple', 'none'];

  it.each(validProviders)('should accept valid provider: %s', (provider) => {
    expect(CalendarProviderSchema.safeParse(provider).success).toBe(true);
  });

  it('should reject invalid provider', () => {
    expect(CalendarProviderSchema.safeParse('yahoo').success).toBe(false);
  });
});

describe('HotkeyActionSchema', () => {
  it('should accept toggle-recording action', () => {
    expect(HotkeyActionSchema.safeParse('toggle-recording').success).toBe(true);
  });

  it('should accept clipboard-history actions', () => {
    for (let i = 0; i <= 9; i++) {
      expect(HotkeyActionSchema.safeParse(`clipboard-history-${i}`).success).toBe(true);
    }
  });

  it('should reject invalid action', () => {
    expect(HotkeyActionSchema.safeParse('invalid-action').success).toBe(false);
  });
});

describe('HotkeyConfigSchema', () => {
  it('should accept valid hotkey config', () => {
    const config = {
      id: 'hk-1',
      action: 'toggle-recording',
      shortcut: 'Ctrl+Shift+Space',
      enabled: true,
      label: 'Toggle Recording',
    };
    expect(HotkeyConfigSchema.safeParse(config).success).toBe(true);
  });

  it('should reject config with empty id', () => {
    const config = {
      id: '',
      action: 'toggle-recording',
      shortcut: 'Ctrl+Space',
      enabled: true,
      label: 'Test',
    };
    expect(HotkeyConfigSchema.safeParse(config).success).toBe(false);
  });

  it('should reject config with empty shortcut', () => {
    const config = {
      id: 'hk-1',
      action: 'toggle-recording',
      shortcut: '',
      enabled: true,
      label: 'Test',
    };
    expect(HotkeyConfigSchema.safeParse(config).success).toBe(false);
  });

  it('should reject config with empty label', () => {
    const config = {
      id: 'hk-1',
      action: 'toggle-recording',
      shortcut: 'Ctrl+Space',
      enabled: true,
      label: '',
    };
    expect(HotkeyConfigSchema.safeParse(config).success).toBe(false);
  });
});

describe('TemplateSchema', () => {
  it('should accept valid template', () => {
    const template = {
      id: 'tpl-1',
      name: 'My Template',
      description: 'A test template',
      prompt: 'Transform the text',
      icon: 'FileText',
      category: 'work',
      createdAt: Date.now(),
      isBuiltIn: false,
    };
    expect(TemplateSchema.safeParse(template).success).toBe(true);
  });

  it('should reject template with empty name', () => {
    const template = {
      id: 'tpl-1',
      name: '',
      description: 'A test template',
      prompt: 'Transform',
      icon: 'FileText',
      category: 'work',
      createdAt: Date.now(),
      isBuiltIn: false,
    };
    expect(TemplateSchema.safeParse(template).success).toBe(false);
  });

  it('should reject template with name exceeding 100 chars', () => {
    const template = {
      id: 'tpl-1',
      name: 'x'.repeat(101),
      description: 'A test template',
      prompt: 'Transform',
      icon: 'FileText',
      category: 'work',
      createdAt: Date.now(),
      isBuiltIn: false,
    };
    expect(TemplateSchema.safeParse(template).success).toBe(false);
  });

  it('should reject template with description exceeding 500 chars', () => {
    const template = {
      id: 'tpl-1',
      name: 'Test',
      description: 'x'.repeat(501),
      prompt: 'Transform',
      icon: 'FileText',
      category: 'work',
      createdAt: Date.now(),
      isBuiltIn: false,
    };
    expect(TemplateSchema.safeParse(template).success).toBe(false);
  });

  it('should reject template with prompt exceeding 5000 chars', () => {
    const template = {
      id: 'tpl-1',
      name: 'Test',
      description: 'Desc',
      prompt: 'x'.repeat(5001),
      icon: 'FileText',
      category: 'work',
      createdAt: Date.now(),
      isBuiltIn: false,
    };
    expect(TemplateSchema.safeParse(template).success).toBe(false);
  });
});

describe('TemplateVariableSchema', () => {
  it('should accept valid variable', () => {
    const variable = {
      name: 'language',
      description: 'Target language',
      defaultValue: 'English',
    };
    expect(TemplateVariableSchema.safeParse(variable).success).toBe(true);
  });

  it('should accept variable without default value', () => {
    const variable = {
      name: 'language',
      description: 'Target language',
    };
    expect(TemplateVariableSchema.safeParse(variable).success).toBe(true);
  });

  it('should reject variable with empty name', () => {
    const variable = {
      name: '',
      description: 'Desc',
    };
    expect(TemplateVariableSchema.safeParse(variable).success).toBe(false);
  });
});

describe('SpeakerProfileSchema', () => {
  it('should accept valid speaker profile', () => {
    const profile = {
      id: 'spk-1',
      name: 'John Doe',
      enrollmentAudioPath: '/path/to/audio.wav',
      enrolledAt: Date.now(),
    };
    expect(SpeakerProfileSchema.safeParse(profile).success).toBe(true);
  });

  it('should accept profile with optional fields', () => {
    const profile = {
      id: 'spk-1',
      name: 'John Doe',
      enrollmentAudioPath: '/path/to/audio.wav',
      voiceEmbedding: [0.1, 0.2, 0.3],
      enrolledAt: Date.now(),
      color: '#ff0000',
    };
    expect(SpeakerProfileSchema.safeParse(profile).success).toBe(true);
  });

  it('should reject profile with empty name', () => {
    const profile = {
      id: 'spk-1',
      name: '',
      enrollmentAudioPath: '/path/to/audio.wav',
      enrolledAt: Date.now(),
    };
    expect(SpeakerProfileSchema.safeParse(profile).success).toBe(false);
  });
});

describe('SpeakerSegmentSchema', () => {
  it('should accept valid segment', () => {
    const segment = {
      speakerId: 'spk-1',
      speakerName: 'John',
      text: 'Hello world',
      startTime: 0,
      endTime: 5,
    };
    expect(SpeakerSegmentSchema.safeParse(segment).success).toBe(true);
  });

  it('should reject segment with negative start time', () => {
    const segment = {
      speakerId: 'spk-1',
      speakerName: 'John',
      text: 'Hello',
      startTime: -1,
      endTime: 5,
    };
    expect(SpeakerSegmentSchema.safeParse(segment).success).toBe(false);
  });
});

describe('DiarizedTranscriptSchema', () => {
  it('should accept valid diarized transcript', () => {
    const transcript = {
      segments: [
        { speakerId: 'spk-1', speakerName: 'John', text: 'Hi', startTime: 0, endTime: 2 },
        { speakerId: 'spk-2', speakerName: 'Jane', text: 'Hello', startTime: 2, endTime: 4 },
      ],
      fullText: 'Hi Hello',
    };
    expect(DiarizedTranscriptSchema.safeParse(transcript).success).toBe(true);
  });
});

describe('ClipboardHistoryItemSchema', () => {
  it('should accept valid clipboard item', () => {
    const item = {
      id: 'clip-1',
      text: 'Some text',
      mode: 'note',
      timestamp: Date.now(),
      pinned: false,
    };
    expect(ClipboardHistoryItemSchema.safeParse(item).success).toBe(true);
  });

  it('should accept item with optional templateId', () => {
    const item = {
      id: 'clip-1',
      text: 'Some text',
      mode: 'template',
      timestamp: Date.now(),
      pinned: true,
      templateId: 'tpl-1',
    };
    expect(ClipboardHistoryItemSchema.safeParse(item).success).toBe(true);
  });
});

describe('JournalEntrySchema', () => {
  it('should accept valid journal entry', () => {
    const entry = {
      id: 'j-1',
      date: '2024-01-15',
      transcript: 'Original text',
      enrichedText: 'Enriched text',
      tags: ['work', 'meeting'],
    };
    expect(JournalEntrySchema.safeParse(entry).success).toBe(true);
  });

  it('should accept entry with all optional fields', () => {
    const entry = {
      id: 'j-1',
      date: '2024-01-15',
      transcript: 'Original text',
      enrichedText: 'Enriched text',
      mood: 'positive',
      moodScore: 0.8,
      tags: ['work'],
      audioPath: '/path/to/audio.wav',
      duration: 120,
    };
    expect(JournalEntrySchema.safeParse(entry).success).toBe(true);
  });

  it('should reject entry with invalid date format', () => {
    const entry = {
      id: 'j-1',
      date: '15-01-2024',
      transcript: 'Text',
      enrichedText: 'Text',
      tags: [],
    };
    expect(JournalEntrySchema.safeParse(entry).success).toBe(false);
  });

  it('should reject entry with mood score out of range', () => {
    const entry = {
      id: 'j-1',
      date: '2024-01-15',
      transcript: 'Text',
      enrichedText: 'Text',
      moodScore: 2,
      tags: [],
    };
    expect(JournalEntrySchema.safeParse(entry).success).toBe(false);
  });
});

describe('DailyStatsSchema', () => {
  it('should accept valid daily stats', () => {
    const stats = {
      date: '2024-01-15',
      wordCount: 500,
      recordingCount: 10,
      totalDuration: 3600,
      modeUsage: { note: 5, email: 3 },
    };
    expect(DailyStatsSchema.safeParse(stats).success).toBe(true);
  });

  it('should reject negative word count', () => {
    const stats = {
      date: '2024-01-15',
      wordCount: -1,
      recordingCount: 0,
      totalDuration: 0,
      modeUsage: {},
    };
    expect(DailyStatsSchema.safeParse(stats).success).toBe(false);
  });
});

describe('UsageStatsSchema', () => {
  it('should accept valid usage stats', () => {
    const stats = {
      totalWords: 10000,
      totalRecordings: 100,
      totalDuration: 36000,
      modeUsage: { note: 50, email: 30, tasks: 20, summary: 0, polish: 0, translate: 0, code: 0, template: 0 },
      dailyStats: {},
      streakDays: 5,
      lastActiveDate: '2024-01-15',
    };
    expect(UsageStatsSchema.safeParse(stats).success).toBe(true);
  });
});

describe('NotionIntegrationSchema', () => {
  it('should accept valid Notion integration', () => {
    const integration = {
      enabled: true,
      apiKey: 'secret_abc123',
    };
    expect(NotionIntegrationSchema.safeParse(integration).success).toBe(true);
  });

  it('should accept with optional database id', () => {
    const integration = {
      enabled: true,
      apiKey: 'secret_abc123',
      defaultDatabaseId: 'db-id-123',
    };
    expect(NotionIntegrationSchema.safeParse(integration).success).toBe(true);
  });
});

describe('ObsidianIntegrationSchema', () => {
  it('should accept valid Obsidian integration', () => {
    const integration = {
      enabled: true,
      vaultPath: '/path/to/vault',
    };
    expect(ObsidianIntegrationSchema.safeParse(integration).success).toBe(true);
  });
});

describe('SlackIntegrationSchema', () => {
  it('should accept valid Slack integration', () => {
    const integration = {
      enabled: true,
      webhookUrl: 'https://hooks.slack.com/services/xxx',
    };
    expect(SlackIntegrationSchema.safeParse(integration).success).toBe(true);
  });
});

describe('TeamsIntegrationSchema', () => {
  it('should accept valid Teams integration', () => {
    const integration = {
      enabled: true,
      webhookUrl: 'https://outlook.webhook.office.com/xxx',
    };
    expect(TeamsIntegrationSchema.safeParse(integration).success).toBe(true);
  });
});

describe('CalendarIntegrationSchema', () => {
  it('should accept valid calendar integration', () => {
    const integration = {
      enabled: true,
      provider: 'google',
    };
    expect(CalendarIntegrationSchema.safeParse(integration).success).toBe(true);
  });
});

describe('IntegrationSettingsSchema', () => {
  it('should accept valid integration settings', () => {
    const settings = {
      notion: { enabled: false, apiKey: '' },
      obsidian: { enabled: false, vaultPath: '' },
      slack: { enabled: false, webhookUrl: '' },
      teams: { enabled: false, webhookUrl: '' },
      calendar: { enabled: false, provider: 'none' },
    };
    expect(IntegrationSettingsSchema.safeParse(settings).success).toBe(true);
  });
});

describe('AudioBookmarkSchema', () => {
  it('should accept valid bookmark', () => {
    const bookmark = {
      id: 'bm-1',
      timestamp: 5000,
    };
    expect(AudioBookmarkSchema.safeParse(bookmark).success).toBe(true);
  });

  it('should accept bookmark with optional fields', () => {
    const bookmark = {
      id: 'bm-1',
      timestamp: 5000,
      label: 'Important point',
      color: '#ff0000',
    };
    expect(AudioBookmarkSchema.safeParse(bookmark).success).toBe(true);
  });

  it('should reject negative timestamp', () => {
    const bookmark = {
      id: 'bm-1',
      timestamp: -1,
    };
    expect(AudioBookmarkSchema.safeParse(bookmark).success).toBe(false);
  });
});

describe('RecordingSegmentSchema', () => {
  it('should accept valid recording segment', () => {
    const segment = {
      id: 'seg-1',
      startTime: 0,
      endTime: 5000,
      processed: false,
    };
    expect(RecordingSegmentSchema.safeParse(segment).success).toBe(true);
  });

  it('should accept segment with optional fields', () => {
    const segment = {
      id: 'seg-1',
      startTime: 0,
      endTime: 5000,
      transcript: 'Some text',
      processed: true,
    };
    expect(RecordingSegmentSchema.safeParse(segment).success).toBe(true);
  });
});

describe('CacheEntrySchema', () => {
  it('should accept valid cache entry', () => {
    const entry = {
      hash: 'abc123',
      mode: 'note',
      result: 'Cached result',
      createdAt: Date.now(),
      expiresAt: Date.now() + 86400000,
    };
    expect(CacheEntrySchema.safeParse(entry).success).toBe(true);
  });
});

describe('OllamaConfigSchema', () => {
  it('should accept valid Ollama config', () => {
    const config = {
      enabled: true,
      endpoint: 'http://localhost:11434',
      model: 'llama2',
      fallbackToGemini: true,
    };
    expect(OllamaConfigSchema.safeParse(config).success).toBe(true);
  });

  it('should reject config with invalid URL', () => {
    const config = {
      enabled: true,
      endpoint: 'not-a-url',
      model: 'llama2',
      fallbackToGemini: true,
    };
    expect(OllamaConfigSchema.safeParse(config).success).toBe(false);
  });

  it('should reject config with empty model', () => {
    const config = {
      enabled: true,
      endpoint: 'http://localhost:11434',
      model: '',
      fallbackToGemini: true,
    };
    expect(OllamaConfigSchema.safeParse(config).success).toBe(false);
  });
});

describe('WidgetPositionSchema', () => {
  it('should accept valid position', () => {
    const position = { x: 100, y: 200 };
    expect(WidgetPositionSchema.safeParse(position).success).toBe(true);
  });

  it('should accept negative positions', () => {
    const position = { x: -10, y: -20 };
    expect(WidgetPositionSchema.safeParse(position).success).toBe(true);
  });
});

describe('ContextSuggestionSchema', () => {
  it('should accept valid context suggestion', () => {
    const suggestion = {
      detectedContext: 'email',
      suggestedMode: 'email',
      confidence: 0.9,
    };
    expect(ContextSuggestionSchema.safeParse(suggestion).success).toBe(true);
  });

  it('should reject confidence out of range', () => {
    const suggestion = {
      detectedContext: 'email',
      suggestedMode: 'email',
      confidence: 1.5,
    };
    expect(ContextSuggestionSchema.safeParse(suggestion).success).toBe(false);
  });
});

describe('TranscriptionResultSchema', () => {
  it('should accept valid transcription result', () => {
    const result = {
      text: 'Transcribed text',
    };
    expect(TranscriptionResultSchema.safeParse(result).success).toBe(true);
  });

  it('should accept result with language', () => {
    const result = {
      text: 'Transcribed text',
      language: 'en',
    };
    expect(TranscriptionResultSchema.safeParse(result).success).toBe(true);
  });
});

describe('HistoryItemSchema', () => {
  it('should accept valid history item', () => {
    const item = {
      id: 'hist-1',
      timestamp: Date.now(),
      originalText: 'Original',
      enrichedText: 'Enriched',
      mode: 'note',
    };
    expect(HistoryItemSchema.safeParse(item).success).toBe(true);
  });
});

describe('ModeConfigSchema', () => {
  it('should accept valid mode config', () => {
    const config = {
      id: 'note',
      label: 'Note',
      icon: 'FileText',
      description: 'Take notes',
      shortcut: '1',
    };
    expect(ModeConfigSchema.safeParse(config).success).toBe(true);
  });
});

describe('SettingsSchema', () => {
  it('should accept DEFAULT_SETTINGS', () => {
    expect(SettingsSchema.safeParse(DEFAULT_SETTINGS).success).toBe(true);
  });

  it('should reject settings with invalid enrichment cache TTL', () => {
    const settings = { ...DEFAULT_SETTINGS, enrichmentCacheTTL: 0 };
    expect(SettingsSchema.safeParse(settings).success).toBe(false);
  });

  it('should reject settings with clipboard history size out of range', () => {
    const settings = { ...DEFAULT_SETTINGS, clipboardHistorySize: 101 };
    expect(SettingsSchema.safeParse(settings).success).toBe(false);
  });

  it('should reject settings with continuous segment duration out of range', () => {
    const settings = { ...DEFAULT_SETTINGS, continuousSegmentDuration: 5 };
    expect(SettingsSchema.safeParse(settings).success).toBe(false);
  });
});
