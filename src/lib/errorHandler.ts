import { ValidationError } from './validation';
import { DEBUG_MODE } from './constants';

// ============================================
// Error Types
// ============================================

/**
 * Base error class for application-specific errors
 */
export class AppError extends Error {
  public readonly code: string;
  public readonly context?: Record<string, unknown>;
  public readonly timestamp: number;

  constructor(
    message: string,
    code: string,
    context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.context = context;
    this.timestamp = Date.now();

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }
}

/**
 * Error for network/API failures
 */
export class NetworkError extends AppError {
  public readonly statusCode?: number;
  public readonly endpoint?: string;

  constructor(
    message: string,
    statusCode?: number,
    endpoint?: string,
    context?: Record<string, unknown>
  ) {
    super(message, 'NETWORK_ERROR', context);
    this.name = 'NetworkError';
    this.statusCode = statusCode;
    this.endpoint = endpoint;
  }
}

/**
 * Error for transcription failures
 */
export class TranscriptionError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'TRANSCRIPTION_ERROR', context);
    this.name = 'TranscriptionError';
  }
}

/**
 * Error for enrichment failures
 */
export class EnrichmentError extends AppError {
  public readonly mode?: string;

  constructor(
    message: string,
    mode?: string,
    context?: Record<string, unknown>
  ) {
    super(message, 'ENRICHMENT_ERROR', context);
    this.name = 'EnrichmentError';
    this.mode = mode;
  }
}

/**
 * Error for audio recording failures
 */
export class RecordingError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'RECORDING_ERROR', context);
    this.name = 'RecordingError';
  }
}

/**
 * Error for storage failures
 */
export class StorageError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'STORAGE_ERROR', context);
    this.name = 'StorageError';
  }
}

/**
 * Error for permission-related failures
 */
export class PermissionError extends AppError {
  public readonly permission?: string;

  constructor(
    message: string,
    permission?: string,
    context?: Record<string, unknown>
  ) {
    super(message, 'PERMISSION_ERROR', context);
    this.name = 'PermissionError';
    this.permission = permission;
  }
}

// ============================================
// Error Logging
// ============================================

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  context: string;
  message: string;
  timestamp: string;
  error?: unknown;
  details?: Record<string, unknown>;
}

/**
 * Formats an error for logging
 */
function formatError(error: unknown): string {
  if (error instanceof ValidationError) {
    return `${error.message}\nValidation errors:\n${error.getFormattedErrors()}`;
  }

  if (error instanceof AppError) {
    let msg = `[${error.code}] ${error.message}`;
    if (error.context) {
      msg += `\nContext: ${JSON.stringify(error.context)}`;
    }
    return msg;
  }

  if (error instanceof Error) {
    return error.stack || error.message;
  }

  return String(error);
}

/**
 * Creates a log entry object
 */
function createLogEntry(
  level: LogLevel,
  context: string,
  error: unknown,
  details?: Record<string, unknown>
): LogEntry {
  const message = error instanceof Error ? error.message : String(error);

  return {
    level,
    context,
    message,
    timestamp: new Date().toISOString(),
    error: DEBUG_MODE ? error : undefined,
    details,
  };
}

/**
 * Logs an error with context information
 *
 * @param context - The context where the error occurred (e.g., "AudioRecorder", "GeminiAPI")
 * @param error - The error to log
 * @param details - Additional details to include in the log
 *
 * @example
 * ```typescript
 * try {
 *   await transcribeAudio(blob);
 * } catch (error) {
 *   logError('Transcription', error, { audioSize: blob.size });
 * }
 * ```
 */
export function logError(
  context: string,
  error: unknown,
  details?: Record<string, unknown>
): void {
  const entry = createLogEntry('error', context, error, details);

  console.error(`[${context}] ${formatError(error)}`);

  if (DEBUG_MODE && details) {
    console.error('Details:', details);
  }

  // In development, also log the full entry as JSON for debugging
  if (DEBUG_MODE) {
    console.debug('Error entry:', entry);
  }
}

/**
 * Logs a warning with context information
 *
 * @param context - The context where the warning occurred
 * @param message - The warning message
 * @param details - Additional details
 */
