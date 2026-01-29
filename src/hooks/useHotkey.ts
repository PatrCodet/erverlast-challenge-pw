'use client';

import { useEffect } from 'react';
import { listenToHotkey } from '@/lib/tauri';

interface HotkeyHandlers {
  onToggleRecording?: () => void;
  onAutoPaste?: () => void;
  onExport?: () => void;
  onSettings?: () => void;
  onStartContinuous?: () => void;
}

export function useHotkeys(handlers: HotkeyHandlers): void {
  const { onToggleRecording, onAutoPaste, onExport, onSettings, onStartContinuous } = handlers;

  useEffect(() => {
    // Track mounted state to handle race condition where cleanup runs
    // before async setupListeners completes
    let mounted = true;
    const unlisteners: (() => void)[] = [];

    const setupListeners = async () => {
      if (onToggleRecording) {
        const unlisten = await listenToHotkey(
          'hotkey:toggle-recording',
          onToggleRecording
        );
        if (mounted) {
          unlisteners.push(unlisten);
        } else {
          // Component unmounted during async setup - cleanup immediately
          unlisten();
        }
      }

      if (onAutoPaste) {
        const unlisten = await listenToHotkey('hotkey:auto-paste', onAutoPaste);
        if (mounted) {
          unlisteners.push(unlisten);
        } else {
          unlisten();
        }
      }

      if (onExport) {
        const unlisten = await listenToHotkey('hotkey:export', onExport);
        if (mounted) {
          unlisteners.push(unlisten);
        } else {
          unlisten();
        }
      }

      if (onSettings) {
        const unlisten = await listenToHotkey('hotkey:settings', onSettings);
        if (mounted) {
          unlisteners.push(unlisten);
        } else {
          unlisten();
        }
      }

      if (onStartContinuous) {
        const unlisten = await listenToHotkey('hotkey:start-continuous', onStartContinuous);
        if (mounted) {
          unlisteners.push(unlisten);
        } else {
          unlisten();
        }
      }
    };

    setupListeners();

    return () => {
      mounted = false;
      unlisteners.forEach((unlisten) => unlisten());
    };
  }, [onToggleRecording, onAutoPaste, onExport, onSettings, onStartContinuous]);
}

// Hook for keyboard shortcuts within the app window
export function useKeyboardShortcuts(handlers: {
  onModeChange?: (mode: number) => void;
  onEscape?: () => void;
}): void {
  const { onModeChange, onEscape } = handlers;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore shortcuts when typing in input fields
      const target = event.target as HTMLElement;
      const isInputField =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      // Mode shortcuts (1-8) - only when not in input fields
      if (onModeChange && !event.ctrlKey && !event.metaKey && !event.altKey && !isInputField) {
        const key = event.key;
        if (key >= '1' && key <= '8') {
          event.preventDefault();
          onModeChange(parseInt(key, 10) - 1);
        }
      }

      // Escape to minimize - works even in input fields
      if (event.key === 'Escape' && onEscape) {
        event.preventDefault();
        onEscape();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onModeChange, onEscape]);
}
