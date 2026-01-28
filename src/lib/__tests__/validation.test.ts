import { describe, it, expect } from 'vitest';
import {
  ValidationError,
  validate,
  safeValidate,
  validateWithResult,
  validatePartial,
  validateAudioBlob,
  isValidAudioBlob,
  validateApiKey,
  isValidApiKey,
  validateUrl,
  isValidUrl,
  validateShortcut,
  isValidShortcut,
  validateString,
  validateNumber,
} from '../validation';
import { EnrichmentModeSchema } from '../schemas';
import { z } from 'zod';
import { MAX_AUDIO_SIZE_BYTES, ALLOWED_AUDIO_TYPES } from '../constants';

describe('ValidationError', () => {
  it('should create error with message and errors', () => {
    const errors = [{ path: ['field'], message: 'Invalid', code: 'custom' as const }];
    const error = new ValidationError('Test error', errors);

    expect(error.message).toBe('Test error');
    expect(error.errors).toEqual(errors);
    expect(error.name).toBe('ValidationError');
  });

  it('should create error with empty errors array', () => {
    const error = new ValidationError('Simple error');
    expect(error.errors).toEqual([]);
  });

  describe('getFormattedErrors', () => {
    it('should return message when no errors', () => {
      const error = new ValidationError('Simple error');
      expect(error.getFormattedErrors()).toBe('Simple error');
    });

    it('should format errors with paths', () => {
      const errors = [
        { path: ['user', 'name'], message: 'Required', code: 'custom' as const },
        { path: ['email'], message: 'Invalid email', code: 'custom' as const },
      ];
      const error = new ValidationError('Validation failed', errors);
      const formatted = error.getFormattedErrors();

      expect(formatted).toContain('user.name: Required');
      expect(formatted).toContain('email: Invalid email');
    });

    it('should format errors without path', () => {
      const errors = [{ path: [], message: 'Root error', code: 'custom' as const }];
      const error = new ValidationError('Validation failed', errors);
      expect(error.getFormattedErrors()).toBe('Root error');
    });
  });

  describe('getErrorsByField', () => {
    it('should group errors by field', () => {
      const errors = [
        { path: ['name'], message: 'Too short', code: 'custom' as const },
        { path: ['name'], message: 'Invalid chars', code: 'custom' as const },
        { path: ['email'], message: 'Invalid', code: 'custom' as const },
      ];
      const error = new ValidationError('Validation failed', errors);
      const byField = error.getErrorsByField();

      expect(byField['name']).toEqual(['Too short', 'Invalid chars']);
      expect(byField['email']).toEqual(['Invalid']);
    });

    it('should use _root for errors without path', () => {
      const errors = [{ path: [], message: 'Root error', code: 'custom' as const }];
      const error = new ValidationError('Validation failed', errors);
      const byField = error.getErrorsByField();

      expect(byField['_root']).toEqual(['Root error']);
    });
  });
});

describe('validate', () => {
  it('should return valid data when schema matches', () => {
    const result = validate(EnrichmentModeSchema, 'note');
    expect(result).toBe('note');
  });

  it('should throw ValidationError for invalid data', () => {
    expect(() => validate(EnrichmentModeSchema, 'invalid')).toThrow(ValidationError);
  });

  it('should throw ValidationError with correct message', () => {
    try {
      validate(EnrichmentModeSchema, 'invalid');
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).message).toContain('Validation failed');
    }
  });

  it('should validate complex objects', () => {
    const TestSchema = z.object({
      name: z.string(),
      age: z.number(),
    });

    const result = validate(TestSchema, { name: 'John', age: 30 });
    expect(result).toEqual({ name: 'John', age: 30 });
  });
});

describe('safeValidate', () => {
  it('should return valid data when schema matches', () => {
    const result = safeValidate(EnrichmentModeSchema, 'email');
    expect(result).toBe('email');
  });

  it('should return null for invalid data', () => {
    const result = safeValidate(EnrichmentModeSchema, 'invalid');
    expect(result).toBeNull();
  });

  it('should not throw for invalid data', () => {
    expect(() => safeValidate(EnrichmentModeSchema, 'invalid')).not.toThrow();
  });
});

