'use client';

import { useState, useCallback, useRef } from 'react';
import {
  Mic,
  Square,
  Pause,
  Play,
  Bookmark,
  Layers,
  Clock,
  Loader2,
  Check,
  X,
  History,
  Save,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useContinuousRecorder } from '@/hooks/useContinuousRecorder';
import { useSettings } from '@/hooks/useSettings';
import { useContinuousRecordingStore } from '@/stores/continuousRecordingStore';
import { transcribeAudio, enrichText } from '@/lib/gemini';
import { copyToClipboard, autoPaste } from '@/lib/tauri';
import { BUILT_IN_TEMPLATES } from '@/lib/templates';
import type { RecordingSegment, EnrichmentMode, Template } from '@/types';

interface ContinuousRecordingUIProps {
  isOpen: boolean;
  onClose: () => void;
  mode: EnrichmentMode;
}

export function ContinuousRecordingUI({
  isOpen,
  onClose,
  mode,
}: ContinuousRecordingUIProps) {
  const { settings, apiKey } = useSettings();
  const {
    currentSession,
    createSession,
    addSegmentToSession,
    completeSession,
    setIsHistoryOpen,
    setCurrentSession,
  } = useContinuousRecordingStore();

  const [isProcessing, setIsProcessing] = useState(false);
  const [processedSegments, setProcessedSegments] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<Record<string, string>>({});
  const [transcripts, setTranscripts] = useState<Record<string, string>>({});

  // Name input state
  const [showNameInput, setShowNameInput] = useState(false);
  const [sessionName, setSessionName] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  const {
    isRecording,
    isPaused,
    duration,
    segments,
    currentSegmentDuration,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    addBookmark,
    getFullAudioBlob,
  } = useContinuousRecorder({
    segmentDuration: settings.continuousSegmentDuration || 60,
    onSegmentComplete: () => {
      toast.success(`Segment ${segments.length + 1} aufgenommen`);
    },
  });

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Show name input dialog
  const handleStartClick = useCallback(() => {
    if (!apiKey) {
      toast.error('API Key nicht konfiguriert');
      return;
    }
    setSessionName('');
    setShowNameInput(true);
    setTimeout(() => nameInputRef.current?.focus(), 100);
  }, [apiKey]);

  // Actually start recording with the name
  const handleConfirmStart = useCallback(async () => {
    const name = sessionName.trim() || `Aufnahme ${new Date().toLocaleDateString('de-DE')}`;

    // Create session in store
    createSession(name, mode);

    setShowNameInput(false);
    setResults({});
    setTranscripts({});
    setProcessedSegments(new Set());

    try {
      await startRecording();
      toast.success(`"${name}" gestartet`);
    } catch {
      toast.error('Aufnahme konnte nicht gestartet werden');
      setCurrentSession(null);
    }
  }, [sessionName, mode, createSession, startRecording, setCurrentSession]);

  const handleCancelNameInput = useCallback(() => {
    setShowNameInput(false);
    setSessionName('');
  }, []);

  const handleStop = useCallback(async () => {
    const allSegments = await stopRecording();
    toast.success(`Aufnahme gestoppt. ${allSegments.length} Segmente aufgenommen.`);
  }, [stopRecording]);

  const handleAddBookmark = useCallback(() => {
    addBookmark();
    toast.success('Bookmark hinzugefügt');
  }, [addBookmark]);

  // Get the selected template if mode is 'template'
  const getSelectedTemplate = useCallback((): Template | undefined => {
    if (mode === 'template' && settings.selectedTemplateId) {
      const allTemplates = [...BUILT_IN_TEMPLATES, ...settings.templates];
      return allTemplates.find(t => t.id === settings.selectedTemplateId);
    }
    return undefined;
  }, [mode, settings.selectedTemplateId, settings.templates]);

  const processSegment = useCallback(
    async (segment: RecordingSegment, segmentIndex: number) => {
      if (!segment.audioBlob || processedSegments.has(segment.id)) return;

      setIsProcessing(true);
      setProcessedSegments((prev) => new Set([...prev, segment.id]));

      try {
        const { text } = await transcribeAudio(segment.audioBlob, apiKey);
        if (!text.trim()) {
          toast.info('Keine Sprache erkannt in diesem Segment');
          setProcessedSegments((prev) => {
            const newSet = new Set(prev);
            newSet.delete(segment.id);
            return newSet;
          });
          return;
        }

        setTranscripts((prev) => ({ ...prev, [segment.id]: text }));

        const template = getSelectedTemplate();
        const enrichedText = await enrichText(
          text,
          mode,
          apiKey,
          template,
          mode === 'translate' ? settings.translateTargetLanguage : undefined
        );
        setResults((prev) => ({ ...prev, [segment.id]: enrichedText }));

        // Save to session if we have one
        if (currentSession) {
          addSegmentToSession(currentSession.id, {
            segmentIndex,
            startTime: segment.startTime,
            endTime: segment.endTime,
            transcript: text,
            enrichedText,
          });
        }

        toast.success('Segment verarbeitet');
      } catch {
        toast.error('Segment konnte nicht verarbeitet werden');
        setProcessedSegments((prev) => {
          const newSet = new Set(prev);
          newSet.delete(segment.id);
          return newSet;
        });
      } finally {
        setIsProcessing(false);
      }
    },
    [apiKey, mode, processedSegments, getSelectedTemplate, currentSession, addSegmentToSession]
  );

  const processAllSegments = useCallback(async () => {
    setIsProcessing(true);

    try {
      const fullBlob = await getFullAudioBlob();
      if (!fullBlob) {
        toast.error('Keine Audiodaten vorhanden');
        return;
      }

      const { text } = await transcribeAudio(fullBlob, apiKey);
      if (!text.trim()) {
        toast.info('Keine Sprache erkannt');
        return;
      }

      const template = getSelectedTemplate();
      const enrichedText = await enrichText(
        text,
        mode,
        apiKey,
        template,
        mode === 'translate' ? settings.translateTargetLanguage : undefined
      );

      // Save to session and mark as complete
      if (currentSession) {
        // Add a combined segment representing all audio
        addSegmentToSession(currentSession.id, {
          segmentIndex: 0,
          startTime: 0,
          endTime: duration * 1000,
          transcript: text,
          enrichedText,
        });

        completeSession(currentSession.id, enrichedText, duration);
        toast.success(`"${currentSession.name}" gespeichert`);
      }

      if (settings.autoPasteEnabled) {
        await autoPaste(enrichedText);
        toast.success('In aktives Fenster eingefügt');
      } else {
        await copyToClipboard(enrichedText);
        toast.success('In Zwischenablage kopiert');
      }
    } catch {
      toast.error('Verarbeitung fehlgeschlagen');
    } finally {
      setIsProcessing(false);
    }
  }, [
    getFullAudioBlob,
    apiKey,
    mode,
    settings.autoPasteEnabled,
    getSelectedTemplate,
    currentSession,
    addSegmentToSession,
    completeSession,
    duration,
  ]);

  const handleOpenHistory = useCallback(() => {
    setIsHistoryOpen(true);
  }, [setIsHistoryOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="continuous-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />

      <motion.div
        key="continuous-dialog"
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        className="fixed inset-x-4 bottom-4 top-auto max-h-[80vh] bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
          <div className="flex items-center gap-2">
            <Mic size={18} className="text-accent-400" />
            <h2 className="text-lg font-semibold text-dark-100">
              {currentSession && isRecording
                ? currentSession.name
                : 'Continuous Recording'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenHistory}
              className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              title="Gespeicherte Aufnahmen"
            >
              <History size={18} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Name Input Dialog */}
        <AnimatePresence>
          {showNameInput && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-b border-dark-700 overflow-hidden"
            >
              <div className="p-4">
                <label className="block text-sm font-medium text-dark-300 mb-2">
                  Name der Aufnahme
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmStart();
                    if (e.key === 'Escape') handleCancelNameInput();
                  }}
                  placeholder="z.B. Meeting mit Team, Vorlesung Mathe..."
                  className="w-full px-3 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 transition-colors"
                />
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleConfirmStart}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-accent-500 hover:bg-accent-600 text-white rounded-lg font-medium transition-colors"
                  >
                    <Mic size={16} />
                    Aufnahme starten
                  </button>
                  <button
                    onClick={handleCancelNameInput}
                    className="px-4 py-2 bg-dark-700 hover:bg-dark-600 text-dark-300 rounded-lg transition-colors"
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recording Controls */}
        <div className="p-4 border-b border-dark-700">
          <div className="flex items-center justify-center gap-4 mb-4">
            {/* Main recording button */}
            {!isRecording && !showNameInput ? (
              <button
                onClick={handleStartClick}
                className="w-16 h-16 rounded-full bg-accent-500 hover:bg-accent-600 text-white flex items-center justify-center transition-colors"
              >
                <Mic size={28} />
              </button>
            ) : isRecording ? (
              <>
                {/* Pause/Resume */}
                <button
                  onClick={isPaused ? resumeRecording : pauseRecording}
                  className="w-12 h-12 rounded-full bg-dark-700 hover:bg-dark-600 text-dark-200 flex items-center justify-center transition-colors"
                >
                  {isPaused ? <Play size={20} /> : <Pause size={20} />}
                </button>

                {/* Stop */}
                <button
                  onClick={handleStop}
                  className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                >
                  <Square size={24} fill="white" />
                </button>

                {/* Bookmark */}
                <button
                  onClick={handleAddBookmark}
                  className="w-12 h-12 rounded-full bg-dark-700 hover:bg-dark-600 text-dark-200 flex items-center justify-center transition-colors"
                >
                  <Bookmark size={20} />
                </button>
              </>
            ) : null}
          </div>

          {/* Duration display */}
          <div className="text-center">
            <div className="text-3xl font-mono text-dark-100">
              {formatTime(duration)}
            </div>
            {isRecording && (
              <div className="flex items-center justify-center gap-2 mt-1 text-sm text-dark-400">
                <Layers size={14} />
                <span>{segments.length} Segmente</span>
                <span className="text-dark-600">|</span>
                <Clock size={14} />
                <span>Aktuell: {formatTime(currentSegmentDuration)}</span>
              </div>
            )}
          </div>

          {/* Recording indicator */}
          {isRecording && !isPaused && (
            <div className="flex items-center justify-center gap-2 mt-3">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-sm text-red-400">Aufnahme läuft</span>
            </div>
          )}
          {isPaused && (
            <div className="flex items-center justify-center gap-2 mt-3">
              <div className="w-2 h-2 rounded-full bg-yellow-500" />
              <span className="text-sm text-yellow-400">Pausiert</span>
            </div>
          )}
        </div>

        {/* Segments list */}
        <div className="flex-1 overflow-y-auto p-4">
          {segments.length === 0 ? (
            <div className="text-center text-dark-500 py-8">
              <Layers size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">Noch keine Segmente</p>
              <p className="text-xs mt-1 opacity-75">
                Segmente werden automatisch alle{' '}
                {settings.continuousSegmentDuration || 60} Sekunden erstellt
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {segments.map((segment, index) => (
                <div
                  key={segment.id}
                  className="flex items-center justify-between p-3 bg-dark-900 rounded-lg border border-dark-700"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="text-sm font-mono text-dark-500">
                      #{index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-dark-300">
                        {formatTime(Math.floor(segment.startTime / 1000))} -{' '}
                        {formatTime(Math.floor(segment.endTime / 1000))}
                      </span>
                      {results[segment.id] && (
                        <p className="text-xs text-dark-500 mt-0.5 line-clamp-2">
                          {results[segment.id]}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => processSegment(segment, index)}
                    disabled={processedSegments.has(segment.id) || isProcessing}
                    className={`ml-2 px-3 py-1.5 text-xs rounded transition-colors flex-shrink-0 ${
                      processedSegments.has(segment.id)
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-dark-700 text-dark-300 hover:bg-dark-600'
                    }`}
                  >
                    {processedSegments.has(segment.id) ? (
                      <Check size={14} />
                    ) : isProcessing ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      'Verarbeiten'
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {segments.length > 0 && !isRecording && (
          <div className="px-4 py-3 border-t border-dark-700">
            <button
              onClick={processAllSegments}
              disabled={isProcessing}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 rounded-lg text-white font-medium transition-colors"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Verarbeite...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Alles verarbeiten & speichern
                </>
              )}
            </button>
            {currentSession && (
              <p className="text-xs text-dark-500 text-center mt-2">
                Wird gespeichert als "{currentSession.name}"
              </p>
            )}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
