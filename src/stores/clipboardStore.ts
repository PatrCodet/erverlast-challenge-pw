import { create } from 'zustand';
import type { ClipboardHistoryItem, EnrichmentMode } from '@/types';

/** LocalStorage key for persisting clipboard history */
const CLIPBOARD_STORAGE_KEY = 'vol-clipboard-history';

/** Maximum number of items to store in clipboard history */
const MAX_ITEMS = 50;

/**
 * Clipboard state interface for managing enriched text history.
 * Supports pinning, persistence, and quick access to recent items.
 */
interface ClipboardState {
  /** Array of clipboard history items */
  items: ClipboardHistoryItem[];
  /** Whether the clipboard panel is open */
  isOpen: boolean;

  // Actions
  addItem: (text: string, mode: EnrichmentMode, templateId?: string) => void;
  removeItem: (id: string) => void;
  togglePin: (id: string) => void;
  clearAll: () => void;
  clearUnpinned: () => void;
  setIsOpen: (isOpen: boolean) => void;
  loadFromStorage: () => void;
  getItemByIndex: (index: number) => ClipboardHistoryItem | undefined;
}

/**
 * Generates a unique ID for clipboard items.
 * @returns A unique string identifier
 */
function generateId(): string {
  return `clip-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Persists clipboard items to localStorage.
 * @param items - Array of clipboard items to save
 */
function saveToStorage(items: ClipboardHistoryItem[]): void {
  try {
    localStorage.setItem(CLIPBOARD_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Failed to save clipboard history:', e);
  }
}

/**
 * Loads clipboard items from localStorage.
 * @returns Array of clipboard items or empty array on failure
 */
function loadFromStorageHelper(): ClipboardHistoryItem[] {
  try {
    const stored = localStorage.getItem(CLIPBOARD_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load clipboard history:', e);
  }
  return [];
}

export const useClipboardStore = create<ClipboardState>((set, get) => ({
  items: [],
  isOpen: false,

  /**
   * Adds text to clipboard history. Deduplicates existing text.
   * @param text - The text content to add
   * @param mode - The enrichment mode used
   * @param templateId - Optional template identifier
   */
  addItem: (text: string, mode: EnrichmentMode, templateId?: string) => {
    const newItem: ClipboardHistoryItem = {
      id: generateId(),
      text,
      mode,
      timestamp: Date.now(),
      pinned: false,
      templateId,
    };

    set((state) => {
      // Don't add duplicate items (same text)
      const existingIndex = state.items.findIndex((item) => item.text === text);
      let newItems: ClipboardHistoryItem[];

      if (existingIndex !== -1) {
        // Move existing item to top and update timestamp
        const existing = state.items[existingIndex]!;
        newItems = [
          { ...existing, timestamp: Date.now(), mode },
          ...state.items.filter((_, i) => i !== existingIndex),
        ];
      } else {
        // Add new item at top
        newItems = [newItem, ...state.items];
      }

      // Keep pinned items + trim to max
      const pinned = newItems.filter((item) => item.pinned);
      const unpinned = newItems.filter((item) => !item.pinned);
      const trimmedUnpinned = unpinned.slice(0, MAX_ITEMS - pinned.length);
      const finalItems = [...pinned, ...trimmedUnpinned].sort(
        (a, b) => b.timestamp - a.timestamp
      );

      saveToStorage(finalItems);
      return { items: finalItems };
    });
  },

  /**
   * Removes an item from clipboard history.
   * @param id - The unique identifier of the item to remove
   */
  removeItem: (id: string) => {
    set((state) => {
      const newItems = state.items.filter((item) => item.id !== id);
      saveToStorage(newItems);
      return { items: newItems };
    });
  },

  /**
   * Toggles the pinned state of a clipboard item.
   * @param id - The unique identifier of the item to toggle
   */
  togglePin: (id: string) => {
    set((state) => {
      const newItems = state.items.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item
      );
      saveToStorage(newItems);
      return { items: newItems };
    });
  },

  /** Clears all items from clipboard history. */
  clearAll: () => {
    saveToStorage([]);
    set({ items: [] });
  },

  /** Clears all unpinned items from clipboard history. */
  clearUnpinned: () => {
    set((state) => {
      const newItems = state.items.filter((item) => item.pinned);
      saveToStorage(newItems);
      return { items: newItems };
    });
  },

  /** Toggles clipboard panel visibility. @param isOpen - Whether panel is open */
  setIsOpen: (isOpen: boolean) => set({ isOpen }),

  /** Loads clipboard history from localStorage into state. */
  loadFromStorage: () => {
    const items = loadFromStorageHelper();
    set({ items });
  },

  /**
   * Retrieves a clipboard item by its display index.
   * Items are sorted by pinned status, then by timestamp.
   * @param index - The display index (0-based)
   * @returns The clipboard item at that index, or undefined
   */
  getItemByIndex: (index: number) => {
    const state = get();
    // Sort by timestamp descending, pinned first
    const sorted = [...state.items].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.timestamp - a.timestamp;
    });
    return sorted[index];
  },
}));