describe('validateWithResult', () => {
  it('should return success result for valid data', () => {
    const result = validateWithResult(EnrichmentModeSchema, 'tasks');

    expect(result.success).toBe(true);
    expect(result.data).toBe('tasks');
    expect(result.errors).toBeNull();
  });

  it('should return failure result for invalid data', () => {
    const result = validateWithResult(EnrichmentModeSchema, 'invalid');

    expect(result.success).toBe(false);
    expect(result.data).toBeNull();
    expect(result.errors).toBeDefined();
    expect(Array.isArray(result.errors)).toBe(true);
  });
});

describe('validatePartial', () => {
  it('should validate partial objects', () => {
    const TestSchema = z.object({
      name: z.string(),
      age: z.number(),
    });

    const result = validatePartial(TestSchema, { name: 'John' });
    expect(result).toEqual({ name: 'John' });
  });

  it('should allow empty object', () => {
    const TestSchema = z.object({
      name: z.string(),
      age: z.number(),
    });

    const result = validatePartial(TestSchema, {});
    expect(result).toEqual({});
  });

  it('should still validate types of provided fields', () => {
    const TestSchema = z.object({
      name: z.string(),
      age: z.number(),
    });

    expect(() => validatePartial(TestSchema, { age: 'not a number' })).toThrow(ValidationError);
  });
});

describe('validateAudioBlob', () => {
  it('should accept valid audio blob', () => {
    const blob = new Blob([new ArrayBuffer(1000)], { type: 'audio/webm' });
    expect(() => validateAudioBlob(blob)).not.toThrow();
  });

  it('should reject null blob', () => {
    expect(() => validateAudioBlob(null as unknown as Blob)).toThrow('Audio blob is required');
  });

  it('should reject empty blob', () => {
    const blob = new Blob([], { type: 'audio/webm' });
    expect(() => validateAudioBlob(blob)).toThrow('empty');
  });

  it('should reject blob exceeding max size', () => {
    const largeArrayBuffer = new ArrayBuffer(MAX_AUDIO_SIZE_BYTES + 1);
    const blob = new Blob([largeArrayBuffer], { type: 'audio/webm' });
    expect(() => validateAudioBlob(blob)).toThrow('too large');
  });

  it('should reject invalid audio type', () => {
    const blob = new Blob([new ArrayBuffer(1000)], { type: 'text/plain' });
    expect(() => validateAudioBlob(blob)).toThrow('Invalid audio type');
  });

  it('should accept all allowed audio types', () => {
    for (const type of ALLOWED_AUDIO_TYPES) {
      const blob = new Blob([new ArrayBuffer(1000)], { type });
      expect(() => validateAudioBlob(blob)).not.toThrow();
    }
  });

  it('should accept blob without type', () => {
    const blob = new Blob([new ArrayBuffer(1000)]);
    expect(() => validateAudioBlob(blob)).not.toThrow();
  });
});

describe('isValidAudioBlob', () => {
  it('should return true for valid blob', () => {
    const blob = new Blob([new ArrayBuffer(1000)], { type: 'audio/webm' });
    expect(isValidAudioBlob(blob)).toBe(true);
  });

  it('should return false for invalid blob', () => {
    const blob = new Blob([], { type: 'audio/webm' });
    expect(isValidAudioBlob(blob)).toBe(false);
  });
});

