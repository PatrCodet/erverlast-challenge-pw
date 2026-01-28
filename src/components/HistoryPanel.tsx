'use client';

import { useEffect, useRef, useCallback } from 'react';
import { History, Trash2, X, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/stores/appStore';
import { useHistory } from '@/hooks/useHistory';
import type { HistoryItem, EnrichmentMode } from '@/types';

const modeLabels: Record<EnrichmentMode, string> = {
  note: 'Note',
  email: 'Email',
  tasks: 'Tasks',
  summary: 'Summary',
  polish: 'Polish',
  translate: 'Translate',
  code: 'Code',
  template: 'Template',
};

function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
}

interface HistoryItemCardProps {
  item: HistoryItem;
  onSelect: () => void;
  onDelete: () => void;
}

function HistoryItemCard({ item, onSelect, onDelete }: HistoryItemCardProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="group bg-dark-800 rounded-lg p-3 cursor-pointer hover:bg-dark-700 transition-colors"
      onClick={onSelect}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-1.5 py-0.5 bg-accent-500/20 text-accent-400 text-[10px] font-medium rounded">
              {modeLabels[item.mode]}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-dark-500">
              <Clock size={10} />
              {formatTimestamp(item.timestamp)}
            </span>
          </div>
          <p className="text-sm text-dark-300 leading-snug">
            {truncate(item.enrichedText, 80)}
          </p>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label="Delete history item"
          className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-dark-600 text-dark-400 hover:text-red-400 transition-all"
        >
          <Trash2 size={14} aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}

export function HistoryPanel() {
  const { isHistoryOpen, setIsHistoryOpen } = useAppStore();
  const { history, removeFromHistory, clearHistory, loadHistoryItem } = useHistory();

  // Refs for focus management
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    setIsHistoryOpen(false);
  }, [setIsHistoryOpen]);

  const handleSelect = (item: HistoryItem) => {
    loadHistoryItem(item);
    setIsHistoryOpen(false);
  };

  // Store trigger and manage focus on open/close
  useEffect(() => {
    if (isHistoryOpen) {
      // Store the currently focused element as trigger
      triggerRef.current = document.activeElement as HTMLElement;

      // Focus the close button when panel opens
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
    } else {
      // Restore focus to trigger element when panel closes
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
    }
  }, [isHistoryOpen]);

  // Handle Escape key to close panel
  useEffect(() => {
    if (!isHistoryOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isHistoryOpen, handleClose]);

  // Focus trap - keep focus within the panel
  const handleFocusTrap = useCallback((e: KeyboardEvent) => {
    if (!isHistoryOpen || !panelRef.current || e.key !== 'Tab') return;

    const focusableElements = panelRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const focusableArray = Array.from(focusableElements).filter(
      (el) => !el.hasAttribute('disabled') && el.offsetParent !== null
    );

    if (focusableArray.length === 0) return;

    const firstElement = focusableArray[0];
    const lastElement = focusableArray[focusableArray.length - 1];

    if (!firstElement || !lastElement) return;

    if (e.shiftKey) {
      // Shift+Tab: if on first element, wrap to last
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab: if on last element, wrap to first
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  }, [isHistoryOpen]);

  useEffect(() => {
    if (!isHistoryOpen) return;
    document.addEventListener('keydown', handleFocusTrap);
    return () => document.removeEventListener('keydown', handleFocusTrap);
  }, [isHistoryOpen, handleFocusTrap]);

  return (
    <AnimatePresence>
      {isHistoryOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Panel */}
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-y-0 right-0 w-80 bg-dark-900 border-l border-dark-700 shadow-2xl z-50 flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-panel-title"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <History size={18} className="text-dark-400" aria-hidden="true" />
                <h2 id="history-panel-title" className="text-lg font-semibold text-dark-100">History</h2>
                <span className="px-1.5 py-0.5 bg-dark-700 text-dark-400 text-xs rounded-full">
                  {history.length}
                </span>
              </div>
              <button
                ref={closeButtonRef}
                onClick={handleClose}
                aria-label="Close history panel"
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-4">
                  <History size={40} className="text-dark-600 mb-3" />
                  <p className="text-dark-400 text-sm">No history yet</p>
                  <p className="text-dark-500 text-xs mt-1">
                    Your recordings will appear here
                  </p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {history.map((item) => (
                    <HistoryItemCard
                      key={item.id}
                      item={item}
                      onSelect={() => handleSelect(item)}
                      onDelete={() => removeFromHistory(item.id)}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Footer */}
            {history.length > 0 && (
              <div className="px-4 py-3 border-t border-dark-700">
                <button
                  onClick={clearHistory}
                  aria-label="Clear all history"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-red-400 hover:bg-red-500/10 rounded-lg text-sm transition-colors"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Clear All History
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