export function logWarning(
  context: string,
  message: string,
  details?: Record<string, unknown>
): void {
  const entry = createLogEntry('warn', context, message, details);

  console.warn(`[${context}] ${message}`);

  if (DEBUG_MODE && details) {
    console.warn('Details:', details);
  }

  if (DEBUG_MODE) {
    console.debug('Warning entry:', entry);
  }
}

/**
 * Logs an info message with context
 *
 * @param context - The context of the log
 * @param message - The info message
 * @param details - Additional details
 */
export function logInfo(
  context: string,
  message: string,
  details?: Record<string, unknown>
): void {
  if (!DEBUG_MODE) return;

  console.info(`[${context}] ${message}`);

  if (details) {
    console.info('Details:', details);
  }
}

/**
 * Logs a debug message (only in development)
 *
 * @param context - The context of the log
 * @param message - The debug message
 * @param details - Additional details
 */
export function logDebug(
  context: string,
  message: string,
  details?: Record<string, unknown>
): void {
  if (!DEBUG_MODE) return;

  console.debug(`[${context}] ${message}`);

  if (details) {
    console.debug('Details:', details);
  }
}

// ============================================
// Error Handling Utilities
// ============================================

/**
 * Extracts a user-friendly message from an error
 *
 * @param error - The error to extract a message from
 * @param defaultMessage - Default message if none can be extracted
 * @returns A user-friendly error message
 */
export function getUserFriendlyMessage(
  error: unknown,
  defaultMessage = 'An unexpected error occurred'
): string {
  if (error instanceof ValidationError) {
    return error.message;
  }

  if (error instanceof NetworkError) {
    if (error.statusCode === 401) {
      return 'Authentication failed. Please check your API key.';
    }
    if (error.statusCode === 403) {
      return 'Access denied. Please check your permissions.';
    }
    if (error.statusCode === 429) {
      return 'Too many requests. Please wait a moment and try again.';
    }
    if (error.statusCode && error.statusCode >= 500) {
      return 'Server error. Please try again later.';
    }
    return 'Network error. Please check your connection.';
  }

  if (error instanceof TranscriptionError) {
    return `Transcription failed: ${error.message}`;
  }

  if (error instanceof EnrichmentError) {
    return `Text processing failed: ${error.message}`;
  }

  if (error instanceof RecordingError) {
    return `Recording error: ${error.message}`;
  }

  if (error instanceof PermissionError) {
    return `Permission denied: ${error.message}`;
  }

  if (error instanceof AppError) {
    return error.message;
  }

  if (error instanceof Error) {
    // Check for common error messages and make them friendlier
    if (error.message.includes('network')) {
      return 'Network error. Please check your connection.';
    }
    if (error.message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }
    if (error.message.includes('permission')) {
      return 'Permission denied. Please grant the necessary permissions.';
    }
    return error.message;
  }

  return defaultMessage;
}

/**
 * Checks if an error is a specific type
 *
 * @param error - The error to check
 * @param errorClass - The error class to check against
 */
export function isErrorType<T extends Error>(
  error: unknown,
   
  errorClass: abstract new (...args: any[]) => T
): error is T {
  return error instanceof errorClass;
}

/**
 * Wraps a promise to handle errors with a specific handler
 *
 * @param promise - The promise to wrap
 * @param errorHandler - The error handler function
 * @returns The result of the promise or undefined if an error occurred
 */
export async function withErrorHandler<T>(
  promise: Promise<T>,
  errorHandler: (error: unknown) => void
): Promise<T | undefined> {
  try {
    return await promise;
  } catch (error) {
    errorHandler(error);
    return undefined;
  }
}

/**
 * Creates a retry wrapper for async functions
 *
 * @param fn - The async function to retry
 * @param maxRetries - Maximum number of retries
 * @param delayMs - Delay between retries in milliseconds
 * @param shouldRetry - Optional function to determine if retry should happen
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000,
  shouldRetry: (error: unknown, attempt: number) => boolean = () => true
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // Check if we should retry - break early if shouldRetry returns false
      if (attempt < maxRetries) {
        if (!shouldRetry(error, attempt)) {
          break;
        }
        logWarning('Retry', `Attempt ${attempt} failed, retrying in ${delayMs}ms`, {
          error: error instanceof Error ? error.message : String(error),
        });
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError;
}
