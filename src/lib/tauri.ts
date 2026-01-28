import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type { Settings, HotkeyConfig } from '@/types';

// Check if we're running in Tauri
export const isTauri = (): boolean => {
  return typeof window !== 'undefined' && '__TAURI__' in window;
};

// Browser storage keys
const BROWSER_SETTINGS_STORAGE = 'vol_settings';

// Default settings for browser mode
const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  transcriptionMode: 'online',
  whisperModel: 'base',
  autoPasteEnabled: false,
  alwaysOnTop: false,
  selectedMode: 'note',
  soundsEnabled: true,
  theme: 'dark',
  customHotkeys: [],
  templates: [],
  clipboardHistoryEnabled: false,
  clipboardHistorySize: 10,
  ollamaEnabled: false,
  ollamaEndpoint: 'http://localhost:11434',
  ollamaModel: 'llama2',
  ollamaFallbackToGemini: true,
  floatingWidgetEnabled: false,
  floatingWidgetPosition: { x: 100, y: 100 },
  multiSpeakerEnabled: false,
  enrolledSpeakers: [],
  journalEnabled: false,
  continuousRecordingEnabled: false,
  continuousSegmentDuration: 30,
  contextDetectionEnabled: false,
  integrations: {
    notion: { enabled: false, apiKey: '' },
    obsidian: { enabled: false, vaultPath: '' },
    slack: { enabled: false, webhookUrl: '' },
    teams: { enabled: false, webhookUrl: '' },
    calendar: { enabled: false, provider: 'none' },
  },
  googleOAuth: { clientId: '', clientSecret: '' },
  enrichmentCacheEnabled: false,
  enrichmentCacheTTL: 7,
  followUpQuestionsEnabled: false,
  translateTargetLanguage: 'English',
};

// Settings commands
export async function getSettings(): Promise<Settings> {
  if (!isTauri()) {
    // Browser fallback: use localStorage (for development)
    const stored = localStorage.getItem(BROWSER_SETTINGS_STORAGE);
    if (stored) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      } catch {
        return DEFAULT_SETTINGS;
      }
    }
    return DEFAULT_SETTINGS;
  }
  return invoke<Settings>('get_settings');
}

export async function saveSettings(settings: Settings): Promise<void> {
  if (!isTauri()) {
    // Browser fallback: use localStorage (for development)
    localStorage.setItem(BROWSER_SETTINGS_STORAGE, JSON.stringify(settings));
    return;
  }
  return invoke('save_settings', { settings });
}

// Clipboard commands
export async function copyToClipboard(text: string): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('copy_to_clipboard', { text });
}

export interface AutoPasteResult {
  copied: boolean;
  pasted: boolean;
}

export async function autoPaste(text: string): Promise<AutoPasteResult> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  await invoke('auto_paste', { text });
  return { copied: true, pasted: true };
}

// Whisper commands for offline transcription
export async function transcribeOffline(
  audioPath: string,
  modelName?: string
): Promise<{ text: string; language?: string }> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('transcribe_offline', { audioPath, modelName });
}

export async function checkModelExists(modelName: string): Promise<boolean> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<boolean>('check_model_exists', { modelName });
}

export async function getModelsDirectory(): Promise<string> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<string>('get_models_directory');
}

export async function isWhisperAvailable(): Promise<boolean> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<boolean>('is_whisper_available');
}

// Keychain commands for secure API key storage
// Falls back to localStorage in browser mode (less secure, for development only)
const BROWSER_API_KEY_STORAGE = 'vol_api_key';

export async function getApiKey(): Promise<string> {
  if (!isTauri()) {
    // Browser fallback: use localStorage (for development)
    return localStorage.getItem(BROWSER_API_KEY_STORAGE) || '';
  }
  return invoke<string>('get_api_key');
}

export async function saveApiKey(apiKey: string): Promise<void> {
  if (!isTauri()) {
    // Browser fallback: use localStorage (for development)
    if (apiKey) {
      localStorage.setItem(BROWSER_API_KEY_STORAGE, apiKey);
    } else {
      localStorage.removeItem(BROWSER_API_KEY_STORAGE);
    }
    return;
  }
  return invoke('save_api_key', { apiKey });
}

export async function hasApiKeyStored(): Promise<boolean> {
  if (!isTauri()) {
    // Browser fallback
    return Boolean(localStorage.getItem(BROWSER_API_KEY_STORAGE));
  }
  return invoke<boolean>('has_api_key');
}

