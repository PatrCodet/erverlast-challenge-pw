'use client';

import { useEffect } from 'react';
import {
  X,
  Radio,
  Calendar,
  Clock,
  Layers,
  Trash2,
  Copy,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useContinuousRecordingStore } from '@/stores/continuousRecordingStore';
import { copyToClipboard } from '@/lib/tauri';
import { ENRICHMENT_MODES } from '@/types';
import { formatDistanceToNow, format } from 'date-fns';
import { de } from 'date-fns/locale';

export function ContinuousRecordingHistory() {
  const {
    sessions,
    isHistoryOpen,
    selectedSession,
    loadSessions,
    setIsHistoryOpen,
    setSelectedSession,
    deleteSession,
  } = useContinuousRecordingStore();

  useEffect(() => {
    if (isHistoryOpen) {
      loadSessions();
    }
  }, [isHistoryOpen, loadSessions]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins >= 60) {
      const hours = Math.floor(mins / 60);
      const remainingMins = mins % 60;
      return `${hours}h ${remainingMins}m`;
    }
    return `${mins}m ${secs}s`;
  };

  const getModeLabel = (modeId: string) => {
    const mode = ENRICHMENT_MODES.find((m) => m.id === modeId);
    return mode?.label || modeId;
  };

  const handleCopyFullText = async (text: string) => {
    try {
      await copyToClipboard(text);
      toast.success('Text in Zwischenablage kopiert');
    } catch {
      // Fallback for browser
      await navigator.clipboard.writeText(text);
      toast.success('Text in Zwischenablage kopiert');
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`"${name}" wirklich löschen?`)) {
      deleteSession(id);
      toast.success('Session gelöscht');
    }
  };

  const completedSessions = sessions.filter((s) => s.isComplete);

  return (
    <AnimatePresence>
      {isHistoryOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="continuous-history-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setIsHistoryOpen(false);
              setSelectedSession(null);
            }}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Panel */}
          <motion.div
            key="continuous-history-panel"
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="fixed right-0 top-0 bottom-0 w-96 bg-dark-800 border-l border-dark-600 shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <Radio size={18} className="text-accent-400" />
                <h2 className="text-lg font-semibold text-dark-100">
                  Gespeicherte Aufnahmen
                </h2>
              </div>
              <button
                onClick={() => {
                  setIsHistoryOpen(false);
                  setSelectedSession(null);
                }}
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden flex">
              {/* Session List */}
              <div
                className={`${
                  selectedSession ? 'w-1/2 border-r border-dark-700' : 'w-full'
                } overflow-y-auto`}
              >
                {completedSessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-dark-500 p-4">
                    <Radio size={48} className="mb-3 opacity-50" />
                    <p className="text-sm text-center">Keine gespeicherten Aufnahmen</p>
                    <p className="text-xs text-center mt-1 opacity-75">
                      Starte eine Continuous Recording Session und verarbeite alle Segmente
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-dark-700">
                    {completedSessions.map((session) => (
                      <div
                        key={session.id}
                        className={`p-3 hover:bg-dark-700/50 transition-colors cursor-pointer ${
                          selectedSession?.id === session.id ? 'bg-dark-700/50' : ''
                        }`}
                        onClick={() => setSelectedSession(session)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-dark-100 truncate">
                              {session.name}
                            </h3>
                            <div className="flex items-center gap-2 mt-1 text-xs text-dark-500">
                              <Calendar size={10} />
                              <span>
                                {format(session.createdAt, 'dd.MM.yyyy HH:mm', { locale: de })}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="flex items-center gap-1 text-xs text-dark-500">
                                <Clock size={10} />
                                {formatDuration(session.totalDuration)}
                              </span>
                              <span className="flex items-center gap-1 text-xs text-dark-500">
                                <Layers size={10} />
                                {session.segments.length} Segmente
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 ml-2">
                            <span className="text-xs px-1.5 py-0.5 rounded bg-dark-700 text-dark-300">
                              {getModeLabel(session.mode)}
                            </span>
                            <ChevronRight size={14} className="text-dark-500" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Session Detail */}
              {selectedSession && (
                <div className="w-1/2 flex flex-col overflow-hidden">
                  {/* Detail Header */}
                  <div className="px-3 py-2 border-b border-dark-700 bg-dark-900/50">
                    <h3 className="text-sm font-medium text-dark-100 truncate">
                      {selectedSession.name}
                    </h3>
                    <p className="text-xs text-dark-500 mt-0.5">
                      {formatDistanceToNow(selectedSession.createdAt, {
                        addSuffix: true,
                        locale: de,
                      })}
                    </p>
                  </div>

                  {/* Full Text */}
                  <div className="flex-1 overflow-y-auto p-3">
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-dark-400 flex items-center gap-1">
                          <FileText size={12} />
                          Vollständiger Text
                        </span>
                        <button
                          onClick={() => handleCopyFullText(selectedSession.fullText)}
                          className="p-1 rounded hover:bg-dark-600 text-dark-400 hover:text-dark-200 transition-colors"
                          title="Kopieren"
                        >
                          <Copy size={12} />
                        </button>
                      </div>
                      <div className="p-2 bg-dark-900 rounded border border-dark-700 max-h-48 overflow-y-auto">
                        <p className="text-xs text-dark-200 whitespace-pre-wrap">
                          {selectedSession.fullText || 'Kein Text verfügbar'}
                        </p>
                      </div>
                    </div>

                    {/* Segments */}
                    <div>
                      <span className="text-xs font-medium text-dark-400 flex items-center gap-1 mb-2">
                        <Layers size={12} />
                        Segmente ({selectedSession.segments.length})
                      </span>
                      <div className="space-y-2">
                        {selectedSession.segments.map((segment, index) => (
                          <div
                            key={segment.id}
                            className="p-2 bg-dark-900 rounded border border-dark-700"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-mono text-dark-500">
                                #{index + 1}
                              </span>
                              <span className="text-xs text-dark-500">
                                {Math.floor(segment.startTime / 1000)}s -{' '}
                                {Math.floor(segment.endTime / 1000)}s
                              </span>
                            </div>
                            <p className="text-xs text-dark-300 line-clamp-3">
                              {segment.enrichedText}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Detail Actions */}
                  <div className="px-3 py-2 border-t border-dark-700 flex gap-2">
                    <button
                      onClick={() => handleCopyFullText(selectedSession.fullText)}
                      className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs bg-accent-500 hover:bg-accent-600 text-white rounded transition-colors"
                    >
                      <Copy size={12} />
                      Kopieren
                    </button>
                    <button
                      onClick={() => handleDelete(selectedSession.id, selectedSession.name)}
                      className="px-2 py-1.5 text-xs bg-dark-700 hover:bg-red-500/20 text-dark-300 hover:text-red-400 rounded transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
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
