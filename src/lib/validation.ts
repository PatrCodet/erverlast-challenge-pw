import { z, ZodSchema, ZodIssue } from 'zod';
import { MAX_AUDIO_SIZE_BYTES, ALLOWED_AUDIO_TYPES } from './constants';

// ============================================
// Custom Validation Error
// ============================================

/**
 * Custom error class for validation failures.
 * Contains both a human-readable message and the detailed Zod issues.
 */
export class ValidationError extends Error {
  public readonly errors: ZodIssue[];

  constructor(message: string, errors: ZodIssue[] = []) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ValidationError);
    }
  }

  /**
   * Returns a formatted string of all validation errors
   */
  getFormattedErrors(): string {
    if (this.errors.length === 0) {
      return this.message;
    }

    return this.errors
      .map((err) => {
        const path = err.path.length > 0 ? `${err.path.join('.')}: ` : '';
        return `${path}${err.message}`;
      })
      .join('\n');
  }

  /**
   * Returns errors grouped by field path
   */
  getErrorsByField(): Record<string, string[]> {
    const result: Record<string, string[]> = {};

    for (const err of this.errors) {
      const path = err.path.join('.') || '_root';
      if (!result[path]) {
        result[path] = [];
      }
      result[path].push(err.message);
    }

    return result;
  }
}

// ============================================
// Validation Functions
// ============================================

/**
 * Validates data against a Zod schema and throws a ValidationError if invalid.
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns The validated and typed data
 * @throws ValidationError if validation fails
 *
 * @example
 * ```typescript
 * const validSettings = validate(SettingsSchema, rawSettingsData);
 * ```
 */
export function validate<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw new ValidationError(
      `Validation failed: ${result.error.message}`,
      result.error.issues
    );
  }

  return result.data;
}

/**
 * Safely validates data against a Zod schema without throwing.
 * Returns null if validation fails.
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns The validated data or null if invalid
 *
 * @example
 * ```typescript
 * const settings = safeValidate(SettingsSchema, rawData);
 * if (settings === null) {
 *   // Handle invalid data
 * }
 * ```
 */
export function safeValidate<T>(schema: ZodSchema<T>, data: unknown): T | null {
  const result = schema.safeParse(data);
  return result.success ? result.data : null;
}

/**
 * Validates data and returns a result object with success status and either
 * the validated data or the validation errors.
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns A result object with success status and data or errors
 *
 * @example
 * ```typescript
 * const result = validateWithResult(SettingsSchema, rawData);
 * if (result.success) {
 *   console.log(result.data);
 * } else {
 *   console.error(result.errors);
 * }
 * ```
 */
export function validateWithResult<T>(
  schema: ZodSchema<T>,
  data: unknown
):
  | { success: true; data: T; errors: null }
  | { success: false; data: null; errors: ZodIssue[] } {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data, errors: null };
  }

  return { success: false, data: null, errors: result.error.issues };
}

/**
 * Validates a partial object, useful for form validation where not all fields
 * are required initially.
 *
 * @param schema - The Zod schema to validate against (will be made partial)
 * @param data - The partial data to validate
 * @returns The validated partial data
 */
export function validatePartial<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  data: unknown
): Partial<z.infer<z.ZodObject<T>>> {
  const partialSchema = schema.partial();
  return validate(partialSchema, data);
}

// ============================================
// Audio Validation
// ============================================

/**
 * Validates an audio blob for size and type constraints.
 *
 * @param blob - The audio blob to validate
 * @throws ValidationError if the blob is invalid
 *
 * @example
 * ```typescript
 * validateAudioBlob(recordedAudioBlob);
 * ```
 */
