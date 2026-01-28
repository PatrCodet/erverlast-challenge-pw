import { create } from 'zustand';
import type { ChatMessage, ChatAction } from '@/types';

/** LocalStorage key for persisting chat history */
const CHAT_STORAGE_KEY = 'vol-chat-history';

/** Maximum number of messages to store */
const MAX_MESSAGES = 100;

/**
 * Generates a unique ID for chat messages.
 * @returns A unique string identifier
 */
function generateId(): string {
  return `chat-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Loads chat messages from localStorage.
 * @returns Array of chat messages or empty array on failure
 */
function loadMessages(): ChatMessage[] {
  try {
    const stored = localStorage.getItem(CHAT_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load chat history:', e);
  }
  return [];
}

/**
 * Persists chat messages to localStorage.
 * @param messages - Array of chat messages to save
 */
function saveMessages(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
  } catch (e) {
    console.error('Failed to save chat history:', e);
  }
}

/**
 * Chat state interface for managing AI assistant conversation.
 * Supports message history, loading states, and action handling.
 */
interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;

  // Actions
  addMessage: (role: 'user' | 'assistant', content: string, action?: ChatAction) => ChatMessage;
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
  markActionExecuted: (messageId: string) => void;
  clearMessages: () => void;
  loadMessages: () => void;
  setIsLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;

  // Queries
  getRecentMessages: (count: number) => ChatMessage[];
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  error: null,

  /**
   * Adds a new message to the chat history.
   * @param role - Whether this is a user or assistant message
   * @param content - The message content
   * @param action - Optional action to execute
   * @returns The created message
   */
  addMessage: (role, content, action) => {
    const message: ChatMessage = {
      id: generateId(),
      role,
      content,
      timestamp: Date.now(),
      action,
    };

    set((state) => {
      const newMessages = [...state.messages, message].slice(-MAX_MESSAGES);
      saveMessages(newMessages);
      return { messages: newMessages, error: null };
    });

    return message;
  },

  /**
   * Updates an existing message.
   * @param id - The message ID to update
   * @param updates - Partial message object with values to update
   */
  updateMessage: (id, updates) => {
    set((state) => {
      const newMessages = state.messages.map((m) =>
        m.id === id ? { ...m, ...updates } : m
      );
      saveMessages(newMessages);
      return { messages: newMessages };
    });
  },

  /**
   * Marks an action as executed for a specific message.
   * @param messageId - The message ID containing the action
   */
  markActionExecuted: (messageId) => {
    set((state) => {
      const newMessages = state.messages.map((m) =>
        m.id === messageId && m.action
          ? { ...m, action: { ...m.action, executed: true } }
          : m
      );
      saveMessages(newMessages);
      return { messages: newMessages };
    });
  },

  /** Clears all chat messages. */
  clearMessages: () => {
    saveMessages([]);
    set({ messages: [], error: null });
  },

  /** Loads chat history from localStorage. */
  loadMessages: () => {
    const messages = loadMessages();
    set({ messages });
  },

  /** Sets the loading state. @param isLoading - Whether the AI is processing */
  setIsLoading: (isLoading) => set({ isLoading }),

  /** Sets an error message. @param error - Error message or null to clear */
  setError: (error) => set({ error }),

  /**
   * Gets the most recent messages for context.
   * @param count - Number of messages to retrieve
   * @returns Array of recent messages
   */
  getRecentMessages: (count) => {
    const state = get();
    return state.messages.slice(-count);
  },
}));
