'use client';

import { useCallback, useEffect, useRef } from 'react';
import { History, AlertCircle, BookOpen, Radio, StickyNote } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { useSettings } from '@/hooks/useSettings';
import { useHistory } from '@/hooks/useHistory';
import { useHotkeys, useKeyboardShortcuts } from '@/hooks/useHotkey';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useSounds } from '@/hooks/useSounds';
import { minimizeWindow, autoPaste as tauriAutoPaste, areHotkeysAvailable, isTauri, checkModelExists, isWhisperAvailable, transcribeOffline, focusWindow } from '@/lib/tauri';
import { exportToFile, formatForExport, generateFileName } from '@/lib/export';
import { transcribeAudio, enrichText, handleGeminiError } from '@/lib/gemini';
import { ENRICHMENT_MODES, type Template } from '@/types';
import { BUILT_IN_TEMPLATES } from '@/lib/templates';
import { detectContext, getContextLabel } from '@/lib/contextDetection';
import { generateFollowUpQuestions } from '@/lib/followUpQuestions';
import { useJournalStore } from '@/stores/journalStore';
import { analyzeMoodWithAI } from '@/lib/moodAnalysis';
import { transcribeWithSpeakerIdentification } from '@/lib/speakerIdentification';
import { saveTempAudioFile, deleteTempFile } from '@/lib/tempFile';
import { convertToWav } from '@/hooks/useAudioRecorder';
import { logWarning, logError } from '@/lib/errorHandler';
import { TitleBar } from '@/components/TitleBar';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { ModeSelector } from '@/components/ModeSelector';
import { ResultDisplay } from '@/components/ResultDisplay';
import { SettingsDialog } from '@/components/SettingsDialog';
import { HistoryPanel } from '@/components/HistoryPanel';
import { HelpDialog } from '@/components/HelpDialog';
import { HelpButton } from '@/components/HelpButton';
import { AIChatButton } from '@/components/AIChatButton';
import { AIChatDialog } from '@/components/AIChatDialog';
import { ContinuousRecordingUI } from '@/components/ContinuousRecordingUI';
import { ContinuousRecordingHistory } from '@/components/ContinuousRecordingHistory';
import { JournalPage } from '@/components/JournalPage';
import { AppTour } from '@/components/AppTour';
import { NotesPanelSlideout } from '@/components/NotesPanelSlideout';