export function validateAudioBlob(blob: Blob): void {
  if (!blob) {
    throw new ValidationError('Audio blob is required', []);
  }

  if (blob.size === 0) {
    throw new ValidationError('Audio blob is empty', []);
  }

  if (blob.size > MAX_AUDIO_SIZE_BYTES) {
    const sizeMB = (blob.size / 1024 / 1024).toFixed(2);
    const maxSizeMB = (MAX_AUDIO_SIZE_BYTES / 1024 / 1024).toFixed(0);
    throw new ValidationError(
      `Audio file too large: ${sizeMB}MB (maximum: ${maxSizeMB}MB)`,
      []
    );
  }

  // Check MIME type if available
  if (blob.type && !ALLOWED_AUDIO_TYPES.includes(blob.type)) {
    throw new ValidationError(
      `Invalid audio type: ${blob.type}. Allowed types: ${ALLOWED_AUDIO_TYPES.join(', ')}`,
      []
    );
  }
}

/**
 * Safely validates an audio blob without throwing.
 *
 * @param blob - The audio blob to validate
 * @returns True if valid, false otherwise
 */
export function isValidAudioBlob(blob: Blob): boolean {
  try {
    validateAudioBlob(blob);
    return true;
  } catch {
    return false;
  }
}

// ============================================
// API Key Validation
// ============================================

/**
 * Validates a Google AI API key format.
 *
 * @param key - The API key to validate
 * @throws ValidationError if the key is invalid
 *
 * @example
 * ```typescript
 * validateApiKey(userProvidedApiKey);
 * ```
 */
export function validateApiKey(key: string): void {
  if (!key || key.trim() === '') {
    throw new ValidationError('API key is required', []);
  }

  const trimmedKey = key.trim();

  // Google AI API keys typically start with "AIza"
  if (!trimmedKey.startsWith('AIza')) {
    throw new ValidationError(
      'Invalid API key format. Google AI API keys should start with "AIza"',
      []
    );
  }

  // API keys are typically 39 characters
  if (trimmedKey.length < 30 || trimmedKey.length > 50) {
    throw new ValidationError(
      'Invalid API key length. Please check your API key',
      []
    );
  }
}

/**
 * Safely validates an API key without throwing.
 *
 * @param key - The API key to validate
 * @returns True if valid, false otherwise
 */
export function isValidApiKey(key: string): boolean {
  try {
    validateApiKey(key);
    return true;
  } catch {
    return false;
  }
}

// ============================================
// URL Validation
// ============================================

/**
 * Validates a URL string.
 *
 * @param url - The URL to validate
 * @param options - Validation options
 * @throws ValidationError if the URL is invalid
 */
export function validateUrl(
  url: string,
  options: { requireHttps?: boolean; allowedProtocols?: string[] } = {}
): void {
  const { requireHttps = false, allowedProtocols = ['http:', 'https:'] } = options;

  if (!url || url.trim() === '') {
    throw new ValidationError('URL is required', []);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new ValidationError(`Invalid URL format: ${url}`, []);
  }

  if (requireHttps && parsedUrl.protocol !== 'https:') {
    throw new ValidationError('URL must use HTTPS', []);
  }

  if (!allowedProtocols.includes(parsedUrl.protocol)) {
    throw new ValidationError(
      `Invalid protocol: ${parsedUrl.protocol}. Allowed: ${allowedProtocols.join(', ')}`,
      []
    );
  }
}

/**
 * Safely validates a URL without throwing.
 *
 * @param url - The URL to validate
 * @param options - Validation options
 * @returns True if valid, false otherwise
 */
export function isValidUrl(
  url: string,
  options: { requireHttps?: boolean; allowedProtocols?: string[] } = {}
): boolean {
  try {
    validateUrl(url, options);
    return true;
  } catch {
    return false;
  }
}

// ============================================
// Shortcut Validation
// ============================================

const VALID_MODIFIERS = ['Ctrl', 'Alt', 'Shift', 'Meta', 'Command', 'Control'];
const VALID_KEYS = [
  // Letters
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  // Numbers
  ...'0123456789'.split(''),
  // Function keys
  ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
  // Special keys
  'Space',
  'Enter',
  'Tab',
  'Escape',
  'Backspace',
  'Delete',
  'Insert',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
];

