import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ValidationError } from '../validation';

// Create mock functions using vi.hoisted to ensure they're available before module loading
const { mockGetGenerativeModel } = vi.hoisted(() => {
  const mockGenerateContent = vi.fn().mockResolvedValue({
    response: {
      text: () => 'Mocked response',
    },
  });

  const mockGetGenerativeModel = vi.fn().mockReturnValue({
    generateContent: mockGenerateContent,
  });

  return { mockGetGenerativeModel };
});

// Mock @google/generative-ai with a class that can be instantiated with 'new'
vi.mock('@google/generative-ai', () => {
  // Use a proper class definition for the mock
  return {
    GoogleGenerativeAI: class {
      constructor(_apiKey: string) {
        // Constructor receives API key
      }
      getGenerativeModel = mockGetGenerativeModel;
    },
  };
});

// Mock errorHandler
vi.mock('../errorHandler', () => ({
  logError: vi.fn(),
}));

// Import after mocking
import { transcribeAudio, enrichText, handleGeminiError } from '../gemini';

describe('transcribeAudio', () => {
  // Valid key must be 30-50 chars and start with AIza
  const validApiKey = 'AIzaSyA1234567890abcdefghijklmnopqrs'; // 39 chars

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should transcribe audio successfully', async () => {
    const audioBlob = new Blob([new ArrayBuffer(1000)], { type: 'audio/webm' });
    const result = await transcribeAudio(audioBlob, validApiKey);

    expect(result).toHaveProperty('text');
    expect(result).toHaveProperty('language');
    expect(result.language).toBe('auto-detected');
  });

  it('should throw ValidationError for invalid API key', async () => {
    const audioBlob = new Blob([new ArrayBuffer(1000)], { type: 'audio/webm' });

    await expect(transcribeAudio(audioBlob, '')).rejects.toThrow(ValidationError);
  });

  it('should throw ValidationError for empty audio blob', async () => {
    const emptyBlob = new Blob([], { type: 'audio/webm' });

    await expect(transcribeAudio(emptyBlob, validApiKey)).rejects.toThrow(ValidationError);
  });

  it('should throw ValidationError for invalid API key format', async () => {
    const audioBlob = new Blob([new ArrayBuffer(1000)], { type: 'audio/webm' });

    await expect(transcribeAudio(audioBlob, 'invalid-key')).rejects.toThrow(ValidationError);
  });

  it('should handle audio blob with default webm type', async () => {
    const audioBlob = new Blob([new ArrayBuffer(1000)], { type: 'audio/webm' });
    const result = await transcribeAudio(audioBlob, validApiKey);

    expect(result.text).toBeDefined();
  });

  it('should handle audio blob without type', async () => {
    const audioBlob = new Blob([new ArrayBuffer(1000)]);
    const result = await transcribeAudio(audioBlob, validApiKey);

    expect(result.text).toBeDefined();
  });
});

describe('enrichText', () => {
  // Valid key must be 30-50 chars and start with AIza
  const validApiKey = 'AIzaSyA1234567890abcdefghijklmnopqrs'; // 39 chars

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should enrich text successfully', async () => {
    const result = await enrichText('Hello world', 'note', validApiKey);

    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
  });

  it('should throw ValidationError for invalid API key', async () => {
    await expect(enrichText('Hello', 'note', '')).rejects.toThrow(ValidationError);
  });

  it('should throw error for empty text', async () => {
    await expect(enrichText('', 'note', validApiKey)).rejects.toThrow('Text is required');
  });

  it('should throw error for whitespace-only text', async () => {
    await expect(enrichText('   ', 'note', validApiKey)).rejects.toThrow('Text is required');
  });

  it('should handle template mode with template', async () => {
    const template = {
      id: 'tpl-1',
      name: 'Test Template',
      description: 'A test template',
      prompt: 'Transform: {{text}}',
      icon: 'FileText',
      category: 'custom' as const,
      createdAt: Date.now(),
      isBuiltIn: false,
    };

    const result = await enrichText('Hello', 'template', validApiKey, template);
    expect(result).toBeDefined();
  });

  it('should handle non-template mode', async () => {
    const modes = ['note', 'email', 'tasks', 'summary', 'polish', 'translate', 'code'] as const;

    for (const mode of modes) {
      const result = await enrichText('Test text', mode, validApiKey);
      expect(result).toBeDefined();
    }
  });
});

describe('handleGeminiError', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should handle timeout error', () => {
    const error = new Error('Request timed out after 60 seconds');
    const message = handleGeminiError(error);

    expect(message).toContain('timed out');
  });

  it('should handle invalid API key error', () => {
    const error = new Error('API_KEY_INVALID');
    const message = handleGeminiError(error);

    expect(message).toContain('Invalid API key');
  });

  it('should handle API key not valid error', () => {
    const error = new Error('API key not valid');
    const message = handleGeminiError(error);

    expect(message).toContain('Invalid API key');
  });

  it('should handle quota exceeded error', () => {
    const error = new Error('QUOTA_EXCEEDED');
    const message = handleGeminiError(error);

    expect(message).toContain('quota exceeded');
  });

  it('should handle safety filter error', () => {
    const error = new Error('SAFETY blocked the response');
    const message = handleGeminiError(error);

    expect(message).toContain('safety filters');
  });

  it('should handle network error with fetch', () => {
    const error = new Error('fetch failed');
    const message = handleGeminiError(error);

    expect(message).toContain('Network error');
  });

  it('should handle network error', () => {
    const error = new Error('network error occurred');
    const message = handleGeminiError(error);

    expect(message).toContain('Network error');
  });

  it('should handle unknown error type', () => {
    const message = handleGeminiError('string error');

    expect(message).toContain('Error:');
  });

  it('should handle generic Error instance', () => {
    const error = new Error('Something went wrong');
    const message = handleGeminiError(error);

    expect(message).toBe('Error: Something went wrong');
  });
});