export default function Home() {
  const {
    isRecording,
    isProcessing,
    selectedMode,
    enrichedResult,
    isContinuousOpen,
    setIsRecording,
    setTranscript,
    setEnrichedResult,
    setIsProcessing,
    setSelectedMode,
    setIsSettingsOpen,
    setIsHistoryOpen,
    setRecordingDuration,
    setIsContinuousOpen,
    setFollowUpQuestions,
    setDiarizedResult,
    setIsNotesOpen,
  } = useAppStore();

  const { settings, hasApiKey, isApiKeyLoaded } = useSettings();
  const { addToHistory } = useHistory();
  const { playStartSound, playStopSound, playSuccessSound, playErrorSound } = useSounds();

  // Keep a ref to settings to avoid stale closure issues in callbacks
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Debug: log when settings.apiKey changes
  useEffect(() => {
    console.log('[Page] settings.apiKey updated:', settings.apiKey ? `[KEY: ${settings.apiKey.length} chars]` : '(empty)');
  }, [settings.apiKey]);

  // Track if we're currently processing to prevent double-triggers
  // Using a ref with synchronous check-and-set pattern
  const isProcessingRef = useRef(false);
  const processingLockRef = useRef<Promise<void> | null>(null);

  // Process recording after it's complete
  const processAudioBlob = useCallback(
    async (audioBlob: Blob) => {
      // Atomic check-and-set: if already processing, return immediately
      // This must be synchronous to prevent race conditions
      if (isProcessingRef.current) {
        logWarning('AudioProcessing', 'Already processing, ignoring duplicate call');
        return;
      }
      isProcessingRef.current = true;

      // Create a processing lock that other calls can await if needed
      let resolveLock: () => void;
      processingLockRef.current = new Promise((resolve) => {
        resolveLock = resolve;
      });

      const cleanup = () => {
        isProcessingRef.current = false;
        processingLockRef.current = null;
        resolveLock!();
      };

      // Use ref to get the LATEST settings (avoids stale closure)
      const currentSettings = settingsRef.current;

      // Check if API key is configured
      // Skip this check for offline mode (doesn't need API key for transcription)
      console.log('[AudioProcessing] Checking API key:', {
        transcriptionMode: currentSettings.transcriptionMode,
        hasApiKey: Boolean(currentSettings.apiKey),
        apiKeyLength: currentSettings.apiKey?.length || 0,
      });
      if (currentSettings.transcriptionMode !== 'offline' && !currentSettings.apiKey) {
        console.warn('[AudioProcessing] No API key configured, opening settings');
        toast.error('Please configure your API key in settings');
        setIsSettingsOpen(true);
        cleanup();
        return;
      }

      setIsProcessing(true);

      try {
        let transcriptionResult: { text: string; language?: string };

        // Check for offline transcription mode
        if (currentSettings.transcriptionMode === 'offline') {
          const whisperAvailable = await isWhisperAvailable();
          if (!whisperAvailable) {
            toast.error('Offline transcription requires the Whisper feature. Please use online mode.');
            setIsProcessing(false);
            cleanup();
            return;
          }

          const modelExists = await checkModelExists(currentSettings.whisperModel || 'base');
          if (!modelExists) {
            toast.error(`Model "${currentSettings.whisperModel || 'base'}" not found. Download it first.`);
            setIsProcessing(false);
            cleanup();
            return;
          }

          // Convert to WAV format for Whisper
          const wavBlob = await convertToWav(audioBlob);
          const tempPath = await saveTempAudioFile(wavBlob);

          try {
            const result = await transcribeOffline(tempPath, currentSettings.whisperModel);
            transcriptionResult = { text: result.text, language: result.language || 'detected' };
          } finally {
            await deleteTempFile(tempPath);
          }
        } else if (currentSettings.multiSpeakerEnabled && currentSettings.enrolledSpeakers && currentSettings.enrolledSpeakers.length > 0) {
          // Multi-speaker diarization
          const diarizedResult = await transcribeWithSpeakerIdentification(
            audioBlob,
            currentSettings.enrolledSpeakers,
            currentSettings.apiKey
          );
          transcriptionResult = { text: diarizedResult.fullText, language: 'auto' };
          setDiarizedResult(diarizedResult);
        } else {
          // Standard online transcription
          transcriptionResult = await transcribeAudio(audioBlob, currentSettings.apiKey);
          setDiarizedResult(null);
        }

        // Validate transcription result
        if (!transcriptionResult || typeof transcriptionResult.text !== 'string') {
          throw new Error('Invalid transcription response');
        }

        const transcribedText = transcriptionResult.text;

        if (!transcribedText.trim()) {
          toast.error('No speech detected. Please try again.');
          setIsProcessing(false);
          cleanup();
          return;
        }

        setTranscript(transcribedText);

        // Context detection - suggest a different mode if confidence is high
        if (currentSettings.contextDetectionEnabled) {
          const suggestion = detectContext(transcribedText);
          if (suggestion.confidence > 0.5 && suggestion.suggestedMode !== selectedMode) {
            toast.info(`Detected ${getContextLabel(suggestion.detectedContext)} context`, {
              action: {
                label: `Switch to ${suggestion.suggestedMode}`,
                onClick: () => setSelectedMode(suggestion.suggestedMode),
              },
              duration: 5000,
            });
          }
        }

        // Step 2: Enrich text using Gemini
        // Get the selected template if mode is 'template'
        let selectedTemplate: Template | undefined;
        if (selectedMode === 'template' && currentSettings.selectedTemplateId) {
          const allTemplates = [...BUILT_IN_TEMPLATES, ...currentSettings.templates];
          selectedTemplate = allTemplates.find(t => t.id === currentSettings.selectedTemplateId);
        }

        const enrichedText = await enrichText(
          transcribedText,
          selectedMode,
          currentSettings.apiKey,
          selectedTemplate,
          selectedMode === 'translate' ? currentSettings.translateTargetLanguage : undefined
        );

        // Validate enrichment result
        if (typeof enrichedText !== 'string') {
          throw new Error('Invalid enrichment response');
        }

        setEnrichedResult(enrichedText);

        // Add to history
        addToHistory({
          originalText: transcribedText,
          enrichedText: enrichedText,
          mode: selectedMode,
        });

        // Auto-save to journal if enabled
        if (currentSettings.journalEnabled) {
          const moodResult = await analyzeMoodWithAI(transcribedText, currentSettings.apiKey);
          const hashtags = enrichedText.match(/#\w+/g) || [];
          const tags = [...new Set(hashtags.map((t: string) => t.slice(1).toLowerCase()))];

          useJournalStore.getState().addEntry({
            transcript: transcribedText,
            enrichedText: enrichedText,
            mood: moodResult.mood,
            moodScore: moodResult.score,
            tags,
          });
        }

        // Generate follow-up questions if enabled
        if (currentSettings.followUpQuestionsEnabled && enrichedText) {
          generateFollowUpQuestions(enrichedText, selectedMode, currentSettings.apiKey)
            .then((questions) => setFollowUpQuestions(questions))
            .catch(() => setFollowUpQuestions([]));
        } else {
          setFollowUpQuestions([]);
        }

        playSuccessSound();
        toast.success('Processing complete');
      } catch (error) {
        logError('AudioProcessing', error);
        const errorMessage = handleGeminiError(error);
        playErrorSound();
        toast.error(errorMessage);
      } finally {
        setIsProcessing(false);
        cleanup();
      }
    },
    [
      hasApiKey,
      isApiKeyLoaded,
      settings,
      selectedMode,
      setIsProcessing,
      setTranscript,
      setEnrichedResult,
      setIsSettingsOpen,
      addToHistory,
      playSuccessSound,
      playErrorSound,
      setDiarizedResult,
      setFollowUpQuestions,
      setSelectedMode,
    ]
  );

  // Audio recorder hook - now controlled from page level
  const audioRecorder = useAudioRecorder({
    onStart: () => {
      setIsRecording(true);
      playStartSound();
    },
    onStop: (blob) => {
      setIsRecording(false);
      playStopSound();
      processAudioBlob(blob);
    },
    onError: (error) => {
      logError('AudioRecorder', error);
      setIsRecording(false);
      playErrorSound();
      toast.error('Recording failed: ' + error.message);
    },
    onMaxDurationReached: () => {
      toast.warning('Maximum recording duration reached (5 minutes)');
    },
  });

  // Update duration in store
  useEffect(() => {
    setRecordingDuration(audioRecorder.duration);
  }, [audioRecorder.duration, setRecordingDuration]);

  // Hotkey handlers - now actually toggles recording
  const handleToggleRecording = useCallback(async () => {
    if (isProcessing) return; // Don't toggle while processing

    if (isRecording) {
      await audioRecorder.stopRecording();
    } else {
      try {
        await audioRecorder.startRecording();
      } catch {
        // Error already handled by onError callback - just show user-friendly message
        toast.error('Failed to start recording. Check microphone permissions.');
      }
    }
  }, [isRecording, isProcessing, audioRecorder]);

  const handleAutoPaste = useCallback(async () => {
    if (enrichedResult) {
      try {
        const result = await tauriAutoPaste(enrichedResult);
        if (result.pasted) {
          toast.success('Pasted to active window');
        } else if (result.copied) {
          toast.success('Copied to clipboard (use Ctrl+V to paste)');
        }
      } catch {
        toast.error('Failed to auto-paste');
      }
    }
  }, [enrichedResult]);

  const handleExport = useCallback(async () => {
    if (enrichedResult) {
      const content = formatForExport(enrichedResult, 'md', selectedMode);
      const fileName = generateFileName(selectedMode);
      await exportToFile(content, 'md', fileName);
    }
  }, [enrichedResult, selectedMode]);

  const handleOpenSettings = useCallback(() => {
    setIsSettingsOpen(true);
  }, [setIsSettingsOpen]);

  // Handler for starting continuous recording
  const handleStartContinuous = useCallback(() => {
    setIsContinuousOpen(true);
  }, [setIsContinuousOpen]);

  // Register global hotkeys
  useHotkeys({
    onToggleRecording: handleToggleRecording,
    onAutoPaste: handleAutoPaste,
    onExport: handleExport,
    onSettings: handleOpenSettings,
    onStartContinuous: handleStartContinuous,
  });

  // Register keyboard shortcuts
  useKeyboardShortcuts({
    onModeChange: (index) => {
      const mode = ENRICHMENT_MODES[index];
      if (!isRecording && !isProcessing && mode) {
        setSelectedMode(mode.id);
      }
    },
    onEscape: minimizeWindow,
  });

  // Check hotkey availability on mount (Tauri only)
  useEffect(() => {
    if (!isTauri()) return;

    const checkHotkeys = async () => {
      try {
        const available = await areHotkeysAvailable();
        if (!available) {
          toast.warning(
            'Global hotkeys could not be registered. They may be in use by another application.',
            { duration: 5000 }
          );
        }
      } catch (error) {
        logError('Hotkeys', error, { action: 'check-availability' });
      }
    };

    // Check after a short delay to let the app initialize
    const timer = setTimeout(checkHotkeys, 500);
    return () => clearTimeout(timer);
  }, []);

  // Show API key warning on mount if not configured
  useEffect(() => {
    if (!hasApiKey) {
      const timer = setTimeout(() => {
        toast(
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-yellow-400" />
            <span>Configure your API key to get started</span>
          </div>,
          {
            action: {
              label: 'Open Settings',
              onClick: () => setIsSettingsOpen(true),
            },
          }
        );
      }, 1000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [hasApiKey, setIsSettingsOpen]);

  // Ensure window focus when clicking anywhere in the app (fixes Tauri focus bug)
  // Use mousedown instead of click - it fires earlier and captures the focus-restoring click
  const handleAppMouseDown = useCallback(() => {
    focusWindow();
  }, []);

  // Also listen for window focus events to ensure proper focus state
  useEffect(() => {
    const handleWindowFocus = () => {
      focusWindow();
    };

    // Capture phase mousedown - fires before any other handlers
    // This ensures focus is restored on the very first interaction
    const handleDocumentMouseDown = () => {
      focusWindow();
    };

    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('mouseenter', handleWindowFocus);
    // Use capture phase to ensure this runs first
    document.addEventListener('mousedown', handleDocumentMouseDown, { capture: true });

    return () => {
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('mouseenter', handleWindowFocus);
      document.removeEventListener('mousedown', handleDocumentMouseDown, { capture: true });
    };
  }, []);

  return (
    <main
      className="flex flex-col h-screen bg-dark-900 overflow-hidden"
      onMouseDown={handleAppMouseDown}
    >
      {/* Custom Title Bar */}
      <TitleBar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
        {/* Mode Selector */}
        <ModeSelector />

        {/* Voice Recorder */}
        <div className="py-4">
          <VoiceRecorder
            audioLevel={audioRecorder.audioLevel}
            onToggle={handleToggleRecording}
            onCancel={audioRecorder.cancelRecording}
          />
        </div>

        {/* Result Display */}
        <ResultDisplay />

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-4 py-2">
          <button
            onClick={() => setIsHistoryOpen(true)}
            aria-label="Open history panel"
            data-tour="history-button"
            className="flex items-center gap-2 px-3 py-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-lg transition-colors"
          >
            <History size={16} aria-hidden="true" />
            <span className="text-sm">History</span>
          </button>
          <button
            onClick={() => useJournalStore.getState().setIsOpen(true)}
            aria-label="Open journal"
            data-tour="journal-button"
            className="flex items-center gap-2 px-3 py-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-lg transition-colors"
          >
            <BookOpen size={16} aria-hidden="true" />
            <span className="text-sm">Journal</span>
          </button>
          <button
            onClick={() => setIsContinuousOpen(true)}
            aria-label="Open continuous recording"
            data-tour="continuous-button"
            className="flex items-center gap-2 px-3 py-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-lg transition-colors"
          >
            <Radio size={16} aria-hidden="true" />
            <span className="text-sm">Continuous</span>
          </button>
          <button
            onClick={() => setIsNotesOpen(true)}
            aria-label="Open notes"
            data-tour="notes-button"
            className="flex items-center gap-2 px-3 py-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-lg transition-colors"
          >
            <StickyNote size={16} aria-hidden="true" />
            <span className="text-sm">Notizen</span>
          </button>
        </div>
      </div>

      {/* Settings Dialog */}
      <SettingsDialog />

      {/* History Panel */}
      <HistoryPanel />

      {/* Continuous Recording UI */}
      <ContinuousRecordingUI
        isOpen={isContinuousOpen}
        onClose={() => setIsContinuousOpen(false)}
        mode={selectedMode}
      />

      {/* Continuous Recording History */}
      <ContinuousRecordingHistory />

      {/* Journal Page */}
      <JournalPage />

      {/* Notes Panel Slideout */}
      <NotesPanelSlideout />

      {/* Help Button & Dialog */}
      <HelpButton />
      <HelpDialog />

      {/* AI Chat Button & Dialog */}
      <AIChatButton />
      <AIChatDialog />

      {/* Interactive App Tour */}
      <AppTour />
    </main>
  );
}
