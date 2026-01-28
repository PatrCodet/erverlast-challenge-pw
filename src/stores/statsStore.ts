import { create } from 'zustand';
import type { UsageStats, DailyStats, EnrichmentMode } from '@/types';
import { format, differenceInDays, parseISO, isYesterday, isToday } from 'date-fns';

/** LocalStorage key for persisting usage statistics */
const STATS_STORAGE_KEY = 'vol-usage-stats';

/**
 * Creates default usage statistics object.
 * @returns Empty usage statistics with all counters at zero
 */
function getDefaultStats(): UsageStats {
  return {
    totalWords: 0,
    totalRecordings: 0,
    totalDuration: 0,
    modeUsage: {
      note: 0,
      email: 0,
      tasks: 0,
      summary: 0,
      polish: 0,
      translate: 0,
      code: 0,
      template: 0,
    },
    dailyStats: {},
    streakDays: 0,
    lastActiveDate: '',
  };
}

/**
 * Loads usage statistics from localStorage.
 * @returns Usage statistics merged with defaults, or defaults on failure
 */
function loadStats(): UsageStats {
  try {
    const stored = localStorage.getItem(STATS_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return { ...getDefaultStats(), ...parsed };
    }
  } catch (e) {
    console.error('Failed to load usage stats:', e);
  }
  return getDefaultStats();
}

/**
 * Persists usage statistics to localStorage.
 * @param stats - The usage statistics to save
 */
function saveStats(stats: UsageStats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch (e) {
    console.error('Failed to save usage stats:', e);
  }
}

/**
 * Counts words in a text string.
 * @param text - The text to count words in
 * @returns Number of words (whitespace-separated)
 */
function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
}

/**
 * Calculates the current usage streak in days.
 * Streak is maintained if there's activity today or yesterday.
 * @param dailyStats - Record of daily statistics keyed by date
 * @param _today - Current date string (unused but kept for API consistency)
 * @returns Number of consecutive days with activity
 */
function calculateStreak(dailyStats: Record<string, DailyStats>, _today: string): number {
  const dates = Object.keys(dailyStats).sort().reverse();
  if (dates.length === 0) return 0;

  // Check if there's activity today or yesterday
  const latestDate = dates[0];
  if (!latestDate) return 0;
  const latestDateObj = parseISO(latestDate);

  if (!isToday(latestDateObj) && !isYesterday(latestDateObj)) {
    return 0; // Streak broken
  }

  let streak = 0;
  let expectedDate = isToday(latestDateObj) ? new Date() : new Date();

  for (const dateStr of dates) {
    const date = parseISO(dateStr);
    const diff = differenceInDays(expectedDate, date);

    if (diff === 0 || diff === 1) {
      streak++;
      expectedDate = date;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Statistics state interface for tracking usage metrics.
 * Provides word counts, recording stats, mode usage, and streak tracking.
 */
interface StatsState {
  stats: UsageStats;
  isOpen: boolean;

  // Actions
  recordUsage: (text: string, mode: EnrichmentMode, duration: number) => void;
  loadStats: () => void;
  resetStats: () => void;
  setIsOpen: (isOpen: boolean) => void;

  // Computed
  getWeeklyStats: () => DailyStats[];
  getMonthlyWordCount: () => number;
  getMostUsedMode: () => EnrichmentMode | null;
}

export const useStatsStore = create<StatsState>((set, get) => ({
  stats: getDefaultStats(),
  isOpen: false,

  /**
   * Records usage statistics for a completed recording.
   * Updates totals, daily stats, and streak atomically.
   * @param text - The transcribed text
   * @param mode - The enrichment mode used
   * @param duration - Recording duration in seconds
   */
  recordUsage: (text: string, mode: EnrichmentMode, duration: number) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const wordCount = countWords(text);

    set((state) => {
      const newStats = { ...state.stats };

      // Update totals
      newStats.totalWords += wordCount;
      newStats.totalRecordings += 1;
      newStats.totalDuration += duration;

      // Update mode usage
      newStats.modeUsage[mode] = (newStats.modeUsage[mode] || 0) + 1;

      // Update daily stats
      if (!newStats.dailyStats[today]) {
        newStats.dailyStats[today] = {
          date: today,
          wordCount: 0,
          recordingCount: 0,
          totalDuration: 0,
          modeUsage: {},
        };
      }

      const todayStats = newStats.dailyStats[today];
      todayStats.wordCount += wordCount;
      todayStats.recordingCount += 1;
      todayStats.totalDuration += duration;
      todayStats.modeUsage[mode] = (todayStats.modeUsage[mode] || 0) + 1;

      // Update streak
      newStats.lastActiveDate = today;
      newStats.streakDays = calculateStreak(newStats.dailyStats, today);

      saveStats(newStats);
      return { stats: newStats };
    });
  },

  /** Loads usage statistics from localStorage and recalculates streak. */
  loadStats: () => {
    const stats = loadStats();
    const today = format(new Date(), 'yyyy-MM-dd');
    stats.streakDays = calculateStreak(stats.dailyStats, today);
    set({ stats });
  },

  /** Resets all usage statistics to default values. */
  resetStats: () => {
    const defaultStats = getDefaultStats();
    saveStats(defaultStats);
    set({ stats: defaultStats });
  },

  /** Toggles statistics panel visibility. @param isOpen - Whether panel is open */
  setIsOpen: (isOpen: boolean) => set({ isOpen }),

  /**
   * Retrieves daily statistics for the last 7 days.
   * @returns Array of daily stats, including empty days
   */
  getWeeklyStats: () => {
    const stats = get().stats;
    const result: DailyStats[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = format(date, 'yyyy-MM-dd');

      if (stats.dailyStats[dateStr]) {
        result.push(stats.dailyStats[dateStr]);
      } else {
        result.push({
          date: dateStr,
          wordCount: 0,
          recordingCount: 0,
          totalDuration: 0,
          modeUsage: {},
        });
      }
    }

    return result;
  },

  /**
   * Calculates total word count for the last 30 days.
   * @returns Total number of words
   */
  getMonthlyWordCount: () => {
    const stats = get().stats;
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);

    let total = 0;
    for (const [dateStr, dayStats] of Object.entries(stats.dailyStats)) {
      const date = parseISO(dateStr);
      if (date >= thirtyDaysAgo && date <= now) {
        total += dayStats.wordCount;
      }
    }

    return total;
  },

  /**
   * Determines the most frequently used enrichment mode.
   * @returns The mode with highest usage count, or null if none
   */
  getMostUsedMode: () => {
    const stats = get().stats;
    let maxMode: EnrichmentMode | null = null;
    let maxCount = 0;

    for (const [mode, count] of Object.entries(stats.modeUsage)) {
      if (typeof count === 'number' && count > maxCount) {
        maxCount = count;
        maxMode = mode as EnrichmentMode;
      }
    }

    return maxMode;
  },
}));