describe('validateApiKey', () => {
  // Valid key must be 30-50 chars and start with AIza
  const validApiKey = 'AIzaSyA1234567890abcdefghijklmnopqrs'; // 39 chars

  it('should accept valid Gemini API key', () => {
    expect(() => validateApiKey(validApiKey)).not.toThrow();
  });

  it('should reject empty key', () => {
    expect(() => validateApiKey('')).toThrow('API key is required');
  });

  it('should reject whitespace-only key', () => {
    expect(() => validateApiKey('   ')).toThrow('API key is required');
  });

  it('should reject key not starting with AIza', () => {
    expect(() => validateApiKey('invalidKeyStarting12345678901234')).toThrow('should start with "AIza"');
  });

  it('should reject too short key', () => {
    expect(() => validateApiKey('AIzaShort')).toThrow('Invalid API key length');
  });

  it('should reject too long key', () => {
    const longKey = 'AIza' + 'x'.repeat(50);
    expect(() => validateApiKey(longKey)).toThrow('Invalid API key length');
  });

  it('should trim whitespace before validation', () => {
    expect(() => validateApiKey(`  ${validApiKey}  `)).not.toThrow();
  });
});

describe('isValidApiKey', () => {
  const validApiKey = 'AIzaSyA1234567890abcdefghijklmnopqrs'; // 39 chars

  it('should return true for valid key', () => {
    expect(isValidApiKey(validApiKey)).toBe(true);
  });

  it('should return false for invalid key', () => {
    expect(isValidApiKey('')).toBe(false);
    expect(isValidApiKey('invalid')).toBe(false);
  });
});

describe('validateUrl', () => {
  it('should accept valid HTTP URL', () => {
    expect(() => validateUrl('http://example.com')).not.toThrow();
  });

  it('should accept valid HTTPS URL', () => {
    expect(() => validateUrl('https://example.com/path?query=1')).not.toThrow();
  });

  it('should reject empty URL', () => {
    expect(() => validateUrl('')).toThrow('URL is required');
  });

  it('should reject whitespace-only URL', () => {
    expect(() => validateUrl('   ')).toThrow('URL is required');
  });

  it('should reject invalid URL format', () => {
    expect(() => validateUrl('not-a-url')).toThrow('Invalid URL format');
  });

  it('should enforce HTTPS when required', () => {
    expect(() => validateUrl('http://example.com', { requireHttps: true })).toThrow('must use HTTPS');
  });

  it('should accept HTTPS when HTTPS is required', () => {
    expect(() => validateUrl('https://example.com', { requireHttps: true })).not.toThrow();
  });

  it('should reject protocols not in allowed list', () => {
    expect(() =>
      validateUrl('ftp://example.com', { allowedProtocols: ['http:', 'https:'] })
    ).toThrow('Invalid protocol');
  });

  it('should accept custom allowed protocols', () => {
    expect(() =>
      validateUrl('ftp://example.com', { allowedProtocols: ['ftp:'] })
    ).not.toThrow();
  });
});

describe('isValidUrl', () => {
  it('should return true for valid URL', () => {
    expect(isValidUrl('https://example.com')).toBe(true);
  });

  it('should return false for invalid URL', () => {
    expect(isValidUrl('not-a-url')).toBe(false);
  });

  it('should respect options', () => {
    expect(isValidUrl('http://example.com', { requireHttps: true })).toBe(false);
    expect(isValidUrl('https://example.com', { requireHttps: true })).toBe(true);
  });
});