// Hotkey commands
export async function registerCustomHotkey(
  shortcut: string,
  eventName: string
): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('register_custom_hotkey', { shortcut, eventName });
}

export async function unregisterHotkey(shortcut: string): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('unregister_hotkey', { shortcut });
}

export async function updateHotkeys(hotkeys: HotkeyConfig[]): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('update_hotkeys', { hotkeys });
}

export async function validateShortcut(shortcut: string): Promise<boolean> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<boolean>('validate_shortcut', { shortcut });
}

export async function areHotkeysAvailable(): Promise<boolean> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<boolean>('are_hotkeys_available');
}

export async function getHotkeyError(): Promise<string | null> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<string | null>('get_hotkey_error');
}

// Window commands
export async function minimizeWindow(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  const window = getCurrentWindow();
  await window.minimize();
}

export async function maximizeWindow(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  const window = getCurrentWindow();
  const isMaximized = await window.isMaximized();
  if (isMaximized) {
    await window.unmaximize();
  } else {
    await window.maximize();
  }
}

export async function closeWindow(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  const window = getCurrentWindow();
  await window.close();
}

export async function hideWindow(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  const window = getCurrentWindow();
  await window.hide();
}

export async function showWindow(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  const window = getCurrentWindow();
  await window.show();
  await window.setFocus();
}

export async function focusWindow(): Promise<void> {
  if (!isTauri()) {
    return; // No-op in browser mode
  }
  const window = getCurrentWindow();
  await window.setFocus();
}

export async function setAlwaysOnTop(alwaysOnTop: boolean): Promise<void> {
  if (!isTauri()) {
    // No-op in browser mode - window management not available
    return;
  }
  const window = getCurrentWindow();
  await window.setAlwaysOnTop(alwaysOnTop);
}

export async function startDragging(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  const window = getCurrentWindow();
  await window.startDragging();
}

// Event listeners
export type HotkeyEvent =
  | 'hotkey:toggle-recording'
  | 'hotkey:auto-paste'
  | 'hotkey:export'
  | 'hotkey:settings'
  | 'hotkey:clipboard-history-1'
  | 'hotkey:clipboard-history-2'
  | 'hotkey:clipboard-history-3'
  | 'hotkey:clipboard-history-4'
  | 'hotkey:clipboard-history-5'
  | 'hotkey:clipboard-history-6'
  | 'hotkey:clipboard-history-7'
  | 'hotkey:clipboard-history-8'
  | 'hotkey:clipboard-history-9'
  | 'hotkey:clipboard-history-0'
  | 'hotkey:toggle-widget'
  | 'hotkey:start-continuous'
  | 'hotkey:add-bookmark';

export async function listenToHotkey(
  event: HotkeyEvent,
  callback: () => void
): Promise<UnlistenFn> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return listen(event, callback);
}

// Widget commands
export async function showWidget(x: number, y: number): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('show_widget', { x, y });
}

export async function hideWidget(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('hide_widget');
}

export async function closeWidget(): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('close_widget');
}

export async function toggleWidget(x: number, y: number): Promise<boolean> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<boolean>('toggle_widget', { x, y });
}

export async function setWidgetPosition(x: number, y: number): Promise<void> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke('set_widget_position', { x, y });
}

export async function isWidgetVisible(): Promise<boolean> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }
  return invoke<boolean>('is_widget_visible');
}

// Listen to any hotkey event dynamically
export async function listenToAnyHotkey(
  callback: (action: string) => void
): Promise<UnlistenFn[]> {
  if (!isTauri()) {
    throw new Error('This feature requires the desktop application');
  }

  const events: HotkeyEvent[] = [
    'hotkey:toggle-recording',
    'hotkey:auto-paste',
    'hotkey:export',
    'hotkey:settings',
    'hotkey:clipboard-history-1',
    'hotkey:clipboard-history-2',
    'hotkey:clipboard-history-3',
    'hotkey:clipboard-history-4',
    'hotkey:clipboard-history-5',
    'hotkey:clipboard-history-6',
    'hotkey:clipboard-history-7',
    'hotkey:clipboard-history-8',
    'hotkey:clipboard-history-9',
    'hotkey:clipboard-history-0',
    'hotkey:toggle-widget',
    'hotkey:start-continuous',
    'hotkey:add-bookmark',
  ];

  const unlisteners = await Promise.all(
    events.map((event) =>
      listen(event, () => {
        const action = event.replace('hotkey:', '');
        callback(action);
      })
    )
  );

  return unlisteners;
}
