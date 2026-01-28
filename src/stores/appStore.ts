import { create } from 'zustand';
import type { EnrichmentMode, HistoryItem, Settings, DiarizedTranscript } from '@/types';
import { DEFAULT_SETTINGS } from '@/types';

/**
 * Application state interface for the Vision of Language Voice-to-Text application.
 * Manages recording state, transcription results, settings, and history.
 */
interface AppState {
  // Recording state
  isRecording: boolean;
  isProcessing: boolean;
  recordingDuration: number;

  // Results
  transcript: string;
  enrichedResult: string;

  // Mode
  selectedMode: EnrichmentMode;

  // Settings
  settings: Settings;
  isSettingsOpen: boolean;

  // API Key (stored separately for security, but shared in Zustand for reactivity)
  apiKey: string;
  setApiKey: (apiKey: string) => void;

  // History
  history: HistoryItem[];
  isHistoryOpen: boolean;

  // Help
  isHelpOpen: boolean;

  // App Tour
  isTourActive: boolean;
  currentTourStep: number;

  // Continuous Recording
  isContinuousOpen: boolean;

  // Journal
  isJournalOpen: boolean;

  // AI Chat
  isChatOpen: boolean;

  // Notes Panel
  isNotesOpen: boolean;

  // Follow-up Questions
  followUpQuestions: string[];

  // Multi-Speaker Diarization
  diarizedResult: DiarizedTranscript | null;

  // Actions
  setIsRecording: (isRecording: boolean) => void;
  setIsProcessing: (isProcessing: boolean) => void;
  setRecordingDuration: (duration: number) => void;
  setTranscript: (transcript: string) => void;
  setEnrichedResult: (result: string) => void;
  setSelectedMode: (mode: EnrichmentMode) => void;
  setSettings: (settings: Settings) => void;
  updateSettings: (updates: Partial<Settings>) => void;
  setIsSettingsOpen: (isOpen: boolean) => void;
  setIsHistoryOpen: (isOpen: boolean) => void;
  setIsHelpOpen: (isOpen: boolean) => void;
  startTour: () => void;
  endTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  setIsContinuousOpen: (isOpen: boolean) => void;
  setIsJournalOpen: (isOpen: boolean) => void;
  setIsChatOpen: (isOpen: boolean) => void;
  setIsNotesOpen: (isOpen: boolean) => void;
  setFollowUpQuestions: (questions: string[]) => void;
  setDiarizedResult: (result: DiarizedTranscript | null) => void;
  addToHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  removeFromHistory: (id: string) => void;
  clearHistory: () => void;
  loadHistoryItem: (item: HistoryItem) => void;
  reset: () => void;
}

export const MAX_HISTORY_ITEMS = 20;

