import { describe, it, expect } from 'vitest';
import { IntegrationError, type IntegrationErrorCode } from '../errors';

describe('IntegrationError', () => {
  it('should create error with message and code', () => {
    const error = new IntegrationError('Test error', 'API_ERROR');

    expect(error.message).toBe('Test error');
    expect(error.code).toBe('API_ERROR');
    expect(error.name).toBe('IntegrationError');
    expect(error.integration).toBeUndefined();
  });

  it('should create error with integration name', () => {
    const error = new IntegrationError('Test error', 'API_ERROR', 'notion');

    expect(error.message).toBe('Test error');
    expect(error.code).toBe('API_ERROR');
    expect(error.integration).toBe('notion');
  });

  it('should be an instance of Error', () => {
    const error = new IntegrationError('Test', 'API_ERROR');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(IntegrationError);
  });

  it('should have a stack trace', () => {
    const error = new IntegrationError('Test', 'API_ERROR');

    expect(error.stack).toBeDefined();
  });

  describe('error codes', () => {
    const codes: IntegrationErrorCode[] = [
      'DISABLED',
      'NO_API_KEY',
      'INVALID_CONFIG',
      'API_ERROR',
      'NETWORK_ERROR',
      'VALIDATION_ERROR',
    ];

    it.each(codes)('should accept code: %s', (code) => {
      const error = new IntegrationError('Test', code);
      expect(error.code).toBe(code);
    });
  });

  describe('DISABLED code', () => {
    it('should be used when integration is disabled', () => {
      const error = new IntegrationError('Notion integration is disabled', 'DISABLED', 'notion');

      expect(error.code).toBe('DISABLED');
      expect(error.message).toContain('disabled');
    });
  });

  describe('NO_API_KEY code', () => {
    it('should be used when API key is missing', () => {
      const error = new IntegrationError('API key is required', 'NO_API_KEY', 'slack');

      expect(error.code).toBe('NO_API_KEY');
      expect(error.integration).toBe('slack');
    });
  });

  describe('INVALID_CONFIG code', () => {
    it('should be used for invalid configuration', () => {
      const error = new IntegrationError('Invalid webhook URL', 'INVALID_CONFIG', 'teams');

      expect(error.code).toBe('INVALID_CONFIG');
    });
  });

  describe('API_ERROR code', () => {
    it('should be used for API errors', () => {
      const error = new IntegrationError('API returned 500', 'API_ERROR', 'notion');

      expect(error.code).toBe('API_ERROR');
    });
  });

  describe('NETWORK_ERROR code', () => {
    it('should be used for network failures', () => {
      const error = new IntegrationError('Failed to connect', 'NETWORK_ERROR', 'obsidian');

      expect(error.code).toBe('NETWORK_ERROR');
    });
  });

  describe('VALIDATION_ERROR code', () => {
    it('should be used for validation failures', () => {
      const error = new IntegrationError('Invalid input', 'VALIDATION_ERROR');

      expect(error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('integration property', () => {
    const integrations = ['notion', 'obsidian', 'slack', 'teams', 'calendar'];

    it.each(integrations)('should store integration name: %s', (integration) => {
      const error = new IntegrationError('Test', 'API_ERROR', integration);
      expect(error.integration).toBe(integration);
    });
  });

  describe('error handling', () => {
    it('should be catchable as Error', () => {
      const throwError = () => {
        throw new IntegrationError('Test', 'API_ERROR');
      };

      expect(throwError).toThrow(Error);
    });

    it('should be catchable as IntegrationError', () => {
      const throwError = () => {
        throw new IntegrationError('Test', 'API_ERROR');
      };

      expect(throwError).toThrow(IntegrationError);
    });

    it('should preserve message in catch', () => {
      try {
        throw new IntegrationError('Specific message', 'NETWORK_ERROR', 'notion');
      } catch (error) {
        expect((error as IntegrationError).message).toBe('Specific message');
        expect((error as IntegrationError).code).toBe('NETWORK_ERROR');
        expect((error as IntegrationError).integration).toBe('notion');
      }
    });
  });
});
