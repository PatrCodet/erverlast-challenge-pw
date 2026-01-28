import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useSettings } from '../useSettings';
import { useAppStore } from '@/stores/appStore';
import { DEFAULT_SETTINGS } from '@/types';

// Use vi.hoisted to ensure mocks are available before vi.mock hoisting
const { mockGetSettings, mockSaveSettings, mockSetAlwaysOnTop, mockGetApiKey, mockSaveApiKey } = vi.hoisted(() => ({
  mockGetSettings: vi.fn(),
  mockSaveSettings: vi.fn(),
  mockSetAlwaysOnTop: vi.fn(),
  mockGetApiKey: vi.fn(),
  mockSaveApiKey: vi.fn(),
}));

// Mock the tauri module
vi.mock('@/lib/tauri', () => ({
  getSettings: mockGetSettings,
  saveSettings: mockSaveSettings,
  setAlwaysOnTop: mockSetAlwaysOnTop,
  getApiKey: mockGetApiKey,
  saveApiKey: mockSaveApiKey,
}));

describe('useSettings', () => {
  beforeEach(() => {
    // Reset the store
    useAppStore.setState({
      settings: DEFAULT_SETTINGS,
    });

    // Reset mocks
    vi.clearAllMocks();

    // Default mock implementations
    mockGetSettings.mockResolvedValue(DEFAULT_SETTINGS);
    mockGetApiKey.mockResolvedValue('');
    mockSaveSettings.mockResolvedValue(undefined);
    mockSaveApiKey.mockResolvedValue(undefined);
    mockSetAlwaysOnTop.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should load settings on mount', async () => {
      const savedSettings = { ...DEFAULT_SETTINGS, autoPasteEnabled: true };
      mockGetSettings.mockResolvedValue(savedSettings);

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(mockGetSettings).toHaveBeenCalled();
      expect(result.current.settings.autoPasteEnabled).toBe(true);
    });

    it('should load API key from keychain', async () => {
      mockGetApiKey.mockResolvedValue('AIzaTestKey123456789012345');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(mockGetApiKey).toHaveBeenCalled();
      expect(result.current.apiKey).toBe('AIzaTestKey123456789012345');
      expect(result.current.hasApiKey).toBe(true);
    });

    it('should migrate API key from settings to keychain', async () => {
      const settingsWithApiKey = { ...DEFAULT_SETTINGS, apiKey: 'AIzaOldKey1234567890123456' };
      mockGetSettings.mockResolvedValue(settingsWithApiKey);
      mockGetApiKey
        .mockResolvedValueOnce('') // Initial check - no key in keychain
        .mockResolvedValueOnce('AIzaOldKey1234567890123456'); // Verification read

      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(mockSaveApiKey).toHaveBeenCalledWith('AIzaOldKey1234567890123456');
      expect(result.current.apiKey).toBe('AIzaOldKey1234567890123456');

      consoleSpy.mockRestore();
    });

    it('should keep API key in settings if migration fails', async () => {
      const settingsWithApiKey = { ...DEFAULT_SETTINGS, apiKey: 'AIzaOldKey1234567890123456' };
      mockGetSettings.mockResolvedValue(settingsWithApiKey);
      mockGetApiKey.mockResolvedValue('');
      mockSaveApiKey.mockRejectedValue(new Error('Keychain error'));

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      // Should still have access to the API key from settings
      expect(result.current.apiKey).toBe('AIzaOldKey1234567890123456');

      consoleErrorSpy.mockRestore();
    });

    it('should handle settings load error', async () => {
      mockGetSettings.mockRejectedValue(new Error('Failed to load'));

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      consoleErrorSpy.mockRestore();
    });
  });

  describe('saveSettings', () => {
    it('should save settings without API key', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      const newSettings = { ...DEFAULT_SETTINGS, autoPasteEnabled: true };

      await act(async () => {
        await result.current.saveSettings(newSettings);
      });

      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ apiKey: '' })
      );
    });

    it('should apply always on top setting immediately', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      const newSettings = { ...DEFAULT_SETTINGS, alwaysOnTop: true };

      await act(async () => {
        await result.current.saveSettings(newSettings);
      });

      expect(mockSetAlwaysOnTop).toHaveBeenCalledWith(true);
    });

    it('should throw error if save fails', async () => {
      mockSaveSettings.mockRejectedValue(new Error('Save failed'));

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      await expect(
        act(async () => {
          await result.current.saveSettings(DEFAULT_SETTINGS);
        })
      ).rejects.toThrow('Save failed');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('saveApiKey', () => {
    it('should save API key to keychain', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      await act(async () => {
        await result.current.saveApiKey('AIzaNewKey12345678901234567');
      });

      expect(mockSaveApiKey).toHaveBeenCalledWith('AIzaNewKey12345678901234567');
      expect(result.current.apiKey).toBe('AIzaNewKey12345678901234567');
    });

    it('should throw error if save fails', async () => {
      mockSaveApiKey.mockRejectedValue(new Error('Keychain error'));

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      await expect(
        act(async () => {
          await result.current.saveApiKey('AIzaNewKey12345678901234567');
        })
      ).rejects.toThrow('Keychain error');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('updateSettings', () => {
    it('should merge partial settings', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      await act(async () => {
        await result.current.updateSettings({ autoPasteEnabled: true });
      });

      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          autoPasteEnabled: true,
          transcriptionMode: DEFAULT_SETTINGS.transcriptionMode,
        })
      );
    });
  });

  describe('computed properties', () => {
    it('should return hasApiKey as true when API key exists', async () => {
      mockGetApiKey.mockResolvedValue('AIzaTestKey123456789012345');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(result.current.hasApiKey).toBe(true);
    });

    it('should return hasApiKey as false when no API key', async () => {
      mockGetApiKey.mockResolvedValue('');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(result.current.hasApiKey).toBe(false);
    });

    it('should return isOnlineModeReady when API key exists and online mode', async () => {
      const onlineSettings = { ...DEFAULT_SETTINGS, transcriptionMode: 'online' as const };
      mockGetSettings.mockResolvedValue(onlineSettings);
      mockGetApiKey.mockResolvedValue('AIzaTestKey123456789012345');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(result.current.isOnlineModeReady).toBe(true);
    });

    it('should return isOnlineModeReady as false when offline mode', async () => {
      const offlineSettings = { ...DEFAULT_SETTINGS, transcriptionMode: 'offline' as const };
      mockGetSettings.mockResolvedValue(offlineSettings);
      mockGetApiKey.mockResolvedValue('AIzaTestKey123456789012345');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(result.current.isOnlineModeReady).toBe(false);
    });

    it('should include API key in settings for backward compatibility', async () => {
      mockGetApiKey.mockResolvedValue('AIzaTestKey123456789012345');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      expect(result.current.settings.apiKey).toBe('AIzaTestKey123456789012345');
    });
  });

  describe('API key migration verification failure', () => {
    it('should keep key in settings if verification fails', async () => {
      const settingsWithApiKey = { ...DEFAULT_SETTINGS, apiKey: 'AIzaOldKey1234567890123456' };
      mockGetSettings.mockResolvedValue(settingsWithApiKey);
      mockGetApiKey
        .mockResolvedValueOnce('') // Initial check
        .mockResolvedValueOnce('DifferentKey'); // Verification returns different key

      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isApiKeyLoaded).toBe(true);
      });

      // Should still have access to the original key
      expect(result.current.apiKey).toBe('AIzaOldKey1234567890123456');

      consoleWarnSpy.mockRestore();
    });
  });
});
