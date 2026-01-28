/**
 * Error codes for integration-specific failures
 */
export type IntegrationErrorCode =
  | 'DISABLED'
  | 'NO_API_KEY'
  | 'INVALID_CONFIG'
  | 'API_ERROR'
  | 'NETWORK_ERROR'
  | 'VALIDATION_ERROR';

/**
 * Custom error class for integration failures.
 * Provides structured error information including the error code
 * and which integration caused the failure.
 */
export class IntegrationError extends Error {
  constructor(
    message: string,
    public readonly code: IntegrationErrorCode,
    public readonly integration?: string
  ) {
    super(message);
    this.name = 'IntegrationError';

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, IntegrationError);
    }
  }
}