/**
 * Validates a keyboard shortcut format.
 *
 * @param shortcut - The shortcut string to validate (e.g., "Ctrl+Shift+A")
 * @throws ValidationError if the shortcut is invalid
 */
export function validateShortcut(shortcut: string): void {
  if (!shortcut || shortcut.trim() === '') {
    throw new ValidationError('Shortcut is required', []);
  }

  const parts = shortcut.split('+').map((p) => p.trim());

  if (parts.length < 2) {
    throw new ValidationError(
      'Shortcut must include at least one modifier and a key',
      []
    );
  }

  const key = parts[parts.length - 1] as string;
  const modifiers = parts.slice(0, -1);

  // Check if key is valid (key is guaranteed to exist since parts.length >= 2)
  const normalizedKey = key.length === 1 ? key.toUpperCase() : key;
  if (!VALID_KEYS.includes(normalizedKey)) {
    throw new ValidationError(
      `Invalid key: ${key}. Must be a letter, number, function key, or special key`,
      []
    );
  }

  // Check if modifiers are valid
  for (const mod of modifiers) {
    if (!VALID_MODIFIERS.includes(mod)) {
      throw new ValidationError(
        `Invalid modifier: ${mod}. Valid modifiers: ${VALID_MODIFIERS.join(', ')}`,
        []
      );
    }
  }

  // Check for duplicate modifiers
  const uniqueModifiers = new Set(modifiers);
  if (uniqueModifiers.size !== modifiers.length) {
    throw new ValidationError('Duplicate modifiers are not allowed', []);
  }
}

/**
 * Safely validates a keyboard shortcut without throwing.
 *
 * @param shortcut - The shortcut to validate
 * @returns True if valid, false otherwise
 */
export function isValidShortcut(shortcut: string): boolean {
  try {
    validateShortcut(shortcut);
    return true;
  } catch {
    return false;
  }
}

// ============================================
// String Validation Helpers
// ============================================

/**
 * Validates that a string is not empty and optionally checks length constraints.
 *
 * @param value - The string to validate
 * @param fieldName - The name of the field (for error messages)
 * @param options - Validation options
 * @throws ValidationError if validation fails
 */
export function validateString(
  value: string,
  fieldName: string,
  options: { minLength?: number; maxLength?: number; pattern?: RegExp } = {}
): void {
  const { minLength = 1, maxLength, pattern } = options;

  if (!value || value.trim().length < minLength) {
    throw new ValidationError(
      `${fieldName} must be at least ${minLength} character(s)`,
      []
    );
  }

  if (maxLength !== undefined && value.length > maxLength) {
    throw new ValidationError(
      `${fieldName} must be at most ${maxLength} characters`,
      []
    );
  }

  if (pattern && !pattern.test(value)) {
    throw new ValidationError(`${fieldName} has an invalid format`, []);
  }
}

/**
 * Validates that a number is within specified bounds.
 *
 * @param value - The number to validate
 * @param fieldName - The name of the field (for error messages)
 * @param options - Validation options
 * @throws ValidationError if validation fails
 */
export function validateNumber(
  value: number,
  fieldName: string,
  options: { min?: number; max?: number; integer?: boolean } = {}
): void {
  const { min, max, integer = false } = options;

  if (typeof value !== 'number' || isNaN(value)) {
    throw new ValidationError(`${fieldName} must be a valid number`, []);
  }

  if (integer && !Number.isInteger(value)) {
    throw new ValidationError(`${fieldName} must be an integer`, []);
  }

  if (min !== undefined && value < min) {
    throw new ValidationError(`${fieldName} must be at least ${min}`, []);
  }

  if (max !== undefined && value > max) {
    throw new ValidationError(`${fieldName} must be at most ${max}`, []);
  }
}
