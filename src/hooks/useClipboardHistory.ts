import { useEffect } from 'react';
import { useClipboardStore } from '@/stores/clipboardStore';
import { useAppStore } from '@/stores/appStore';
import { listenToHotkey, autoPaste, copyToClipboard } from '@/lib/tauri';
import { toast } from 'sonner';
import type { HotkeyEvent } from '@/lib/tauri';

export function useClipboardHistory() {
  const { items, getItemByIndex, setIsOpen, addItem, loadFromStorage } =
    useClipboardStore();
  const { settings } = useAppStore();

  // Load from storage on mount
  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  // Listen for clipboard history hotkeys
  useEffect(() => {
    if (!settings.clipboardHistoryEnabled) return;

    // Track mounted state to handle race condition where cleanup runs
    // before async setupListeners completes
    let mounted = true;
    const unlisteners: (() => void)[] = [];

    const setupListeners = async () => {
      // Set up listeners for clipboard slots 1-10
      for (let i = 1; i <= 10; i++) {
        const slotIndex = i === 10 ? 0 : i;
        const eventName = `hotkey:clipboard-history-${slotIndex}` as HotkeyEvent;

        const unlisten = await listenToHotkey(eventName, async () => {
          const item = getItemByIndex(i - 1);
          if (item) {
            try {
              if (settings.autoPasteEnabled) {
                await autoPaste(item.text);
                toast.success(`Pasted clipboard slot ${i}`);
              } else {
                await copyToClipboard(item.text);
                toast.success(`Copied clipboard slot ${i}`);
              }
            } catch {
              toast.error('Failed to paste from clipboard history');
            }
          } else {
            toast.info(`Clipboard slot ${i} is empty`);
          }
        });

        if (mounted) {
          unlisteners.push(unlisten);
        } else {
          // Component unmounted during async setup - cleanup immediately
          unlisten();
          return; // Exit loop early since component is unmounted
        }
      }
    };

    setupListeners();

    return () => {
      mounted = false;
      unlisteners.forEach((unlisten) => unlisten());
    };
  }, [settings.clipboardHistoryEnabled, settings.autoPasteEnabled, getItemByIndex]);

  return {
    items,
    addItem,
    openPanel: () => setIsOpen(true),
    closePanel: () => setIsOpen(false),
  };
}
