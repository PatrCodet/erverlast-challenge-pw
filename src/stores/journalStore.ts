import { create } from 'zustand';
import type { JournalEntry } from '@/types';
import { format } from 'date-fns';

/** LocalStorage key for persisting journal entries */
const JOURNAL_STORAGE_KEY = 'vol-journal';

/**
 * Generates a unique ID for journal entries.
 * @returns A unique string identifier
 */
function generateId(): string {
  return `journal-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Loads journal entries from localStorage.
 * @returns Array of journal entries or empty array on failure
 */
function loadJournal(): JournalEntry[] {
  try {
    const stored = localStorage.getItem(JOURNAL_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load journal:', e);
  }
  return [];
}

/**
 * Persists journal entries to localStorage.
 * @param entries - Array of journal entries to save
 */
function saveJournal(entries: JournalEntry[]): void {
  try {
    localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(entries));
  } catch (e) {
    console.error('Failed to save journal:', e);
  }
}

/**
 * Journal state interface for managing voice journal entries.
 * Supports CRUD operations, date-based queries, mood tracking, and tagging.
 */
interface JournalState {
  entries: JournalEntry[];
  isOpen: boolean;
  selectedEntry: JournalEntry | null;

  // Actions
  addEntry: (entry: Omit<JournalEntry, 'id' | 'date'>) => JournalEntry;
  updateEntry: (id: string, updates: Partial<JournalEntry>) => void;
  removeEntry: (id: string) => void;
  loadEntries: () => void;
  setIsOpen: (isOpen: boolean) => void;
  setSelectedEntry: (entry: JournalEntry | null) => void;

  // Queries
  getEntriesByDate: (date: string) => JournalEntry[];
  getEntriesForMonth: (year: number, month: number) => JournalEntry[];
  getMoodTrend: (days: number) => { date: string; score: number }[];
  getTags: () => string[];
}

export const useJournalStore = create<JournalState>((set, get) => ({
  entries: [],
  isOpen: false,
  selectedEntry: null,

  /**
   * Adds a new journal entry with auto-generated ID and current date.
   * @param entryData - Entry data without id and date
   * @returns The created journal entry
   */
  addEntry: (entryData) => {
    const entry: JournalEntry = {
      ...entryData,
      id: generateId(),
      date: format(new Date(), 'yyyy-MM-dd'),
    };

    set((state) => {
      const newEntries = [entry, ...state.entries];
      saveJournal(newEntries);
      return { entries: newEntries };
    });

    return entry;
  },

  /**
   * Updates an existing journal entry.
   * @param id - The unique identifier of the entry to update
   * @param updates - Partial entry object with values to update
   */
  updateEntry: (id, updates) => {
    set((state) => {
      const newEntries = state.entries.map((e) =>
        e.id === id ? { ...e, ...updates } : e
      );
      saveJournal(newEntries);
      return { entries: newEntries };
    });
  },

  /**
   * Removes a journal entry by its ID.
   * @param id - The unique identifier of the entry to remove
   */
  removeEntry: (id) => {
    set((state) => {
      const newEntries = state.entries.filter((e) => e.id !== id);
      saveJournal(newEntries);
      return { entries: newEntries };
    });
  },

  /** Loads all journal entries from localStorage into state. */
  loadEntries: () => {
    const entries = loadJournal();
    set({ entries });
  },

  /** Toggles journal panel visibility. @param isOpen - Whether journal is open */
  setIsOpen: (isOpen) => set({ isOpen }),

  /** Sets the currently selected entry. @param entry - Entry to select or null */
  setSelectedEntry: (entry) => set({ selectedEntry: entry }),

  /**
   * Retrieves all entries for a specific date.
   * @param date - Date string in 'yyyy-MM-dd' format
   * @returns Array of entries for that date
   */
  getEntriesByDate: (date) => {
    return get().entries.filter((e) => e.date === date);
  },

  /**
   * Retrieves all entries for a specific month.
   * @param year - The year (e.g., 2024)
   * @param month - The month (0-indexed, 0 = January)
   * @returns Array of entries for that month
   */
  getEntriesForMonth: (year, month) => {
    const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
    return get().entries.filter((e) => e.date.startsWith(monthStr));
  },

  /**
   * Calculates the mood trend over a specified number of days.
   * @param days - Number of days to analyze
   * @returns Array of date/score pairs for days with mood data
   */
  getMoodTrend: (days) => {
    const entries = get().entries;
    const result: { date: string; score: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = format(date, 'yyyy-MM-dd');

      const dayEntries = entries.filter(
        (e) => e.date === dateStr && e.moodScore !== undefined
      );

      if (dayEntries.length > 0) {
        const avgScore =
          dayEntries.reduce((sum, e) => sum + (e.moodScore || 0), 0) /
          dayEntries.length;
        result.push({ date: dateStr, score: avgScore });
      }
    }

    return result;
  },

  /**
   * Retrieves all unique tags used across all entries.
   * @returns Sorted array of unique tag strings
   */
  getTags: () => {
    const entries = get().entries;
    const tagSet = new Set<string>();
    entries.forEach((e) => e.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  },
}));
