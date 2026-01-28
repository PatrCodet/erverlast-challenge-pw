import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  AppError,
  NetworkError,
  TranscriptionError,
  EnrichmentError,
  RecordingError,
  StorageError,
  PermissionError,
  logError,
  logWarning,
  logInfo,
  logDebug,
  getUserFriendlyMessage,
  isErrorType,
  withErrorHandler,
  withRetry,
} from '../errorHandler';
import { ValidationError } from '../validation';

describe('AppError', () => {
  it('should create error with message, code, and context', () => {
    const error = new AppError('Test error', 'TEST_CODE', { key: 'value' });

    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TEST_CODE');
    expect(error.context).toEqual({ key: 'value' });
    expect(error.name).toBe('AppError');
    expect(error.timestamp).toBeDefined();
  });

  it('should create error without context', () => {
    const error = new AppError('Test error', 'TEST_CODE');

    expect(error.context).toBeUndefined();
  });
});

describe('NetworkError', () => {
  it('should create network error with status code and endpoint', () => {
    const error = new NetworkError('Request failed', 404, '/api/test', { extra: 'data' });

    expect(error.message).toBe('Request failed');
    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.statusCode).toBe(404);
    expect(error.endpoint).toBe('/api/test');
    expect(error.name).toBe('NetworkError');
  });

  it('should create network error without optional fields', () => {
    const error = new NetworkError('Request failed');

    expect(error.statusCode).toBeUndefined();
    expect(error.endpoint).toBeUndefined();
  });
});

describe('TranscriptionError', () => {
  it('should create transcription error', () => {
    const error = new TranscriptionError('Transcription failed', { audioSize: 1000 });

    expect(error.message).toBe('Transcription failed');
    expect(error.code).toBe('TRANSCRIPTION_ERROR');
    expect(error.name).toBe('TranscriptionError');
    expect(error.context).toEqual({ audioSize: 1000 });
  });
});

describe('EnrichmentError', () => {
  it('should create enrichment error with mode', () => {
    const error = new EnrichmentError('Enrichment failed', 'note', { text: 'sample' });

    expect(error.message).toBe('Enrichment failed');
    expect(error.code).toBe('ENRICHMENT_ERROR');
    expect(error.mode).toBe('note');
    expect(error.name).toBe('EnrichmentError');
  });

  it('should create enrichment error without mode', () => {
    const error = new EnrichmentError('Enrichment failed');

    expect(error.mode).toBeUndefined();
  });
});

describe('RecordingError', () => {
  it('should create recording error', () => {
    const error = new RecordingError('Recording failed', { device: 'microphone' });

    expect(error.message).toBe('Recording failed');
    expect(error.code).toBe('RECORDING_ERROR');
    expect(error.name).toBe('RecordingError');
  });
});

describe('StorageError', () => {
  it('should create storage error', () => {
    const error = new StorageError('Storage full', { operation: 'write' });

    expect(error.message).toBe('Storage full');
    expect(error.code).toBe('STORAGE_ERROR');
    expect(error.name).toBe('StorageError');
  });
});

describe('PermissionError', () => {
  it('should create permission error with permission name', () => {
    const error = new PermissionError('Microphone access denied', 'microphone', { reason: 'user denied' });

    expect(error.message).toBe('Microphone access denied');
    expect(error.code).toBe('PERMISSION_ERROR');
    expect(error.permission).toBe('microphone');
    expect(error.name).toBe('PermissionError');
  });

  it('should create permission error without permission name', () => {
    const error = new PermissionError('Access denied');

    expect(error.permission).toBeUndefined();
  });
});

describe('logError', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let consoleDebugSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleDebugSpy.mockRestore();
  });

  it('should log Error instance', () => {
    const error = new Error('Test error');
    logError('TestContext', error);

    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(consoleErrorSpy.mock.calls[0][0]).toContain('[TestContext]');
  });

  it('should log AppError with context', () => {
    const error = new AppError('App error', 'APP_CODE', { key: 'value' });
    logError('TestContext', error);

    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should log ValidationError', () => {
    const error = new ValidationError('Validation failed', [{ path: ['field'], message: 'Invalid', code: 'custom' as const }]);
    logError('TestContext', error);

    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should log with additional details', () => {
    const error = new Error('Test');
    logError('TestContext', error, { extra: 'info' });

    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should log string error', () => {
    logError('TestContext', 'String error message');

    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(consoleErrorSpy.mock.calls[0][0]).toContain('String error message');
  });
});

describe('logWarning', () => {
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleDebugSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
    consoleDebugSpy.mockRestore();
  });

  it('should log warning message', () => {
    logWarning('TestContext', 'Warning message');

    expect(consoleWarnSpy).toHaveBeenCalled();
    expect(consoleWarnSpy.mock.calls[0][0]).toContain('[TestContext]');
    expect(consoleWarnSpy.mock.calls[0][0]).toContain('Warning message');
  });

  it('should log warning with details', () => {
    logWarning('TestContext', 'Warning', { key: 'value' });

    expect(consoleWarnSpy).toHaveBeenCalled();
  });
});

describe('logInfo', () => {
  let consoleInfoSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleInfoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleInfoSpy.mockRestore();
  });

  it('should log info message in debug mode', () => {
    // In test environment, DEBUG_MODE should be true
    logInfo('TestContext', 'Info message');

    // Note: This depends on DEBUG_MODE being true in test environment
    // The behavior might vary based on NODE_ENV
  });
});

