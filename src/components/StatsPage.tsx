'use client';

import { useEffect } from 'react';
import {
  X,
  BarChart2,
  TrendingUp,
  Flame,
  Clock,
  FileText,
  Award,
  Calendar,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStatsStore } from '@/stores/statsStore';
import { ENRICHMENT_MODES } from '@/types';
import { format, parseISO } from 'date-fns';

export function StatsPage() {
  const {
    stats,
    isOpen,
    setIsOpen,
    loadStats,
    getWeeklyStats,
    getMonthlyWordCount,
    getMostUsedMode,
  } = useStatsStore();

  useEffect(() => {
    if (isOpen) {
      loadStats();
    }
  }, [isOpen, loadStats]);

  const weeklyStats = getWeeklyStats();
  const monthlyWordCount = getMonthlyWordCount();
  const mostUsedMode = getMostUsedMode();
  const mostUsedModeConfig = mostUsedMode
    ? ENRICHMENT_MODES.find((m) => m.id === mostUsedMode)
    : null;

  // Calculate max for chart scaling
  const maxWords = Math.max(...weeklyStats.map((d) => d.wordCount), 1);

  // Mode usage for pie chart
  const modeUsageData = ENRICHMENT_MODES.filter(
    (mode) => stats.modeUsage[mode.id] > 0
  ).map((mode) => ({
    id: mode.id,
    label: mode.label,
    value: stats.modeUsage[mode.id] || 0,
    color: getModeColor(mode.id),
  }));

  const totalModeUsage = Object.values(stats.modeUsage).reduce((a, b) => a + b, 0);

  function getModeColor(mode: string): string {
    const colors: Record<string, string> = {
      note: '#3B82F6',
      email: '#8B5CF6',
      tasks: '#10B981',
      summary: '#F59E0B',
      polish: '#EC4899',
      translate: '#06B6D4',
      code: '#6366F1',
      template: '#F97316',
    };
    return colors[mode] || '#6B7280';
  }

  function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <BarChart2 size={18} className="text-accent-400" />
                <h2 className="text-lg font-semibold text-dark-100">
                  Usage Statistics
                </h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-dark-900 rounded-lg p-3 border border-dark-700">
                  <div className="flex items-center gap-2 text-dark-400 mb-1">
                    <FileText size={14} />
                    <span className="text-xs">Total Words</span>
                  </div>
                  <p className="text-2xl font-bold text-dark-100">
                    {stats.totalWords.toLocaleString()}
                  </p>
                </div>

                <div className="bg-dark-900 rounded-lg p-3 border border-dark-700">
                  <div className="flex items-center gap-2 text-dark-400 mb-1">
                    <TrendingUp size={14} />
                    <span className="text-xs">Recordings</span>
                  </div>
                  <p className="text-2xl font-bold text-dark-100">
                    {stats.totalRecordings}
                  </p>
                </div>

                <div className="bg-dark-900 rounded-lg p-3 border border-dark-700">
                  <div className="flex items-center gap-2 text-dark-400 mb-1">
                    <Flame size={14} className="text-orange-400" />
                    <span className="text-xs">Current Streak</span>
                  </div>
                  <p className="text-2xl font-bold text-dark-100">
                    {stats.streakDays}{' '}
                    <span className="text-sm font-normal text-dark-400">days</span>
                  </p>
                </div>

                <div className="bg-dark-900 rounded-lg p-3 border border-dark-700">
                  <div className="flex items-center gap-2 text-dark-400 mb-1">
                    <Clock size={14} />
                    <span className="text-xs">Total Time</span>
                  </div>
                  <p className="text-2xl font-bold text-dark-100">
                    {formatDuration(stats.totalDuration)}
                  </p>
                </div>
              </div>

              {/* Monthly Summary */}
              <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-accent-400" />
                    <h3 className="text-sm font-medium text-dark-200">
                      Last 30 Days
                    </h3>
                  </div>
                  <span className="text-lg font-bold text-accent-400">
                    {monthlyWordCount.toLocaleString()} words
                  </span>
                </div>
              </div>

              {/* Weekly Chart */}
              <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
                <h3 className="text-sm font-medium text-dark-200 mb-4">
                  Words Per Day (Last 7 Days)
                </h3>
                <div className="flex items-end justify-between h-32 gap-2">
                  {weeklyStats.map((day, index) => {
                    const height = (day.wordCount / maxWords) * 100;
                    const date = parseISO(day.date);
                    const isToday = index === 6;

                    return (
                      <div
                        key={day.date}
                        className="flex-1 flex flex-col items-center gap-1"
                      >
                        <span className="text-xs text-dark-500">
                          {day.wordCount > 0 ? day.wordCount : ''}
                        </span>
                        <div
                          className={`w-full rounded-t transition-all ${
                            isToday ? 'bg-accent-500' : 'bg-dark-600'
                          }`}
                          style={{
                            height: `${Math.max(height, 4)}%`,
                            minHeight: day.wordCount > 0 ? '8px' : '4px',
                          }}
                        />
                        <span className="text-xs text-dark-500">
                          {format(date, 'EEE')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mode Usage */}
              <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
                <h3 className="text-sm font-medium text-dark-200 mb-4">
                  Mode Distribution
                </h3>
                {totalModeUsage > 0 ? (
                  <div className="space-y-3">
                    {modeUsageData.map((mode) => {
                      const percentage = (mode.value / totalModeUsage) * 100;
                      return (
                        <div key={mode.id}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm text-dark-300">{mode.label}</span>
                            <span className="text-xs text-dark-500">
                              {mode.value} ({percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: mode.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-dark-500 text-center py-4">
                    No usage data yet
                  </p>
                )}
              </div>

              {/* Most Used Mode */}
              {mostUsedModeConfig && (
                <div className="bg-gradient-to-r from-accent-500/10 to-transparent rounded-lg p-4 border border-accent-500/30">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-accent-500/20 rounded-lg">
                      <Award size={24} className="text-accent-400" />
                    </div>
                    <div>
                      <p className="text-xs text-dark-400">Most Used Mode</p>
                      <p className="text-lg font-semibold text-dark-100">
                        {mostUsedModeConfig.label}
                      </p>
                    </div>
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
