'use client';

import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/stores/appStore';
import { logError, logWarning } from '@/lib/errorHandler';
import type { HistoryItem } from '@/types';

const HISTORY_STORAGE_KEY = 'vol-history';
const MAX_HISTORY_ITEMS = 20;

export function useHistory() {
  const {
    history,
    addToHistory,
    removeFromHistory,
    clearHistory,
    loadHistoryItem,
  } = useAppStore();

  // Use state instead of ref to ensure proper re-render handling
  const [isInitialLoadComplete, setIsInitialLoadComplete] = useState(false);
  // Track the loaded history length to compare with current
  const loadedHistoryLengthRef = useRef<number | null>(null);

  // Load history from localStorage on mount
  useEffect(() => {
    let loadedCount = 0;

    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        // Wrap JSON.parse in try-catch for corrupted data
        let parsed: unknown;
        try {
          parsed = JSON.parse(saved);
        } catch (parseError) {
          logError('History', parseError, { action: 'parse', clearing: true });
          localStorage.removeItem(HISTORY_STORAGE_KEY);
          setIsInitialLoadComplete(true);
          return;
        }

        if (Array.isArray(parsed) && parsed.length > 0) {
          // Validate and sanitize each item
          const validItems: HistoryItem[] = parsed
            .filter(
              (item: unknown): item is Partial<HistoryItem> =>
                item !== null &&
                typeof item === 'object' &&
                'id' in item &&
                'timestamp' in item &&
                'originalText' in item &&
                'enrichedText' in item &&
                'mode' in item
            )
            .filter(
              (item) =>
                typeof item.id === 'string' &&
                typeof item.timestamp === 'number' &&
                typeof item.originalText === 'string' &&
                typeof item.enrichedText === 'string' &&
                typeof item.mode === 'string'
            )
            .slice(0, MAX_HISTORY_ITEMS) // Enforce max limit on load
            .map((item) => ({
              id: item.id as string,
              timestamp: item.timestamp as number,
              originalText: item.originalText as string,
              enrichedText: item.enrichedText as string,
              mode: item.mode as HistoryItem['mode'],
            }));

          loadedCount = validItems.length;

          if (validItems.length > 0) {
            useAppStore.setState({ history: validItems });
          }
        }
      }
    } catch (error) {
      logError('History', error, { action: 'load' });
    }

    // Set the loaded length so we can detect new items
    loadedHistoryLengthRef.current = loadedCount;
    // Mark load as complete synchronously after setState
    setIsInitialLoadComplete(true);
  }, []);

  // Save history to localStorage when it changes (but not during initial load)
  useEffect(() => {
    // Skip if initial load hasn't completed
    if (!isInitialLoadComplete) {
      return;
    }

    // Skip if this is the same history that was just loaded
    // (prevents unnecessary write on initial mount)
    if (loadedHistoryLengthRef.current === history.length) {
      loadedHistoryLengthRef.current = null; // Clear after first check
      return;
    }

    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch (error) {
      logError('History', error, { action: 'save', historyLength: history.length });
      // If storage is full, try to save with fewer items
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        try {
          const reducedHistory = history.slice(0, Math.floor(history.length / 2));
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(reducedHistory));
          logWarning('History', 'Reduced history size due to storage quota', {
            originalLength: history.length,
            reducedLength: reducedHistory.length,
          });
        } catch (retryError) {
          logError('History', retryError, { action: 'save-reduced' });
        }
      }
    }
  }, [history, isInitialLoadComplete]);

  return {
    history,
    addToHistory,
    removeFromHistory,
    clearHistory,
    loadHistoryItem,
  };
}
