'use client';

import { useState, useCallback } from 'react';
import { Mic, Square, Loader2, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useSettings } from '@/hooks/useSettings';
import { transcribeAudio, enrichText } from '@/lib/gemini';
import { copyToClipboard, autoPaste } from '@/lib/tauri';
import { BUILT_IN_TEMPLATES } from '@/lib/templates';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { toast } from 'sonner';
import type { Template } from '@/types';

type WidgetState = 'idle' | 'recording' | 'processing' | 'success' | 'error';

export default function WidgetPage() {
  const [state, setState] = useState<WidgetState>('idle');
  const [isDragging, setIsDragging] = useState(false);
  const { settings, apiKey } = useSettings();

  const { duration, startRecording, stopRecording } =
    useAudioRecorder({
      maxDuration: 300,
      onMaxDurationReached: () => {
        handleStopRecording();
      },
    });

  const handleStartRecording = useCallback(async () => {
    if (!apiKey) {
      toast.error('API key not configured');
      return;
    }

    try {
      await startRecording();
      setState('recording');
    } catch (error) {
      console.error('Failed to start recording:', error);
      toast.error('Failed to start recording');
    }
  }, [apiKey, startRecording]);

  const handleStopRecording = useCallback(async () => {
    setState('processing');

    try {
      const audioBlob = await stopRecording();
      if (!audioBlob) {
        setState('idle');
        return;
      }

      // Transcribe
      const { text } = await transcribeAudio(audioBlob, apiKey);
      if (!text.trim()) {
        toast.info('No speech detected');
        setState('idle');
        return;
      }

      // Get the selected template if mode is 'template'
      let selectedTemplate: Template | undefined;
      if (settings.selectedMode === 'template' && settings.selectedTemplateId) {
        const allTemplates = [...BUILT_IN_TEMPLATES, ...settings.templates];
        selectedTemplate = allTemplates.find(t => t.id === settings.selectedTemplateId);
      }

      // Enrich
      const enrichedText = await enrichText(
        text,
        settings.selectedMode,
        apiKey,
        selectedTemplate,
        settings.selectedMode === 'translate' ? settings.translateTargetLanguage : undefined
      );

      // Handle result
      if (settings.autoPasteEnabled) {
        await autoPaste(enrichedText);
      } else {
        await copyToClipboard(enrichedText);
      }

      setState('success');
      setTimeout(() => setState('idle'), 1500);
    } catch (error) {
      console.error('Processing failed:', error);
      setState('error');
      setTimeout(() => setState('idle'), 2000);
    }
  }, [stopRecording, apiKey, settings]);

  const handleClick = useCallback(() => {
    if (state === 'idle') {
      handleStartRecording();
    } else if (state === 'recording') {
      handleStopRecording();
    }
  }, [state, handleStartRecording, handleStopRecording]);

  const handleDoubleClick = useCallback(async () => {
    // Double-click to close widget
    try {
      await invoke('close_widget');
    } catch (error) {
      console.error('Failed to close widget:', error);
    }
  }, []);

  const handleMouseDown = useCallback(async () => {
    setIsDragging(true);
    try {
      const window = getCurrentWindow();
      await window.startDragging();
    } catch (error) {
      console.error('Failed to start dragging:', error);
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Format duration
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get button color based on state
  const getButtonColor = () => {
    switch (state) {
      case 'recording':
        return 'bg-red-500 hover:bg-red-600';
      case 'processing':
        return 'bg-yellow-500';
      case 'success':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-600';
      default:
        return 'bg-accent-500 hover:bg-accent-600';
    }
  };

  // Get icon based on state
  const getIcon = () => {
    switch (state) {
      case 'recording':
        return <Square size={24} fill="white" />;
      case 'processing':
        return <Loader2 size={24} className="animate-spin" />;
      case 'success':
        return <Check size={24} />;
      case 'error':
        return <X size={24} />;
      default:
        return <Mic size={24} />;
    }
  };

  return (
    <div
      className="w-20 h-20 flex items-center justify-center"
      style={{ backgroundColor: 'transparent' }}
    >
      <motion.button
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-colors ${getButtonColor()} ${
          isDragging ? 'cursor-grabbing' : 'cursor-pointer'
        }`}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        disabled={state === 'processing'}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={state}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
          >
            {getIcon()}
          </motion.div>
        </AnimatePresence>
      </motion.button>

      {/* Recording duration indicator */}
      {state === 'recording' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs font-mono text-white bg-dark-800/90 px-2 py-0.5 rounded"
        >
          {formatDuration(duration)}
        </motion.div>
      )}

      {/* Pulsing ring when recording */}
      {state === 'recording' && (
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-red-500"
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.5, 0, 0.5],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}
    </div>
  );
}
