import { create } from 'zustand';
import type { ContinuousRecordingSession, ContinuousRecordingSegment, EnrichmentMode } from '@/types';

/** LocalStorage key for persisting continuous recording sessions */
const CONTINUOUS_RECORDING_STORAGE_KEY = 'vol-continuous-recordings';

/**
 * Generates a unique ID for sessions.
 * @returns A unique string identifier
 */
function generateId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Loads sessions from localStorage.
 * @returns Array of sessions or empty array on failure
 */
function loadSessions(): ContinuousRecordingSession[] {
  try {
    const stored = localStorage.getItem(CONTINUOUS_RECORDING_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load continuous recording sessions:', e);
  }
  return [];
}

/**
 * Persists sessions to localStorage.
 * @param sessions - Array of sessions to save
 */
function saveSessions(sessions: ContinuousRecordingSession[]): void {
  try {
    localStorage.setItem(CONTINUOUS_RECORDING_STORAGE_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Failed to save continuous recording sessions:', e);
  }
}

/**
 * Continuous Recording Store state interface.
 * Manages named recording sessions with segments.
 */
interface ContinuousRecordingState {
  sessions: ContinuousRecordingSession[];
  currentSession: ContinuousRecordingSession | null;
  isHistoryOpen: boolean;
  selectedSession: ContinuousRecordingSession | null;

  // Actions
  loadSessions: () => void;
  createSession: (name: string, mode: EnrichmentMode) => ContinuousRecordingSession;
  updateSession: (id: string, updates: Partial<ContinuousRecordingSession>) => void;
  addSegmentToSession: (sessionId: string, segment: Omit<ContinuousRecordingSegment, 'id' | 'processedAt'>) => void;
  completeSession: (sessionId: string, fullText: string, totalDuration: number) => void;
  deleteSession: (id: string) => void;
  setCurrentSession: (session: ContinuousRecordingSession | null) => void;
  setIsHistoryOpen: (isOpen: boolean) => void;
  setSelectedSession: (session: ContinuousRecordingSession | null) => void;

  // Queries
  getSessionById: (id: string) => ContinuousRecordingSession | undefined;
  getSessionsByName: (name: string) => ContinuousRecordingSession[];
}

export const useContinuousRecordingStore = create<ContinuousRecordingState>((set, get) => ({
  sessions: [],
  currentSession: null,
  isHistoryOpen: false,
  selectedSession: null,

  /**
   * Loads all sessions from localStorage into state.
   */
  loadSessions: () => {
    const sessions = loadSessions();
    set({ sessions });
  },

  /**
   * Creates a new recording session with the given name.
   * @param name - User-provided name for the session
   * @param mode - The enrichment mode being used
   * @returns The created session
   */
  createSession: (name, mode) => {
    const session: ContinuousRecordingSession = {
      id: generateId(),
      name: name.trim() || `Recording ${new Date().toLocaleDateString()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      totalDuration: 0,
      mode,
      segments: [],
      fullText: '',
      isComplete: false,
    };

    set((state) => {
      const newSessions = [session, ...state.sessions];
      saveSessions(newSessions);
      return { sessions: newSessions, currentSession: session };
    });

    return session;
  },

  /**
   * Updates an existing session.
   * @param id - The session ID
   * @param updates - Partial session updates
   */
  updateSession: (id, updates) => {
    set((state) => {
      const newSessions = state.sessions.map((s) =>
        s.id === id ? { ...s, ...updates, updatedAt: Date.now() } : s
      );
      saveSessions(newSessions);

      // Update currentSession if it's the one being updated
      const updatedCurrentSession =
        state.currentSession?.id === id
          ? { ...state.currentSession, ...updates, updatedAt: Date.now() }
          : state.currentSession;

      return { sessions: newSessions, currentSession: updatedCurrentSession };
    });
  },

  /**
   * Adds a processed segment to a session.
   * @param sessionId - The session ID
   * @param segment - Segment data without id and processedAt
   */
  addSegmentToSession: (sessionId, segment) => {
    const newSegment: ContinuousRecordingSegment = {
      ...segment,
      id: `seg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      processedAt: Date.now(),
    };

    set((state) => {
      const newSessions = state.sessions.map((s) => {
        if (s.id === sessionId) {
          return {
            ...s,
            segments: [...s.segments, newSegment],
            updatedAt: Date.now(),
          };
        }
        return s;
      });
      saveSessions(newSessions);

      // Update currentSession if applicable
      const updatedCurrentSession =
        state.currentSession?.id === sessionId
          ? {
              ...state.currentSession,
              segments: [...state.currentSession.segments, newSegment],
              updatedAt: Date.now(),
            }
          : state.currentSession;

      return { sessions: newSessions, currentSession: updatedCurrentSession };
    });
  },

  /**
   * Marks a session as complete with the full combined text.
   * @param sessionId - The session ID
   * @param fullText - Combined enriched text from all segments
   * @param totalDuration - Total recording duration in seconds
   */
  completeSession: (sessionId, fullText, totalDuration) => {
    set((state) => {
      const newSessions = state.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, fullText, totalDuration, isComplete: true, updatedAt: Date.now() }
          : s
      );
      saveSessions(newSessions);

      const updatedCurrentSession =
        state.currentSession?.id === sessionId
          ? { ...state.currentSession, fullText, totalDuration, isComplete: true, updatedAt: Date.now() }
          : state.currentSession;

      return { sessions: newSessions, currentSession: updatedCurrentSession };
    });
  },

  /**
   * Deletes a session by ID.
   * @param id - The session ID to delete
   */
  deleteSession: (id) => {
    set((state) => {
      const newSessions = state.sessions.filter((s) => s.id !== id);
      saveSessions(newSessions);

      return {
        sessions: newSessions,
        currentSession: state.currentSession?.id === id ? null : state.currentSession,
        selectedSession: state.selectedSession?.id === id ? null : state.selectedSession,
      };
    });
  },

  /**
   * Sets the current active session.
   * @param session - The session to set as current
   */
  setCurrentSession: (session) => set({ currentSession: session }),

  /**
   * Toggles history panel visibility.
   * @param isOpen - Whether history panel is open
   */
  setIsHistoryOpen: (isOpen) => set({ isHistoryOpen: isOpen }),

  /**
   * Sets the currently selected session for viewing.
   * @param session - The session to select
   */
  setSelectedSession: (session) => set({ selectedSession: session }),

  /**
   * Gets a session by its ID.
   * @param id - The session ID
   * @returns The session or undefined
   */
  getSessionById: (id) => {
    return get().sessions.find((s) => s.id === id);
  },

  /**
   * Searches sessions by name (case-insensitive).
   * @param name - The search term
   * @returns Matching sessions
   */
  getSessionsByName: (name) => {
    const lowerName = name.toLowerCase();
    return get().sessions.filter((s) => s.name.toLowerCase().includes(lowerName));
  },
}));
