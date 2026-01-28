import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { useJournalStore } from '../journalStore';
import { format, subDays } from 'date-fns';

describe('journalStore', () => {
  beforeEach(() => {
    // Reset store state
    useJournalStore.setState({
      entries: [],
      isOpen: false,
      selectedEntry: null,
    });
    // Clear localStorage
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('addEntry', () => {
    it('should add a new journal entry', () => {
      const entryData = {
        transcript: 'Test transcript',
        enrichedText: 'Enriched text',
        tags: ['test', 'journal'],
      };

      const entry = useJournalStore.getState().addEntry(entryData);

      expect(entry.id).toBeDefined();
      expect(entry.id).toMatch(/^journal-/);
      expect(entry.transcript).toBe('Test transcript');
      expect(entry.enrichedText).toBe('Enriched text');
      expect(entry.tags).toEqual(['test', 'journal']);
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const entries = useJournalStore.getState().entries;
      expect(entries).toHaveLength(1);
      expect(entries[0]).toEqual(entry);
    });

    it('should add entry with mood', () => {
      const entryData = {
        transcript: 'Good day',
        enrichedText: 'Enriched',
        tags: [],
        mood: 'positive' as const,
        moodScore: 0.8,
      };

      const entry = useJournalStore.getState().addEntry(entryData);

      expect(entry.mood).toBe('positive');
      expect(entry.moodScore).toBe(0.8);
    });

    it('should prepend new entries to list', () => {
      const { addEntry } = useJournalStore.getState();

      addEntry({ transcript: 'First', enrichedText: 'First', tags: [] });
      addEntry({ transcript: 'Second', enrichedText: 'Second', tags: [] });

      const entries = useJournalStore.getState().entries;
      expect(entries[0]?.transcript).toBe('Second');
      expect(entries[1]?.transcript).toBe('First');
    });

    it('should persist entry to localStorage', () => {
      const entryData = {
        transcript: 'Test',
        enrichedText: 'Enriched',
        tags: [],
      };

      useJournalStore.getState().addEntry(entryData);

      expect(localStorage.setItem).toHaveBeenCalled();
      const mockCalls = (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls;
      const savedData = JSON.parse(mockCalls[0]?.[1] ?? '[]');
      expect(savedData).toHaveLength(1);
      expect(savedData[0].transcript).toBe('Test');
    });

    it('should generate current date for entry', () => {
      const today = format(new Date(), 'yyyy-MM-dd');

      const entry = useJournalStore.getState().addEntry({
        transcript: 'Test',
        enrichedText: 'Enriched',
        tags: [],
      });

      expect(entry.date).toBe(today);
    });
  });

  describe('updateEntry', () => {
    it('should update an existing entry', () => {
      const entry = useJournalStore.getState().addEntry({
        transcript: 'Original',
        enrichedText: 'Original enriched',
        tags: ['old'],
      });

      useJournalStore.getState().updateEntry(entry.id, {
        transcript: 'Updated',
        tags: ['new'],
      });

      const updated = useJournalStore.getState().entries[0];
      expect(updated?.transcript).toBe('Updated');
      expect(updated?.enrichedText).toBe('Original enriched');
      expect(updated?.tags).toEqual(['new']);
    });

    it('should persist updates to localStorage', () => {
      const entry = useJournalStore.getState().addEntry({
        transcript: 'Test',
        enrichedText: 'Enriched',
        tags: [],
      });

      vi.clearAllMocks();
      useJournalStore.getState().updateEntry(entry.id, { transcript: 'Updated' });

      expect(localStorage.setItem).toHaveBeenCalled();
    });

    it('should not affect other entries', () => {
      const entry1 = useJournalStore.getState().addEntry({
        transcript: 'First',
        enrichedText: 'First',
        tags: [],
      });
      const entry2 = useJournalStore.getState().addEntry({
        transcript: 'Second',
        enrichedText: 'Second',
        tags: [],
      });

      useJournalStore.getState().updateEntry(entry1.id, { transcript: 'Updated First' });

      const entries = useJournalStore.getState().entries;
      const secondEntry = entries.find((e) => e.id === entry2.id);
      expect(secondEntry?.transcript).toBe('Second');
    });
  });

  describe('removeEntry', () => {
    it('should remove an entry by id', () => {
      const entry = useJournalStore.getState().addEntry({
        transcript: 'Test',
        enrichedText: 'Enriched',
        tags: [],
      });

      expect(useJournalStore.getState().entries).toHaveLength(1);

      useJournalStore.getState().removeEntry(entry.id);

      expect(useJournalStore.getState().entries).toHaveLength(0);
    });

    it('should persist removal to localStorage', () => {
      const entry = useJournalStore.getState().addEntry({
        transcript: 'Test',
        enrichedText: 'Enriched',
        tags: [],
      });

      vi.clearAllMocks();
      useJournalStore.getState().removeEntry(entry.id);

      expect(localStorage.setItem).toHaveBeenCalled();
      const mockCalls = (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls;
      const savedData = JSON.parse(mockCalls[0]?.[1] ?? '[]');
      expect(savedData).toHaveLength(0);
    });

    it('should only remove matching entry', () => {
      useJournalStore.getState().addEntry({
        transcript: 'First',
        enrichedText: 'First',
        tags: [],
      });
      const entry2 = useJournalStore.getState().addEntry({
        transcript: 'Second',
        enrichedText: 'Second',
        tags: [],
      });

      useJournalStore.getState().removeEntry(entry2.id);

      const entries = useJournalStore.getState().entries;
      expect(entries).toHaveLength(1);
      expect(entries[0]?.transcript).toBe('First');
    });
  });

  describe('loadEntries', () => {
    it('should load entries from localStorage', () => {
      const mockEntries = [
        {
          id: 'j-1',
          date: '2024-01-15',
          transcript: 'Test 1',
          enrichedText: 'Enriched 1',
          tags: ['test'],
        },
        {
          id: 'j-2',
          date: '2024-01-16',
          transcript: 'Test 2',
          enrichedText: 'Enriched 2',
          tags: [],
        },
      ];

      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(
        JSON.stringify(mockEntries)
      );

      useJournalStore.getState().loadEntries();

      const entries = useJournalStore.getState().entries;
      expect(entries).toHaveLength(2);
      expect(entries[0]?.id).toBe('j-1');
      expect(entries[1]?.id).toBe('j-2');
    });

    it('should return empty array if nothing stored', () => {
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(null);

      useJournalStore.getState().loadEntries();

      expect(useJournalStore.getState().entries).toEqual([]);
    });

    it('should handle invalid JSON gracefully', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue('invalid json');

      useJournalStore.getState().loadEntries();

      expect(useJournalStore.getState().entries).toEqual([]);
      consoleErrorSpy.mockRestore();
    });
  });

  describe('setIsOpen', () => {
    it('should set isOpen state', () => {
      expect(useJournalStore.getState().isOpen).toBe(false);

      useJournalStore.getState().setIsOpen(true);
      expect(useJournalStore.getState().isOpen).toBe(true);

      useJournalStore.getState().setIsOpen(false);
      expect(useJournalStore.getState().isOpen).toBe(false);
    });
  });

  describe('setSelectedEntry', () => {
    it('should set selected entry', () => {
      const entry = useJournalStore.getState().addEntry({
        transcript: 'Test',
        enrichedText: 'Enriched',
        tags: [],
      });

      useJournalStore.getState().setSelectedEntry(entry);

      expect(useJournalStore.getState().selectedEntry).toEqual(entry);
    });

    it('should clear selected entry with null', () => {
      const entry = useJournalStore.getState().addEntry({
        transcript: 'Test',
        enrichedText: 'Enriched',
        tags: [],
      });

      useJournalStore.getState().setSelectedEntry(entry);
      useJournalStore.getState().setSelectedEntry(null);

      expect(useJournalStore.getState().selectedEntry).toBeNull();
    });
  });

  describe('getEntriesByDate', () => {
    it('should return entries for a specific date', () => {
      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: '2024-01-15', transcript: 'A', enrichedText: 'A', tags: [] },
          { id: 'j-2', date: '2024-01-15', transcript: 'B', enrichedText: 'B', tags: [] },
          { id: 'j-3', date: '2024-01-16', transcript: 'C', enrichedText: 'C', tags: [] },
        ],
      });

      const entries = useJournalStore.getState().getEntriesByDate('2024-01-15');

      expect(entries).toHaveLength(2);
      expect(entries.map((e) => e.transcript)).toEqual(['A', 'B']);
    });

    it('should return empty array if no entries for date', () => {
      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: '2024-01-15', transcript: 'A', enrichedText: 'A', tags: [] },
        ],
      });

      const entries = useJournalStore.getState().getEntriesByDate('2024-01-20');

      expect(entries).toEqual([]);
    });
  });

  describe('getEntriesForMonth', () => {
    it('should return entries for a specific month', () => {
      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: '2024-01-05', transcript: 'A', enrichedText: 'A', tags: [] },
          { id: 'j-2', date: '2024-01-20', transcript: 'B', enrichedText: 'B', tags: [] },
          { id: 'j-3', date: '2024-02-10', transcript: 'C', enrichedText: 'C', tags: [] },
        ],
      });

      const entries = useJournalStore.getState().getEntriesForMonth(2024, 0); // January

      expect(entries).toHaveLength(2);
      expect(entries.map((e) => e.transcript)).toEqual(['A', 'B']);
    });

    it('should handle month with leading zero correctly', () => {
      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: '2024-05-15', transcript: 'May', enrichedText: 'May', tags: [] },
        ],
      });

      const entries = useJournalStore.getState().getEntriesForMonth(2024, 4); // May (0-indexed)

      expect(entries).toHaveLength(1);
    });
  });

  describe('getMoodTrend', () => {
    it('should return mood trend for specified days', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-20'));

      const today = format(new Date(), 'yyyy-MM-dd');
      const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');

      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: today, transcript: 'A', enrichedText: 'A', tags: [], moodScore: 0.8 },
          { id: 'j-2', date: today, transcript: 'B', enrichedText: 'B', tags: [], moodScore: 0.6 },
          { id: 'j-3', date: yesterday, transcript: 'C', enrichedText: 'C', tags: [], moodScore: -0.5 },
        ],
      });

      const trend = useJournalStore.getState().getMoodTrend(7);

      expect(trend).toHaveLength(2);
      const todayEntry = trend.find((t) => t.date === today);
      expect(todayEntry?.score).toBe(0.7); // Average of 0.8 and 0.6
    });

    it('should skip days without mood scores', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-20'));

      const today = format(new Date(), 'yyyy-MM-dd');

      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: today, transcript: 'A', enrichedText: 'A', tags: [] },
        ],
      });

      const trend = useJournalStore.getState().getMoodTrend(7);

      expect(trend).toHaveLength(0);
    });

    it('should return entries in chronological order', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-20'));

      const day1 = format(subDays(new Date(), 2), 'yyyy-MM-dd');
      const day2 = format(subDays(new Date(), 1), 'yyyy-MM-dd');
      const day3 = format(new Date(), 'yyyy-MM-dd');

      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: day1, transcript: 'A', enrichedText: 'A', tags: [], moodScore: 0.1 },
          { id: 'j-2', date: day2, transcript: 'B', enrichedText: 'B', tags: [], moodScore: 0.5 },
          { id: 'j-3', date: day3, transcript: 'C', enrichedText: 'C', tags: [], moodScore: 0.9 },
        ],
      });

      const trend = useJournalStore.getState().getMoodTrend(7);

      expect(trend[0]?.date).toBe(day1);
      expect(trend[2]?.date).toBe(day3);
    });
  });

  describe('getTags', () => {
    it('should return all unique tags', () => {
      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: '2024-01-15', transcript: 'A', enrichedText: 'A', tags: ['work', 'meeting'] },
          { id: 'j-2', date: '2024-01-16', transcript: 'B', enrichedText: 'B', tags: ['work', 'personal'] },
        ],
      });

      const tags = useJournalStore.getState().getTags();

      expect(tags).toEqual(['meeting', 'personal', 'work']);
    });

    it('should return sorted tags', () => {
      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: '2024-01-15', transcript: 'A', enrichedText: 'A', tags: ['zebra', 'apple'] },
        ],
      });

      const tags = useJournalStore.getState().getTags();

      expect(tags).toEqual(['apple', 'zebra']);
    });

    it('should return empty array when no tags', () => {
      useJournalStore.setState({
        entries: [
          { id: 'j-1', date: '2024-01-15', transcript: 'A', enrichedText: 'A', tags: [] },
        ],
      });

      const tags = useJournalStore.getState().getTags();

      expect(tags).toEqual([]);
    });
  });
});
