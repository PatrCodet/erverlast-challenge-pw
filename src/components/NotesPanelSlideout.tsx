'use client';

import { useEffect, useRef, useCallback } from 'react';
import { StickyNote, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/stores/appStore';
import { NotesPanel } from './NotesPanel';

export function NotesPanelSlideout() {
  const { isNotesOpen, setIsNotesOpen } = useAppStore();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const handleClose = useCallback(() => {
    setIsNotesOpen(false);
  }, [setIsNotesOpen]);

  // Store trigger and manage focus on open/close
  useEffect(() => {
    if (isNotesOpen) {
      triggerRef.current = document.activeElement as HTMLElement;
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
    } else {
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
    }
  }, [isNotesOpen]);

  // Handle Escape key to close panel
  useEffect(() => {
    if (!isNotesOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isNotesOpen, handleClose]);

  // Focus trap
  const handleFocusTrap = useCallback((e: KeyboardEvent) => {
    if (!isNotesOpen || !panelRef.current || e.key !== 'Tab') return;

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
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  }, [isNotesOpen]);

  useEffect(() => {
    if (!isNotesOpen) return;
    document.addEventListener('keydown', handleFocusTrap);
    return () => document.removeEventListener('keydown', handleFocusTrap);
  }, [isNotesOpen, handleFocusTrap]);

  return (
    <AnimatePresence>
      {isNotesOpen && (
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
            className="fixed inset-y-0 right-0 w-96 bg-dark-900 border-l border-dark-700 shadow-2xl z-50 flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notes-panel-title"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <StickyNote size={18} className="text-accent-400" aria-hidden="true" />
                <h2 id="notes-panel-title" className="text-lg font-semibold text-dark-100">Notizen</h2>
              </div>
              <button
                ref={closeButtonRef}
                onClick={handleClose}
                aria-label="Notizen-Panel schliessen"
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Notes Panel Content */}
            <div className="flex-1 overflow-hidden">
              <NotesPanel embedded />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
