'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Eye, EyeOff, Save, Shield, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { useSettings } from '@/hooks/useSettings';
import { isTauri, updateHotkeys } from '@/lib/tauri';
import { OfflineSetupGuide } from './OfflineSetupGuide';
import { HotkeySettings } from './HotkeySettings';
import { IntegrationSettings } from './IntegrationSettings';
import type { Settings, TranscriptionMode, HotkeyConfig, IntegrationSettings as IntegrationSettingsType, GoogleOAuthConfig } from '@/types';

type SettingsTab = 'general' | 'shortcuts' | 'integrations' | 'advanced';

export function SettingsDialog() {
  const { isSettingsOpen, setIsSettingsOpen, updateSettings: updateAppStoreSettings } = useAppStore();
  const { settings, apiKey, saveSettings, saveApiKey } = useSettings();

  const [localSettings, setLocalSettings] = useState<Settings>(settings);
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showOfflineSetup, setShowOfflineSetup] = useState(false);
  const [apiKeySaveSuccess, setApiKeySaveSuccess] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  // Refs for focus management
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Define handleClose early so it can be used in useEffect
  const handleClose = useCallback(() => {
    setLocalSettings(settings); // Reset to original
    setLocalApiKey(apiKey);
    setIsSettingsOpen(false);
  }, [settings, apiKey, setIsSettingsOpen]);

  // Track previous open state to detect when dialog opens
  const prevOpenRef = useRef(false);

  // Sync local settings ONLY when dialog opens (not during editing)
  useEffect(() => {
    const justOpened = isSettingsOpen && !prevOpenRef.current;
    prevOpenRef.current = isSettingsOpen;

    if (justOpened) {
      // Store the currently focused element as trigger
      triggerRef.current = document.activeElement as HTMLElement;

      setLocalSettings(settings);
      setLocalApiKey(apiKey);
      setApiKeySaveSuccess(null); // Reset save status
      setShowApiKey(false); // Hide API key when opening
      setActiveTab('general'); // Reset to first tab

      // Focus the close button when dialog opens
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
    } else if (!isSettingsOpen && prevOpenRef.current === false) {
      // Restore focus to trigger element when dialog closes
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
    }
  }, [isSettingsOpen, settings, apiKey]);

  // Handle Escape key to close dialog
  useEffect(() => {
    if (!isSettingsOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSettingsOpen, handleClose]);

  // Focus trap - keep focus within the dialog
  const handleFocusTrap = useCallback((e: KeyboardEvent) => {
    if (!isSettingsOpen || !dialogRef.current || e.key !== 'Tab') return;

    const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const focusableArray = Array.from(focusableElements).filter(
      (el) => !el.hasAttribute('disabled') && el.offsetParent !== null
    );

    if (focusableArray.length === 0) return;

    const firstElement = focusableArray[0];
    const lastElement = focusableArray[focusableArray.length - 1];

    if (!firstElement || !lastElement) return;

    if (e.shiftKey) {
      // Shift+Tab: if on first element, wrap to last
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab: if on last element, wrap to first
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  }, [isSettingsOpen]);

  useEffect(() => {
    if (!isSettingsOpen) return;
    document.addEventListener('keydown', handleFocusTrap);
    return () => document.removeEventListener('keydown', handleFocusTrap);
  }, [isSettingsOpen, handleFocusTrap]);

  const handleSave = async () => {
    setIsSaving(true);
    setApiKeySaveSuccess(null);

    try {
      // Save API key separately to secure keychain
      if (localApiKey !== apiKey) {
        try {
          await saveApiKey(localApiKey);
          setApiKeySaveSuccess(true);
        } catch (keyError) {
          console.error('Failed to save API key to keychain:', keyError);
          setApiKeySaveSuccess(false);
          toast.error('API key could not be saved to secure storage');
        }
      }

      // Update hotkeys if they changed
      const hotkeysChanged =
        JSON.stringify(localSettings.customHotkeys) !==
        JSON.stringify(settings.customHotkeys);
      if (hotkeysChanged) {
        try {
          await updateHotkeys(localSettings.customHotkeys);
        } catch (hotkeyError) {
          console.error('Failed to update hotkeys:', hotkeyError);
          toast.error('Some hotkeys could not be registered');
        }
      }

      // Save settings — this will reload the page to apply cleanly
      await saveSettings(localSettings);
      // Page reloads here, code below only runs if reload fails
      setIsSettingsOpen(false);
      setIsSaving(false);
    } catch (error) {
      console.error('[Settings] Save error:', error);
      toast.error('Failed to save settings');
      setIsSaving(false);
      setIsSettingsOpen(false);
    }
  };

  const updateField = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setLocalSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleHotkeysChange = (hotkeys: HotkeyConfig[]) => {
    setLocalSettings((prev) => ({ ...prev, customHotkeys: hotkeys }));
  };

  const handleIntegrationsChange = (integrations: IntegrationSettingsType) => {
    setLocalSettings((prev) => ({ ...prev, integrations }));
  };

  const handleGoogleOAuthChange = (googleOAuth: GoogleOAuthConfig) => {
    setLocalSettings((prev) => ({ ...prev, googleOAuth }));
    // Also update the app store immediately so other components see the change
    updateAppStoreSettings({ googleOAuth });
  };

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'shortcuts', label: 'Shortcuts' },
    { id: 'integrations', label: 'Integrations' },
    { id: 'advanced', label: 'Advanced' },
  ];

  return (
    <>
      <AnimatePresence>
        {isSettingsOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="settings-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="fixed inset-0 bg-black/50 z-40"
            />

            <motion.div
              key="settings-dialog"
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-title"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50, pointerEvents: 'none' as const }}
              className="fixed inset-x-4 bottom-4 top-auto max-h-[85vh] bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden flex flex-col"
            >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <h2 id="settings-title" className="text-lg font-semibold text-dark-100">Settings</h2>
              <button
                ref={closeButtonRef}
                onClick={handleClose}
                aria-label="Close settings"
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-dark-700">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 px-4 py-2 text-sm font-medium transition-colors relative ${
                    activeTab === tab.id
                      ? 'text-accent-400'
                      : 'text-dark-400 hover:text-dark-200'
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-500"
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* General Tab */}
              {activeTab === 'general' && (
                <>
                  {/* API Key */}
                  <div className="space-y-2">
                    <label htmlFor="api-key-input" className="block text-sm font-medium text-dark-200">
                      Google Gemini API Key
                    </label>
                    <div className="relative">
                      <input
                        id="api-key-input"
                        type={showApiKey ? 'text' : 'password'}
                        value={localApiKey}
                        onChange={(e) => setLocalApiKey(e.target.value)}
                        placeholder="AIza..."
                        aria-describedby="api-key-help"
                        className="w-full px-3 py-2 pr-10 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        aria-label={showApiKey ? "Hide API key" : "Show API key"}
                        aria-pressed={showApiKey}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-dark-400 hover:text-dark-200 transition-colors"
                      >
                        {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <div id="api-key-help" className="flex items-center gap-1.5 text-xs text-dark-500">
                      {isTauri() && apiKeySaveSuccess !== false && (
                        <>
                          <Shield size={12} className="text-green-500" aria-hidden="true" />
                          <span className="text-green-500/80">
                            Securely stored in system keychain
                          </span>
                          <span className="mx-1" aria-hidden="true">|</span>
                        </>
                      )}
                      {apiKeySaveSuccess === false && (
                        <>
                          <Shield size={12} className="text-yellow-500" aria-hidden="true" />
                          <span className="text-yellow-500/80">
                            Could not save to secure storage
                          </span>
                          <span className="mx-1" aria-hidden="true">|</span>
                        </>
                      )}
                      <span>
                        Get your API key from{' '}
                        <a
                          href="https://aistudio.google.com/apikey"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-400 hover:underline"
                        >
                          Google AI Studio
                        </a>
                      </span>
                    </div>
                  </div>

                  {/* Transcription Mode */}
                  <div className="space-y-2">
                    <label id="transcription-mode-label" className="block text-sm font-medium text-dark-200">
                      Transcription Mode
                    </label>
                    <div
                      role="radiogroup"
                      aria-labelledby="transcription-mode-label"
                      className="grid grid-cols-2 gap-2"
                    >
                      {(['online', 'offline'] as TranscriptionMode[]).map((mode) => (
                        <button
                          key={mode}
                          role="radio"
                          aria-checked={localSettings.transcriptionMode === mode}
                          onClick={() => updateField('transcriptionMode', mode)}
                          className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                            localSettings.transcriptionMode === mode
                              ? 'bg-accent-500/20 border-accent-500 text-accent-400'
                              : 'bg-dark-900 border-dark-600 text-dark-300 hover:border-dark-500'
                          }`}
                        >
                          {mode === 'online' ? 'Online (Gemini)' : 'Offline (Local)'}
                        </button>
                      ))}
                    </div>
                    {localSettings.transcriptionMode === 'offline' && (
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-yellow-500">
                          Offline mode requires a Whisper model
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowOfflineSetup(true)}
                          className="flex items-center gap-1 text-xs text-accent-400 hover:text-accent-300"
                        >
                          <HelpCircle size={12} />
                          Setup Guide
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Whisper Model (only for offline) */}
                  {localSettings.transcriptionMode === 'offline' && (
                    <div className="space-y-2">
                      <label htmlFor="whisper-model-select" className="block text-sm font-medium text-dark-200">
                        Whisper Model
                      </label>
                      <select
                        id="whisper-model-select"
                        value={localSettings.whisperModel}
                        onChange={(e) => updateField('whisperModel', e.target.value)}
                        className="w-full px-3 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 focus:outline-none focus:border-accent-500"
                      >
                        <option value="base.en">Base (English only, faster)</option>
                        <option value="base">Base (Multilingual)</option>
                        <option value="small.en">
                          Small (English only, better accuracy)
                        </option>
                        <option value="small">
                          Small (Multilingual, better accuracy)
                        </option>
                      </select>
                    </div>
                  )}

                  {/* Toggles */}
                  <div className="space-y-3">
                    {/* Auto-paste */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="auto-paste-label" className="text-sm font-medium text-dark-200">
                          Auto-Paste
                        </span>
                        <p id="auto-paste-desc" className="text-xs text-dark-500">
                          Automatically paste results to active window
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.autoPasteEnabled}
                        aria-labelledby="auto-paste-label"
                        aria-describedby="auto-paste-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.autoPasteEnabled
                            ? 'bg-accent-500'
                            : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField('autoPasteEnabled', !localSettings.autoPasteEnabled)
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.autoPasteEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Always on top */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="always-on-top-label" className="text-sm font-medium text-dark-200">
                          Always on Top
                        </span>
                        <p id="always-on-top-desc" className="text-xs text-dark-500">
                          Keep window above other windows
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.alwaysOnTop}
                        aria-labelledby="always-on-top-label"
                        aria-describedby="always-on-top-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.alwaysOnTop ? 'bg-accent-500' : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField('alwaysOnTop', !localSettings.alwaysOnTop)
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.alwaysOnTop ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Sounds */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="sounds-label" className="text-sm font-medium text-dark-200">
                          Sound Effects
                        </span>
                        <p id="sounds-desc" className="text-xs text-dark-500">
                          Play sounds for recording start/stop
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.soundsEnabled}
                        aria-labelledby="sounds-label"
                        aria-describedby="sounds-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.soundsEnabled ? 'bg-accent-500' : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField('soundsEnabled', !localSettings.soundsEnabled)
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.soundsEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Shortcuts Tab */}
              {activeTab === 'shortcuts' && (
                <HotkeySettings
                  hotkeys={localSettings.customHotkeys}
                  onChange={handleHotkeysChange}
                />
              )}

              {/* Integrations Tab */}
              {activeTab === 'integrations' && (
                <IntegrationSettings
                  integrations={localSettings.integrations}
                  onChange={handleIntegrationsChange}
                  googleOAuth={localSettings.googleOAuth ?? { clientId: '', clientSecret: '' }}
                  onGoogleOAuthChange={handleGoogleOAuthChange}
                />
              )}

              {/* Advanced Tab */}
              {activeTab === 'advanced' && (
                <>
                  {/* Clipboard History */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="clipboard-history-label" className="text-sm font-medium text-dark-200">
                          Clipboard History
                        </span>
                        <p id="clipboard-history-desc" className="text-xs text-dark-500">
                          Store recent enriched results for quick access
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.clipboardHistoryEnabled}
                        aria-labelledby="clipboard-history-label"
                        aria-describedby="clipboard-history-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.clipboardHistoryEnabled
                            ? 'bg-accent-500'
                            : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField(
                            'clipboardHistoryEnabled',
                            !localSettings.clipboardHistoryEnabled
                          )
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.clipboardHistoryEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    {localSettings.clipboardHistoryEnabled && (
                      <div className="space-y-2 pl-4 border-l-2 border-dark-700">
                        <label htmlFor="history-size-select" className="block text-sm text-dark-300">
                          History Size
                        </label>
                        <select
                          id="history-size-select"
                          value={localSettings.clipboardHistorySize}
                          onChange={(e) =>
                            updateField('clipboardHistorySize', parseInt(e.target.value))
                          }
                          className="w-full px-3 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 text-sm focus:outline-none focus:border-accent-500"
                        >
                          <option value={5}>5 items</option>
                          <option value={10}>10 items</option>
                          <option value={20}>20 items</option>
                          <option value={50}>50 items</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Enrichment Cache */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="enrichment-cache-label" className="text-sm font-medium text-dark-200">
                          Enrichment Cache
                        </span>
                        <p id="enrichment-cache-desc" className="text-xs text-dark-500">
                          Cache results to save API calls for repeated content
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.enrichmentCacheEnabled}
                        aria-labelledby="enrichment-cache-label"
                        aria-describedby="enrichment-cache-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.enrichmentCacheEnabled
                            ? 'bg-accent-500'
                            : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField(
                            'enrichmentCacheEnabled',
                            !localSettings.enrichmentCacheEnabled
                          )
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.enrichmentCacheEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    {localSettings.enrichmentCacheEnabled && (
                      <div className="space-y-2 pl-4 border-l-2 border-dark-700">
                        <label htmlFor="cache-duration-select" className="block text-sm text-dark-300">
                          Cache Duration
                        </label>
                        <select
                          id="cache-duration-select"
                          value={localSettings.enrichmentCacheTTL}
                          onChange={(e) =>
                            updateField('enrichmentCacheTTL', parseInt(e.target.value))
                          }
                          className="w-full px-3 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 text-sm focus:outline-none focus:border-accent-500"
                        >
                          <option value={1}>1 day</option>
                          <option value={7}>7 days</option>
                          <option value={14}>14 days</option>
                          <option value={30}>30 days</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Ollama Integration */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="ollama-label" className="text-sm font-medium text-dark-200">
                          Ollama (Local LLM)
                        </span>
                        <p id="ollama-desc" className="text-xs text-dark-500">
                          Use local Ollama for enrichment instead of Gemini
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.ollamaEnabled}
                        aria-labelledby="ollama-label"
                        aria-describedby="ollama-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.ollamaEnabled ? 'bg-accent-500' : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField('ollamaEnabled', !localSettings.ollamaEnabled)
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.ollamaEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    {localSettings.ollamaEnabled && (
                      <div className="space-y-3 pl-4 border-l-2 border-dark-700">
                        <div className="space-y-2">
                          <label htmlFor="ollama-endpoint-input" className="block text-sm text-dark-300">
                            Ollama Endpoint
                          </label>
                          <input
                            id="ollama-endpoint-input"
                            type="text"
                            value={localSettings.ollamaEndpoint}
                            onChange={(e) =>
                              updateField('ollamaEndpoint', e.target.value)
                            }
                            placeholder="http://localhost:11434"
                            className="w-full px-3 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 text-sm placeholder-dark-500 focus:outline-none focus:border-accent-500"
                          />
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="ollama-model-input" className="block text-sm text-dark-300">Model</label>
                          <input
                            id="ollama-model-input"
                            type="text"
                            value={localSettings.ollamaModel}
                            onChange={(e) => updateField('ollamaModel', e.target.value)}
                            placeholder="llama2"
                            className="w-full px-3 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 text-sm placeholder-dark-500 focus:outline-none focus:border-accent-500"
                          />
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            id="ollama-fallback-checkbox"
                            type="checkbox"
                            checked={localSettings.ollamaFallbackToGemini}
                            onChange={(e) =>
                              updateField('ollamaFallbackToGemini', e.target.checked)
                            }
                            className="rounded border-dark-600 bg-dark-900 text-accent-500 focus:ring-accent-500"
                          />
                          <span className="text-sm text-dark-300">
                            Fallback to Gemini if Ollama is unavailable
                          </span>
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Context Detection */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="context-detection-label" className="text-sm font-medium text-dark-200">
                          Context Detection
                        </span>
                        <p id="context-detection-desc" className="text-xs text-dark-500">
                          Automatically suggest enrichment mode based on content
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.contextDetectionEnabled}
                        aria-labelledby="context-detection-label"
                        aria-describedby="context-detection-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.contextDetectionEnabled
                            ? 'bg-accent-500'
                            : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField(
                            'contextDetectionEnabled',
                            !localSettings.contextDetectionEnabled
                          )
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.contextDetectionEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Follow-up Questions */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="follow-up-label" className="text-sm font-medium text-dark-200">
                          Follow-up Questions
                        </span>
                        <p id="follow-up-desc" className="text-xs text-dark-500">
                          Show suggested refinement options after processing
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.followUpQuestionsEnabled}
                        aria-labelledby="follow-up-label"
                        aria-describedby="follow-up-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.followUpQuestionsEnabled
                            ? 'bg-accent-500'
                            : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField(
                            'followUpQuestionsEnabled',
                            !localSettings.followUpQuestionsEnabled
                          )
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.followUpQuestionsEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Journal */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span id="journal-label" className="text-sm font-medium text-dark-200">
                          Voice Journal
                        </span>
                        <p id="journal-desc" className="text-xs text-dark-500">
                          Auto-save recordings as journal entries with mood tracking
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={localSettings.journalEnabled}
                        aria-labelledby="journal-label"
                        aria-describedby="journal-desc"
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          localSettings.journalEnabled
                            ? 'bg-accent-500'
                            : 'bg-dark-600'
                        }`}
                        onClick={() =>
                          updateField(
                            'journalEnabled',
                            !localSettings.journalEnabled
                          )
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                            localSettings.journalEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-dark-700 bg-dark-800/50">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-colors"
              >
                <Save size={16} />
                {isSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Offline Setup Guide */}
      <OfflineSetupGuide
        isOpen={showOfflineSetup}
        onClose={() => setShowOfflineSetup(false)}
        selectedModel={localSettings.whisperModel}
      />
    </>
  );
}
