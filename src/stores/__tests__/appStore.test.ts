import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore, MAX_HISTORY_ITEMS } from '../appStore';
import { DEFAULT_SETTINGS } from '@/types';

describe('appStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useAppStore.setState({
      isRecording: false,
      isProcessing: false,
      recordingDuration: 0,
      transcript: '',
      enrichedResult: '',
      selectedMode: 'note',
      settings: DEFAULT_SETTINGS,
      isSettingsOpen: false,
      history: [],
      isHistoryOpen: false,
      isHelpOpen: false,
    });
  });

  describe('recording state', () => {
    it('should set isRecording', () => {
      useAppStore.getState().setIsRecording(true);
      expect(useAppStore.getState().isRecording).toBe(true);
    });

    it('should set isProcessing', () => {
      useAppStore.getState().setIsProcessing(true);
      expect(useAppStore.getState().isProcessing).toBe(true);
    });

    it('should set recordingDuration', () => {
      useAppStore.getState().setRecordingDuration(10);
      expect(useAppStore.getState().recordingDuration).toBe(10);
    });
  });

  describe('text state', () => {
    it('should set transcript', () => {
      useAppStore.getState().setTranscript('Hello world');
      expect(useAppStore.getState().transcript).toBe('Hello world');
    });

    it('should set enrichedResult', () => {
      useAppStore.getState().setEnrichedResult('Enhanced text');
      expect(useAppStore.getState().enrichedResult).toBe('Enhanced text');
    });
  });

  describe('history management', () => {
    it('should add to history', () => {
      useAppStore.getState().addToHistory({
        originalText: 'Original',
        enrichedText: 'Enriched',
        mode: 'note',
      });

      const history = useAppStore.getState().history;
      expect(history).toHaveLength(1);
      const firstItem = history[0];
      expect(firstItem).toBeDefined();
      expect(firstItem!.originalText).toBe('Original');
      expect(firstItem!.enrichedText).toBe('Enriched');
      expect(firstItem!.mode).toBe('note');
      expect(firstItem!.id).toBeDefined();
      expect(firstItem!.timestamp).toBeDefined();
    });

    it('should prepend new items to history', () => {
      useAppStore.getState().addToHistory({
        originalText: 'First',
        enrichedText: 'First enriched',
        mode: 'note',
      });
      useAppStore.getState().addToHistory({
        originalText: 'Second',
        enrichedText: 'Second enriched',
        mode: 'email',
      });

      const history = useAppStore.getState().history;
      expect(history[0]!.originalText).toBe('Second');
      expect(history[1]!.originalText).toBe('First');
    });

    it('should limit history to MAX_HISTORY_ITEMS', () => {
      // Add more items than the limit
      for (let i = 0; i < MAX_HISTORY_ITEMS + 5; i++) {
        useAppStore.getState().addToHistory({
          originalText: `Item ${i}`,
          enrichedText: `Enriched ${i}`,
          mode: 'note',
        });
      }

      expect(useAppStore.getState().history).toHaveLength(MAX_HISTORY_ITEMS);
    });

    it('should remove item from history', () => {
      useAppStore.getState().addToHistory({
        originalText: 'Item 1',
        enrichedText: 'Enriched 1',
        mode: 'note',
      });

      const firstItem = useAppStore.getState().history[0];
      expect(firstItem).toBeDefined();
      useAppStore.getState().removeFromHistory(firstItem!.id);

      expect(useAppStore.getState().history).toHaveLength(0);
    });

    it('should clear history', () => {
      useAppStore.getState().addToHistory({
        originalText: 'Item 1',
        enrichedText: 'Enriched 1',
        mode: 'note',
      });
      useAppStore.getState().addToHistory({
        originalText: 'Item 2',
        enrichedText: 'Enriched 2',
        mode: 'email',
      });

      useAppStore.getState().clearHistory();

      expect(useAppStore.getState().history).toHaveLength(0);
    });

    it('should load history item into state', () => {
      const item = {
        id: 'test-id',
        timestamp: Date.now(),
        originalText: 'Original text',
        enrichedText: 'Enriched text',
        mode: 'email' as const,
      };

      useAppStore.getState().loadHistoryItem(item);

      const state = useAppStore.getState();
      expect(state.transcript).toBe('Original text');
      expect(state.enrichedResult).toBe('Enriched text');
      expect(state.selectedMode).toBe('email');
    });
  });

  describe('mode selection', () => {
    it('should set selectedMode', () => {
      useAppStore.getState().setSelectedMode('email');
      expect(useAppStore.getState().selectedMode).toBe('email');
    });

    it('should also update settings when setting mode', () => {
      useAppStore.getState().setSelectedMode('summary');
      expect(useAppStore.getState().settings.selectedMode).toBe('summary');
    });
  });

  describe('settings', () => {
    it('should set settings', () => {
      const newSettings = { ...DEFAULT_SETTINGS, autoPasteEnabled: true };
      useAppStore.getState().setSettings(newSettings);
      expect(useAppStore.getState().settings.autoPasteEnabled).toBe(true);
    });

    it('should update partial settings', () => {
      useAppStore.getState().updateSettings({ autoPasteEnabled: true });
      expect(useAppStore.getState().settings.autoPasteEnabled).toBe(true);
    });
  });

  describe('dialog states', () => {
    it('should toggle settings open state', () => {
      expect(useAppStore.getState().isSettingsOpen).toBe(false);

      useAppStore.getState().setIsSettingsOpen(true);
      expect(useAppStore.getState().isSettingsOpen).toBe(true);

      useAppStore.getState().setIsSettingsOpen(false);
      expect(useAppStore.getState().isSettingsOpen).toBe(false);
    });

    it('should toggle history open state', () => {
      expect(useAppStore.getState().isHistoryOpen).toBe(false);

      useAppStore.getState().setIsHistoryOpen(true);
      expect(useAppStore.getState().isHistoryOpen).toBe(true);
    });

    it('should toggle help open state', () => {
      expect(useAppStore.getState().isHelpOpen).toBe(false);

      useAppStore.getState().setIsHelpOpen(true);
      expect(useAppStore.getState().isHelpOpen).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset recording and processing state', () => {
      // Set some state
      useAppStore.getState().setIsRecording(true);
      useAppStore.getState().setIsProcessing(true);
      useAppStore.getState().setRecordingDuration(30);
      useAppStore.getState().setTranscript('Some text');
      useAppStore.getState().setEnrichedResult('Enhanced');
      useAppStore.getState().addToHistory({
        originalText: 'Item',
        enrichedText: 'Enriched',
        mode: 'note',
      });

      // Reset
      useAppStore.getState().reset();

      const state = useAppStore.getState();
      expect(state.isRecording).toBe(false);
      expect(state.isProcessing).toBe(false);
      expect(state.recordingDuration).toBe(0);
      expect(state.transcript).toBe('');
      expect(state.enrichedResult).toBe('');
      // History should be preserved
      expect(state.history).toHaveLength(1);
    });
  });

  describe('continuous recording', () => {
    it('should toggle continuous recording open state', () => {
      expect(useAppStore.getState().isContinuousOpen).toBe(false);

      useAppStore.getState().setIsContinuousOpen(true);
      expect(useAppStore.getState().isContinuousOpen).toBe(true);

      useAppStore.getState().setIsContinuousOpen(false);
      expect(useAppStore.getState().isContinuousOpen).toBe(false);
    });
  });

  describe('journal', () => {
    it('should toggle journal open state', () => {
      expect(useAppStore.getState().isJournalOpen).toBe(false);

      useAppStore.getState().setIsJournalOpen(true);
      expect(useAppStore.getState().isJournalOpen).toBe(true);

      useAppStore.getState().setIsJournalOpen(false);
      expect(useAppStore.getState().isJournalOpen).toBe(false);
    });
  });

  describe('follow-up questions', () => {
    it('should set follow-up questions', () => {
      const questions = ['Question 1?', 'Question 2?', 'Question 3?'];

      useAppStore.getState().setFollowUpQuestions(questions);

      expect(useAppStore.getState().followUpQuestions).toEqual(questions);
    });

    it('should clear follow-up questions with empty array', () => {
      useAppStore.getState().setFollowUpQuestions(['Question?']);
      useAppStore.getState().setFollowUpQuestions([]);

      expect(useAppStore.getState().followUpQuestions).toEqual([]);
    });
  });

  describe('diarized result', () => {
    it('should set diarized transcript result', () => {
      const diarizedResult = {
        segments: [
          { speakerId: 'spk-1', speakerName: 'John', text: 'Hello', startTime: 0, endTime: 2 },
          { speakerId: 'spk-2', speakerName: 'Jane', text: 'Hi there', startTime: 2, endTime: 4 },
        ],
        fullText: 'Hello Hi there',
      };

      useAppStore.getState().setDiarizedResult(diarizedResult);

      expect(useAppStore.getState().diarizedResult).toEqual(diarizedResult);
    });

    it('should clear diarized result with null', () => {
      useAppStore.getState().setDiarizedResult({
        segments: [],
        fullText: 'test',
      });
      useAppStore.getState().setDiarizedResult(null);

      expect(useAppStore.getState().diarizedResult).toBeNull();
    });
  });

  describe('initial state', () => {
    it('should have all expected initial values', () => {
      // Reset to ensure clean state
      useAppStore.setState({
        isRecording: false,
        isProcessing: false,
        recordingDuration: 0,
        transcript: '',
        enrichedResult: '',
        selectedMode: 'note',
        settings: DEFAULT_SETTINGS,
        isSettingsOpen: false,
        history: [],
        isHistoryOpen: false,
        isHelpOpen: false,
        isContinuousOpen: false,
        isJournalOpen: false,
        followUpQuestions: [],
        diarizedResult: null,
      });

      const state = useAppStore.getState();

      expect(state.isRecording).toBe(false);
      expect(state.isProcessing).toBe(false);
      expect(state.recordingDuration).toBe(0);
      expect(state.transcript).toBe('');
      expect(state.enrichedResult).toBe('');
      expect(state.selectedMode).toBe('note');
      expect(state.isSettingsOpen).toBe(false);
      expect(state.history).toEqual([]);
      expect(state.isHistoryOpen).toBe(false);
      expect(state.isHelpOpen).toBe(false);
      expect(state.isContinuousOpen).toBe(false);
      expect(state.isJournalOpen).toBe(false);
      expect(state.followUpQuestions).toEqual([]);
      expect(state.diarizedResult).toBeNull();
    });
  });
});
