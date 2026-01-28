'use client';

import { useEffect, useCallback, useState } from 'react';
import { useAppStore } from '@/stores/appStore';
import {
  getSettings as getTauriSettings,
  saveSettings as saveTauriSettings,
  setAlwaysOnTop,
  getApiKey,
  saveApiKey as saveApiKeyToKeychain,
} from '@/lib/tauri';
import { logError, logWarning, logInfo } from '@/lib/errorHandler';
import type { Settings } from '@/types';

export function useSettings() {
  const { settings, setSettings, apiKey, setApiKey: setApiKeyState } = useAppStore();
  const [isApiKeyLoaded, setIsApiKeyLoaded] = useState(false);

  // Load settings and API key on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        // Load settings from Tauri store
        const savedSettings = await getTauriSettings();
        console.log('[Settings] Loaded settings:', { ...savedSettings, apiKey: savedSettings.apiKey ? '[HIDDEN]' : '(empty)' });
        setSettings(savedSettings);

        // Apply always-on-top setting on startup
        if (savedSettings.alwaysOnTop) {
          await setAlwaysOnTop(true);
        }

        // Load API key from secure keychain
        const storedApiKey = await getApiKey();
        console.log('[Settings] Loaded API key from keychain:', storedApiKey ? '[KEY EXISTS]' : '(empty)');
        setApiKeyState(storedApiKey);

        // Migration: If there's an API key in old settings, migrate it to keychain
        if (savedSettings.apiKey && !storedApiKey) {
          try {
            // Attempt to save to keychain
            await saveApiKeyToKeychain(savedSettings.apiKey);

            // Verify the key was saved successfully by reading it back
            const verifyKey = await getApiKey();
            if (verifyKey === savedSettings.apiKey) {
              // Migration successful - now safe to clear from settings
              setApiKeyState(savedSettings.apiKey);
              const migratedSettings = { ...savedSettings, apiKey: '' };
              await saveTauriSettings(migratedSettings);
              setSettings(migratedSettings);
              logInfo('Settings', 'API key migrated to secure keychain');
            } else {
              // Verification failed - keep key in settings for safety
              logWarning('Settings', 'API key migration verification failed, keeping in settings');
              setApiKeyState(savedSettings.apiKey);
            }
          } catch (migrationError) {
            // Migration failed - keep the key in settings, don't lose it
            logError('Settings', migrationError, { action: 'api-key-migration' });
            // Still use the key from settings
            setApiKeyState(savedSettings.apiKey);
          }
        }

        setIsApiKeyLoaded(true);
      } catch (error) {
        logError('Settings', error, { action: 'load' });
        setIsApiKeyLoaded(true);
      }
    };

    loadSettings();
  }, [setSettings]);

  // Save settings to Tauri store (without API key)
  const saveSettings = useCallback(
    async (newSettings: Settings) => {
      try {
        // Ensure API key is not stored in settings
        const settingsWithoutApiKey = { ...newSettings, apiKey: '' };

        // Persist to Tauri backend (also applies alwaysOnTop on Rust side)
        await saveTauriSettings(settingsWithoutApiKey);

        // Reload the page to apply settings cleanly.
        // Direct setSettings() causes a render cascade that freezes the UI.
        // A reload goes through the normal boot path which works reliably.
        window.location.reload();
      } catch (error) {
        logError('Settings', error, { action: 'save' });
        throw error;
      }
    },
    [setSettings]
  );

  // Save API key to secure keychain
  const saveApiKey = useCallback(async (newApiKey: string) => {
    try {
      console.log('[Settings] Saving API key to keychain...', { keyLength: newApiKey?.length });
      await saveApiKeyToKeychain(newApiKey);
      console.log('[Settings] API key saved to keychain, updating state...');
      setApiKeyState(newApiKey);
      console.log('[Settings] API key state updated');
    } catch (error) {
      console.error('[Settings] Failed to save API key:', error);
      logError('Settings', error, { action: 'save-api-key' });
      throw error;
    }
  }, []);

  // Update partial settings
  const updateSettings = useCallback(
    async (updates: Partial<Settings>) => {
      const newSettings = { ...settings, ...updates };
      await saveSettings(newSettings);
    },
    [settings, saveSettings]
  );

  // Check if API key is configured
  const hasApiKey = Boolean(apiKey);

  // Debug: log when apiKey changes
  useEffect(() => {
    console.log('[Settings] apiKey state changed:', apiKey ? `[KEY: ${apiKey.length} chars]` : '(empty)');
  }, [apiKey]);

  // Check if settings are valid for online mode
  const isOnlineModeReady = hasApiKey && settings.transcriptionMode === 'online';

  return {
    settings: { ...settings, apiKey }, // Include API key for backward compatibility
    apiKey,
    saveSettings,
    saveApiKey,
    updateSettings,
    hasApiKey,
    isOnlineModeReady,
    isApiKeyLoaded,
  };
}