describe('validateShortcut', () => {
  it('should accept valid shortcut', () => {
    expect(() => validateShortcut('Ctrl+Shift+A')).not.toThrow();
  });

  it('should accept shortcut with single modifier', () => {
    expect(() => validateShortcut('Ctrl+A')).not.toThrow();
  });

  it('should accept function keys', () => {
    expect(() => validateShortcut('Ctrl+F1')).not.toThrow();
    expect(() => validateShortcut('Alt+F12')).not.toThrow();
  });

  it('should accept special keys', () => {
    expect(() => validateShortcut('Ctrl+Space')).not.toThrow();
    expect(() => validateShortcut('Alt+Enter')).not.toThrow();
    expect(() => validateShortcut('Ctrl+ArrowUp')).not.toThrow();
  });

  it('should accept numbers', () => {
    expect(() => validateShortcut('Ctrl+Shift+1')).not.toThrow();
  });

  it('should reject empty shortcut', () => {
    expect(() => validateShortcut('')).toThrow('Shortcut is required');
  });

  it('should reject shortcut without modifier', () => {
    expect(() => validateShortcut('A')).toThrow('at least one modifier');
  });

  it('should reject invalid key', () => {
    expect(() => validateShortcut('Ctrl+InvalidKey')).toThrow('Invalid key');
  });

  it('should reject invalid modifier', () => {
    expect(() => validateShortcut('InvalidMod+A')).toThrow('Invalid modifier');
  });

  it('should reject duplicate modifiers', () => {
    expect(() => validateShortcut('Ctrl+Ctrl+A')).toThrow('Duplicate modifiers');
  });

  it('should accept all valid modifiers', () => {
    expect(() => validateShortcut('Ctrl+A')).not.toThrow();
    expect(() => validateShortcut('Alt+A')).not.toThrow();
    expect(() => validateShortcut('Shift+Ctrl+A')).not.toThrow();
    expect(() => validateShortcut('Meta+A')).not.toThrow();
    expect(() => validateShortcut('Command+A')).not.toThrow();
    expect(() => validateShortcut('Control+A')).not.toThrow();
  });
});

describe('isValidShortcut', () => {
  it('should return true for valid shortcut', () => {
    expect(isValidShortcut('Ctrl+Shift+A')).toBe(true);
  });

  it('should return false for invalid shortcut', () => {
    expect(isValidShortcut('A')).toBe(false);
    expect(isValidShortcut('')).toBe(false);
  });
});

describe('validateString', () => {
  it('should accept valid string', () => {
    expect(() => validateString('Hello', 'Name')).not.toThrow();
  });

  it('should reject empty string', () => {
    expect(() => validateString('', 'Name')).toThrow('must be at least 1 character');
  });

  it('should reject whitespace-only string', () => {
    expect(() => validateString('   ', 'Name')).toThrow('must be at least 1 character');
  });

  it('should respect minLength option', () => {
    expect(() => validateString('Hi', 'Name', { minLength: 3 })).toThrow('must be at least 3 character');
  });

  it('should respect maxLength option', () => {
    expect(() => validateString('Hello World', 'Name', { maxLength: 5 })).toThrow('must be at most 5 characters');
  });

  it('should respect pattern option', () => {
    expect(() => validateString('abc123', 'Code', { pattern: /^[a-z]+$/ })).toThrow('invalid format');
  });

  it('should accept string matching pattern', () => {
    expect(() => validateString('abc', 'Code', { pattern: /^[a-z]+$/ })).not.toThrow();
  });
});

describe('validateNumber', () => {
  it('should accept valid number', () => {
    expect(() => validateNumber(42, 'Age')).not.toThrow();
  });

  it('should reject NaN', () => {
    expect(() => validateNumber(NaN, 'Age')).toThrow('must be a valid number');
  });

  it('should reject non-number type', () => {
    expect(() => validateNumber('42' as unknown as number, 'Age')).toThrow('must be a valid number');
  });

  it('should respect min option', () => {
    expect(() => validateNumber(5, 'Age', { min: 10 })).toThrow('must be at least 10');
  });

  it('should respect max option', () => {
    expect(() => validateNumber(100, 'Age', { max: 50 })).toThrow('must be at most 50');
  });

  it('should enforce integer when required', () => {
    expect(() => validateNumber(10.5, 'Count', { integer: true })).toThrow('must be an integer');
  });

  it('should accept integer when integer is required', () => {
    expect(() => validateNumber(10, 'Count', { integer: true })).not.toThrow();
  });

  it('should accept zero', () => {
    expect(() => validateNumber(0, 'Count')).not.toThrow();
  });

  it('should accept negative numbers when allowed', () => {
    expect(() => validateNumber(-5, 'Temperature', { min: -10 })).not.toThrow();
  });
});
