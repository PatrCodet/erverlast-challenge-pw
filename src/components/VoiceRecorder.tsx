'use client';

import { Mic, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/stores/appStore';
import { StatusIndicator, type StatusType } from './StatusIndicator';

interface VoiceRecorderProps {
  audioLevel: number;
  onToggle: () => void;
  onCancel: () => void;
}

export function VoiceRecorder({ audioLevel, onToggle, onCancel }: VoiceRecorderProps) {
  const { isRecording, isProcessing, recordingDuration } = useAppStore();

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleClick = () => {
    if (isProcessing) return;
    onToggle();
  };

  const getStatus = (): StatusType => {
    if (isProcessing) return 'processing';
    if (isRecording) return 'recording';
    return 'ready';
  };

  const getStatusMessage = (): string | undefined => {
    if (isProcessing) return 'Transcribing...';
    if (isRecording) return `Recording ${formatDuration(recordingDuration)}`;
    return undefined;
  };

  // Calculate ring scale based on audio level
  const ringScale = 1 + audioLevel * 0.15;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Record Button */}
      <div className="relative" data-tour="record-button">
        {/* Animated rings */}
        <AnimatePresence>
          {isRecording && (
            <>
              <motion.div
                initial={{ scale: 1, opacity: 0 }}
                animate={{ scale: ringScale * 1.3, opacity: 0.3 }}
                exit={{ scale: 1, opacity: 0 }}
                transition={{ duration: 0.1 }}
                className="absolute inset-0 rounded-full bg-red-500"
                style={{ margin: '-16px' }}
              />
              <motion.div
                initial={{ scale: 1, opacity: 0 }}
                animate={{ scale: ringScale * 1.15, opacity: 0.5 }}
                exit={{ scale: 1, opacity: 0 }}
                transition={{ duration: 0.1 }}
                className="absolute inset-0 rounded-full bg-red-500"
                style={{ margin: '-8px' }}
              />
            </>
          )}
        </AnimatePresence>

        {/* Main button */}
        <motion.button
          onClick={handleClick}
          disabled={isProcessing}
          whileTap={{ scale: 0.95 }}
          aria-label={isProcessing ? "Processing audio" : isRecording ? "Stop recording" : "Start recording"}
          aria-busy={isProcessing}
          aria-pressed={isRecording}
          className={`
            relative w-20 h-20 rounded-full flex items-center justify-center
            transition-all duration-200 shadow-lg
            ${
              isRecording
                ? 'bg-red-500 hover:bg-red-600 shadow-red-500/30'
                : isProcessing
                ? 'bg-accent-500 cursor-not-allowed shadow-accent-500/30'
                : 'bg-accent-500 hover:bg-accent-600 shadow-accent-500/30'
            }
          `}
        >
          <AnimatePresence mode="wait">
            {isRecording ? (
              <motion.div
                key="stop"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
              >
                <Square size={28} className="text-white fill-white" />
              </motion.div>
            ) : isProcessing ? (
              <motion.div
                key="processing"
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: 360 }}
                transition={{ rotate: { duration: 1, repeat: Infinity, ease: 'linear' } }}
              >
                <div className="w-7 h-7 border-3 border-white/30 border-t-white rounded-full" />
              </motion.div>
            ) : (
              <motion.div
                key="mic"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
              >
                <Mic size={32} className="text-white" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      {/* Status indicator */}
      <StatusIndicator status={getStatus()} message={getStatusMessage()} />

      {/* Cancel button during recording */}
      <AnimatePresence>
        {isRecording && (
          <motion.button
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onClick={onCancel}
            aria-label="Cancel recording"
            className="text-xs text-dark-400 hover:text-dark-200 transition-colors"
          >
            Cancel
          </motion.button>
        )}
      </AnimatePresence>

      {/* Keyboard hint */}
      {!isRecording && !isProcessing && (
        <p className="text-xs text-dark-500">
          Press <kbd className="px-1.5 py-0.5 rounded bg-dark-800 text-dark-400">Ctrl+Shift+Space</kbd> to record
        </p>
      )}
    </div>
  );
}