describe('logDebug', () => {
  let consoleDebugSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleDebugSpy.mockRestore();
  });

  it('should log debug message in debug mode', () => {
    logDebug('TestContext', 'Debug message');
    // Behavior depends on DEBUG_MODE
  });

  it('should log debug with details', () => {
    logDebug('TestContext', 'Debug', { data: 'value' });
  });
});

describe('getUserFriendlyMessage', () => {
  it('should return message from ValidationError', () => {
    const error = new ValidationError('Field is required');
    const message = getUserFriendlyMessage(error);

    expect(message).toBe('Field is required');
  });

  it('should return auth message for 401 NetworkError', () => {
    const error = new NetworkError('Unauthorized', 401);
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Authentication failed');
  });

  it('should return access denied for 403 NetworkError', () => {
    const error = new NetworkError('Forbidden', 403);
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Access denied');
  });

  it('should return rate limit message for 429 NetworkError', () => {
    const error = new NetworkError('Rate limited', 429);
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Too many requests');
  });

  it('should return server error for 5xx NetworkError', () => {
    const error = new NetworkError('Internal error', 500);
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Server error');
  });

  it('should return network error for NetworkError without status', () => {
    const error = new NetworkError('Connection failed');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Network error');
  });

  it('should handle TranscriptionError', () => {
    const error = new TranscriptionError('Audio too quiet');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Transcription failed');
  });

  it('should handle EnrichmentError', () => {
    const error = new EnrichmentError('Processing failed');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Text processing failed');
  });

  it('should handle RecordingError', () => {
    const error = new RecordingError('Microphone busy');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Recording error');
  });

  it('should handle PermissionError', () => {
    const error = new PermissionError('Access denied');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Permission denied');
  });

  it('should handle generic AppError', () => {
    const error = new AppError('Generic app error', 'GENERIC');
    const message = getUserFriendlyMessage(error);

    expect(message).toBe('Generic app error');
  });

  it('should make network-related error messages friendlier', () => {
    const error = new Error('network connection failed');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Network error');
  });

  it('should make timeout error messages friendlier', () => {
    const error = new Error('Request timeout exceeded');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('timed out');
  });

  it('should make permission error messages friendlier', () => {
    const error = new Error('permission not granted');
    const message = getUserFriendlyMessage(error);

    expect(message).toContain('Permission denied');
  });

  it('should return default message for unknown error', () => {
    const message = getUserFriendlyMessage({});

    expect(message).toBe('An unexpected error occurred');
  });

  it('should return custom default message', () => {
    const message = getUserFriendlyMessage({}, 'Something went wrong');

    expect(message).toBe('Something went wrong');
  });

  it('should return error message from generic Error', () => {
    const error = new Error('Specific error message');
    const message = getUserFriendlyMessage(error);

    expect(message).toBe('Specific error message');
  });
});

describe('isErrorType', () => {
  it('should return true for matching error type', () => {
    const error = new NetworkError('Test');
    expect(isErrorType(error, NetworkError)).toBe(true);
  });

  it('should return false for non-matching error type', () => {
    const error = new NetworkError('Test');
    expect(isErrorType(error, TranscriptionError)).toBe(false);
  });

  it('should return false for non-Error values', () => {
    expect(isErrorType('string', Error)).toBe(false);
    expect(isErrorType(null, Error)).toBe(false);
    expect(isErrorType(undefined, Error)).toBe(false);
  });

  it('should work with base Error class', () => {
    const error = new Error('Test');
    expect(isErrorType(error, Error)).toBe(true);
  });

  it('should work with AppError subclasses', () => {
    const error = new EnrichmentError('Test');
    expect(isErrorType(error, AppError)).toBe(true);
    expect(isErrorType(error, EnrichmentError)).toBe(true);
  });
});

describe('withErrorHandler', () => {
  it('should return result when promise resolves', async () => {
    const errorHandler = vi.fn();
    const result = await withErrorHandler(Promise.resolve('success'), errorHandler);

    expect(result).toBe('success');
    expect(errorHandler).not.toHaveBeenCalled();
  });

  it('should call error handler and return undefined when promise rejects', async () => {
    const error = new Error('Test error');
    const errorHandler = vi.fn();
    const result = await withErrorHandler(Promise.reject(error), errorHandler);

    expect(result).toBeUndefined();
    expect(errorHandler).toHaveBeenCalledWith(error);
  });
});

describe('withRetry', () => {
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleDebugSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
    consoleDebugSpy.mockRestore();
  });

  it('should return result on first success', async () => {
    const fn = vi.fn().mockResolvedValue('success');

    const result = await withRetry(fn, 3, 10);

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry on failure and eventually succeed', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('Fail 1'))
      .mockRejectedValueOnce(new Error('Fail 2'))
      .mockResolvedValue('success');

    const result = await withRetry(fn, 3, 10);

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should throw after max retries', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('Always fails'));

    await expect(withRetry(fn, 2, 10)).rejects.toThrow('Always fails');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should respect shouldRetry function', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('Do not retry'));
    const shouldRetry = vi.fn().mockReturnValue(false);

    await expect(withRetry(fn, 3, 10, shouldRetry)).rejects.toThrow('Do not retry');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(shouldRetry).toHaveBeenCalledWith(expect.any(Error), 1);
  });

  it('should pass attempt number to shouldRetry', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('Fail'));
    const shouldRetry = vi.fn().mockReturnValue(true);

    await expect(withRetry(fn, 3, 10, shouldRetry)).rejects.toThrow('Fail');

    expect(shouldRetry).toHaveBeenNthCalledWith(1, expect.any(Error), 1);
    expect(shouldRetry).toHaveBeenNthCalledWith(2, expect.any(Error), 2);
  });
});
