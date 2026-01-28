'use client';

import { useEffect, useState } from 'react';
import {
  X,
  BookOpen,
  Calendar,
  Tag,
  Trash2,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Smile,
  Meh,
  Frown,
  Power,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useJournalStore } from '@/stores/journalStore';
import { useSettings } from '@/hooks/useSettings';
import { getMoodLabel } from '@/lib/moodAnalysis';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import type { JournalEntry, MoodType } from '@/types';

export function JournalPage() {
  const {
    entries,
    isOpen,
    setIsOpen,
    loadEntries,
    removeEntry,
    selectedEntry,
    setSelectedEntry,
    getMoodTrend,
  } = useJournalStore();

  const { settings, updateSettings } = useSettings();
  const journalEnabled = settings.journalEnabled;

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [filterTag, setFilterTag] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadEntries();
    }
  }, [isOpen, loadEntries]);

  const moodTrend = getMoodTrend(30);

  // Get all unique tags
  const allTags = [...new Set(entries.flatMap((e) => e.tags))].sort();

  // Filter entries
  const filteredEntries = filterTag
    ? entries.filter((e) => e.tags.includes(filterTag))
    : entries;

  // Group entries by date
  const entriesByDate = filteredEntries.reduce(
    (acc, entry) => {
      const dateKey = entry.date;
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey]!.push(entry);
      return acc;
    },
    {} as Record<string, JournalEntry[]>
  );

  // Calendar days
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() - 1);
      return newDate;
    });
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + 1);
      return newDate;
    });
  };

  const getMoodIcon = (mood?: MoodType) => {
    switch (mood) {
      case 'positive':
        return <Smile size={16} className="text-green-400" />;
      case 'negative':
        return <Frown size={16} className="text-red-400" />;
      default:
        return <Meh size={16} className="text-gray-400" />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="journal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Dialog */}
          <motion.div
            key="journal-dialog"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <BookOpen size={18} className="text-accent-400" />
                <h2 className="text-lg font-semibold text-dark-100">
                  Voice Journal
                </h2>
              </div>
              <div className="flex items-center gap-3">
                {/* Journal Toggle */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-dark-400">
                    {journalEnabled ? 'Recording' : 'Paused'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={journalEnabled}
                    title={journalEnabled ? 'Disable auto-save to journal' : 'Enable auto-save to journal'}
                    className={`relative w-10 h-5 rounded-full transition-colors ${
                      journalEnabled ? 'bg-accent-500' : 'bg-dark-600'
                    }`}
                    onClick={() => updateSettings({ journalEnabled: !journalEnabled })}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                        journalEnabled ? 'left-5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 flex overflow-hidden">
              {/* Sidebar */}
              <div className="w-64 border-r border-dark-700 flex flex-col">
                {/* Calendar */}
                <div className="p-3 border-b border-dark-700">
                  <div className="flex items-center justify-between mb-3">
                    <button
                      onClick={handlePrevMonth}
                      className="p-1 rounded hover:bg-dark-700 text-dark-400"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className="text-sm font-medium text-dark-200">
                      {format(currentMonth, 'MMMM yyyy')}
                    </span>
                    <button
                      onClick={handleNextMonth}
                      className="p-1 rounded hover:bg-dark-700 text-dark-400"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                      <div
                        key={i}
                        className="text-center text-xs text-dark-500 py-1"
                      >
                        {day}
                      </div>
                    ))}
                    {calendarDays.map((day) => {
                      const dateStr = format(day, 'yyyy-MM-dd');
                      const dayEntries = entriesByDate[dateStr] || [];
                      const hasEntries = dayEntries.length > 0;
                      const avgMood =
                        dayEntries.length > 0
                          ? dayEntries.reduce(
                              (sum, e) => sum + (e.moodScore || 0),
                              0
                            ) / dayEntries.length
                          : null;

                      return (
                        <button
                          key={dateStr}
                          onClick={() => {
                            const firstEntry = dayEntries[0];
                            if (hasEntries && firstEntry) {
                              setSelectedEntry(firstEntry);
                            }
                          }}
                          className={`relative p-1 text-xs rounded transition-colors ${
                            hasEntries
                              ? 'hover:bg-dark-700 text-dark-200'
                              : 'text-dark-500'
                          } ${
                            isSameDay(day, new Date())
                              ? 'ring-1 ring-accent-500'
                              : ''
                          }`}
                        >
                          {format(day, 'd')}
                          {hasEntries && (
                            <div
                              className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                              style={{
                                backgroundColor:
                                  avgMood !== null
                                    ? avgMood > 0.2
                                      ? '#10B981'
                                      : avgMood < -0.2
                                        ? '#EF4444'
                                        : '#6B7280'
                                    : '#6B7280',
                              }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mood Trend */}
                {moodTrend.length > 0 && (
                  <div className="p-3 border-b border-dark-700">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp size={14} className="text-dark-400" />
                      <span className="text-xs font-medium text-dark-400">
                        Mood Trend (30 days)
                      </span>
                    </div>
                    <div className="flex items-end h-12 gap-0.5">
                      {moodTrend.map((point, i) => {
                        const normalizedScore = (point.score + 1) / 2; // 0-1
                        const height = Math.max(normalizedScore * 100, 10);
                        return (
                          <div
                            key={i}
                            className="flex-1 rounded-t"
                            style={{
                              height: `${height}%`,
                              backgroundColor:
                                point.score > 0.2
                                  ? '#10B981'
                                  : point.score < -0.2
                                    ? '#EF4444'
                                    : '#6B7280',
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tags */}
                {allTags.length > 0 && (
                  <div className="p-3 overflow-y-auto">
                    <div className="flex items-center gap-2 mb-2">
                      <Tag size={14} className="text-dark-400" />
                      <span className="text-xs font-medium text-dark-400">Tags</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        onClick={() => setFilterTag(null)}
                        className={`px-2 py-0.5 text-xs rounded ${
                          filterTag === null
                            ? 'bg-accent-500 text-white'
                            : 'bg-dark-700 text-dark-300 hover:bg-dark-600'
                        }`}
                      >
                        All
                      </button>
                      {allTags.map((tag) => (
                        <button
                          key={tag}
                          onClick={() =>
                            setFilterTag(filterTag === tag ? null : tag)
                          }
                          className={`px-2 py-0.5 text-xs rounded ${
                            filterTag === tag
                              ? 'bg-accent-500 text-white'
                              : 'bg-dark-700 text-dark-300 hover:bg-dark-600'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Entry List */}
              <div className="flex-1 overflow-y-auto p-4">
                {Object.keys(entriesByDate).length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-dark-500">
                    <BookOpen size={48} className="mb-3 opacity-50" />
                    <p className="text-sm">No journal entries yet</p>
                    <p className="text-xs mt-1 opacity-75">
                      Enable journaling in settings to start recording your thoughts
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(entriesByDate)
                      .sort((a, b) => b[0].localeCompare(a[0]))
                      .map(([date, dayEntries]) => (
                        <div key={date}>
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar size={14} className="text-dark-500" />
                            <span className="text-sm font-medium text-dark-300">
                              {format(parseISO(date), 'EEEE, MMMM d, yyyy')}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {dayEntries.map((entry) => (
                              <motion.div
                                key={entry.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                                  selectedEntry?.id === entry.id
                                    ? 'bg-accent-500/10 border-accent-500/50'
                                    : 'bg-dark-900 border-dark-700 hover:border-dark-600'
                                }`}
                                onClick={() => setSelectedEntry(entry)}
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    {getMoodIcon(entry.mood)}
                                    <span className="text-xs text-dark-500">
                                      {entry.mood
                                        ? getMoodLabel(entry.mood)
                                        : 'No mood'}
                                    </span>
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      removeEntry(entry.id);
                                    }}
                                    className="p-1 rounded hover:bg-dark-700 text-dark-500 hover:text-red-400"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                                <p className="text-sm text-dark-200 line-clamp-2">
                                  {entry.enrichedText || entry.transcript}
                                </p>
                                {entry.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-2">
                                    {entry.tags.map((tag) => (
                                      <span
                                        key={tag}
                                        className="px-1.5 py-0.5 text-xs bg-dark-700 text-dark-400 rounded"
                                      >
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Entry Detail */}
              {selectedEntry && (
                <div className="w-80 border-l border-dark-700 p-4 overflow-y-auto">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      {getMoodIcon(selectedEntry.mood)}
                      <span className="text-sm font-medium text-dark-200">
                        {selectedEntry.mood
                          ? getMoodLabel(selectedEntry.mood)
                          : 'No mood'}
                      </span>
                    </div>
                    <button
                      onClick={() => setSelectedEntry(null)}
                      className="p-1 rounded hover:bg-dark-700 text-dark-400"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-dark-500">Original</label>
                      <p className="text-sm text-dark-300 mt-1">
                        {selectedEntry.transcript}
                      </p>
                    </div>

                    {selectedEntry.enrichedText && (
                      <div>
                        <label className="text-xs text-dark-500">Enriched</label>
                        <p className="text-sm text-dark-200 mt-1 whitespace-pre-wrap">
                          {selectedEntry.enrichedText}
                        </p>
                      </div>
                    )}

                    {selectedEntry.tags.length > 0 && (
                      <div>
                        <label className="text-xs text-dark-500">Tags</label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedEntry.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 text-xs bg-dark-700 text-dark-300 rounded"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