export const useAppStore = create<AppState>((set, _get) => ({
  // Initial state
  isRecording: false,
  isProcessing: false,
  recordingDuration: 0,
  transcript: '',
  enrichedResult: '',
  selectedMode: 'note',
  settings: DEFAULT_SETTINGS,
  isSettingsOpen: false,
  apiKey: '',
  history: [],
  isHistoryOpen: false,
  isHelpOpen: false,
  isTourActive: false,
  currentTourStep: 0,
  isContinuousOpen: false,
  isJournalOpen: false,
  isChatOpen: false,
  isNotesOpen: false,
  followUpQuestions: [],
  diarizedResult: null,

  // Actions

  /** Sets the API key (for reactivity across components). @param apiKey - The API key string */
  setApiKey: (apiKey) => set({ apiKey }),

  /** Sets the recording state. @param isRecording - Whether recording is active */
  setIsRecording: (isRecording) => set({ isRecording }),

  /** Sets the processing state. @param isProcessing - Whether processing is in progress */
  setIsProcessing: (isProcessing) => set({ isProcessing }),

  /** Sets the current recording duration. @param recordingDuration - Duration in seconds */
  setRecordingDuration: (recordingDuration) => set({ recordingDuration }),

  /** Sets the raw transcript text. @param transcript - The transcribed text */
  setTranscript: (transcript) => set({ transcript }),

  /** Sets the enriched/processed result. @param enrichedResult - The enriched text */
  setEnrichedResult: (enrichedResult) => set({ enrichedResult }),

  /**
   * Sets the selected enrichment mode and updates settings atomically.
   * @param mode - The enrichment mode to set
   */
  setSelectedMode: (mode) => {
    set((state) => ({
      selectedMode: mode,
      settings: { ...state.settings, selectedMode: mode },
    }));
  },

  /** Replaces all settings. @param settings - Complete settings object */
  setSettings: (settings) => set({
    settings: {
      ...settings,
      googleOAuth: settings.googleOAuth ?? { clientId: '', clientSecret: '' },
    },
  }),

  /**
   * Partially updates the application settings atomically.
   * @param updates - Partial settings object with values to update
   */
  updateSettings: (updates) => {
    set((state) => ({
      settings: { ...state.settings, ...updates },
    }));
  },

  /** Toggles settings dialog visibility. @param isSettingsOpen - Whether settings is open */
  setIsSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),

  /** Toggles history panel visibility. @param isHistoryOpen - Whether history is open */
  setIsHistoryOpen: (isHistoryOpen) => set({ isHistoryOpen }),

  /** Toggles help dialog visibility. @param isHelpOpen - Whether help is open */
  setIsHelpOpen: (isHelpOpen) => set({ isHelpOpen }),

  /** Starts the interactive app tour. */
  startTour: () => set({ isTourActive: true, currentTourStep: 0, isHelpOpen: false }),

  /** Ends the app tour. */
  endTour: () => set({ isTourActive: false, currentTourStep: 0 }),

  /** Advances to the next tour step. */
  nextTourStep: () => set((state) => ({ currentTourStep: state.currentTourStep + 1 })),

  /** Goes back to the previous tour step. */
  prevTourStep: () => set((state) => ({ currentTourStep: Math.max(0, state.currentTourStep - 1) })),

  /** Toggles continuous recording dialog. @param isContinuousOpen - Whether continuous mode is open */
  setIsContinuousOpen: (isContinuousOpen) => set({ isContinuousOpen }),

  /** Toggles journal panel visibility. @param isJournalOpen - Whether journal is open */
  setIsJournalOpen: (isJournalOpen) => set({ isJournalOpen }),

  /** Toggles AI chat dialog visibility. @param isChatOpen - Whether chat is open */
  setIsChatOpen: (isChatOpen) => set({ isChatOpen }),

  /** Toggles notes panel visibility. @param isNotesOpen - Whether notes panel is open */
  setIsNotesOpen: (isNotesOpen) => set({ isNotesOpen }),

  /** Sets follow-up questions from AI. @param followUpQuestions - Array of question strings */
  setFollowUpQuestions: (followUpQuestions) => set({ followUpQuestions }),

  /** Sets the diarized transcript result. @param diarizedResult - Multi-speaker transcript or null */
  setDiarizedResult: (diarizedResult) => set({ diarizedResult }),

  /**
   * Adds a new item to the history, limiting to MAX_HISTORY_ITEMS.
   * @param item - History item data without id and timestamp
   */
  addToHistory: (item) => {
    const newItem: HistoryItem = {
      ...item,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };

    set((state) => ({
      history: [newItem, ...state.history].slice(0, MAX_HISTORY_ITEMS),
    }));
  },

  /**
   * Removes an item from history by its ID.
   * @param id - The unique identifier of the history item to remove
   */
  removeFromHistory: (id) => {
    set((state) => ({
      history: state.history.filter((item) => item.id !== id),
    }));
  },

  /** Clears all history items. */
  clearHistory: () => set({ history: [] }),

  /**
   * Loads a history item into the current view.
   * @param item - The history item to load
   */
  loadHistoryItem: (item) => {
    set({
      transcript: item.originalText,
      enrichedResult: item.enrichedText,
      selectedMode: item.mode,
    });
  },

  /** Resets the recording state to initial values. */
  reset: () =>
    set({
      isRecording: false,
      isProcessing: false,
      recordingDuration: 0,
      transcript: '',
      enrichedResult: '',
    }),
}));
