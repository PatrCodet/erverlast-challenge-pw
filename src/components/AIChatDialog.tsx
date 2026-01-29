'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Trash2, History, BookOpen, BarChart2, Loader2 } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { useChatStore } from '@/stores/chatStore';
import { useSettings } from '@/hooks/useSettings';
import { ChatMessage } from './ChatMessage';
import { sendChatMessage, executeAction, getGreetingMessage } from '@/lib/aiChat';
import type { ChatAction } from '@/types';

/**
 * Quick action buttons for common tasks.
 */
const QUICK_ACTIONS = [
  { icon: History, label: 'History', message: 'Öffne meine History' },
  { icon: BookOpen, label: 'Journal', message: 'Öffne das Journal' },
  { icon: BarChart2, label: 'Stats', message: 'Zeig mir meine Statistiken' },
];

export function AIChatDialog() {
  const { isChatOpen, setIsChatOpen } = useAppStore();
  const { messages, isLoading, error, loadMessages, clearMessages, addMessage } = useChatStore();
  const { settings } = useSettings();

  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Load messages on mount
  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Add greeting message if chat is empty
  useEffect(() => {
    if (isChatOpen && messages.length === 0) {
      addMessage('assistant', getGreetingMessage());
    }
  }, [isChatOpen, messages.length, addMessage]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus management
  useEffect(() => {
    if (isChatOpen) {
      triggerRef.current = document.activeElement as HTMLElement;
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else {
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
    }
  }, [isChatOpen]);

  // Handle close
  const handleClose = useCallback(() => {
    setIsChatOpen(false);
  }, [setIsChatOpen]);

  // Handle Escape key
  useEffect(() => {
    if (!isChatOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isChatOpen, handleClose]);

  // Focus trap
  const handleFocusTrap = useCallback(
    (e: KeyboardEvent) => {
      if (!isChatOpen || !dialogRef.current || e.key !== 'Tab') return;

      const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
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
    },
    [isChatOpen]
  );

  useEffect(() => {
    if (!isChatOpen) return;
    document.addEventListener('keydown', handleFocusTrap);
    return () => document.removeEventListener('keydown', handleFocusTrap);
  }, [isChatOpen, handleFocusTrap]);

  // Handle send message
  const handleSend = async () => {
    const message = inputValue.trim();
    if (!message || isLoading) return;

    setInputValue('');
    await sendChatMessage(message, settings);
  };

  // Handle key press in input
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle quick action
  const handleQuickAction = async (message: string) => {
    if (isLoading) return;
    await sendChatMessage(message, settings);
  };

  // Handle action execution
  const handleExecuteAction = async (action: ChatAction, messageId: string) => {
    await executeAction(action, messageId);
  };

  // Handle clear chat
  const handleClearChat = () => {
    clearMessages();
    addMessage('assistant', getGreetingMessage());
  };

  return (
    <AnimatePresence>
      {isChatOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          />

          {/* Dialog - Side panel */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-dialog-title"
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[400px] bg-dark-900 border-l border-dark-700 shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-accent-500/20 flex items-center justify-center">
                  <span className="text-lg">🤖</span>
                </div>
                <div>
                  <h2
                    id="chat-dialog-title"
                    className="text-base font-semibold text-dark-100"
                  >
                    AI Assistent
                  </h2>
                  <p className="text-xs text-dark-500">Frag mich alles zur App</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handleClearChat}
                  aria-label="Chat leeren"
                  className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-dark-200 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  ref={closeButtonRef}
                  onClick={handleClose}
                  aria-label="Chat schließen"
                  className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-dark-200 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  onExecuteAction={handleExecuteAction}
                />
              ))}

              {/* Loading indicator */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-dark-700 flex items-center justify-center">
                    <Loader2 size={16} className="text-dark-300 animate-spin" />
                  </div>
                  <div className="bg-dark-800 rounded-2xl rounded-tl-sm px-4 py-2.5">
                    <div className="flex items-center gap-2 text-dark-400 text-sm">
                      <span>Denke nach</span>
                      <span className="animate-pulse">...</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Error display */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick actions */}
            <div className="px-4 py-2 border-t border-dark-800 flex gap-2">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  onClick={() => handleQuickAction(action.message)}
                  disabled={isLoading}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-dark-800 hover:bg-dark-700 rounded-lg text-dark-300 text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <action.icon size={12} />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>

            {/* Input area */}
            <div className="p-4 border-t border-dark-700">
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Nachricht eingeben..."
                  rows={1}
                  disabled={isLoading}
                  className="flex-1 bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-dark-100 placeholder-dark-500 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 disabled:opacity-50"
                  style={{ minHeight: '42px', maxHeight: '120px' }}
                />
                <button
                  onClick={handleSend}
                  disabled={!inputValue.trim() || isLoading}
                  aria-label="Nachricht senden"
                  className="flex-shrink-0 w-10 h-10 bg-accent-500 hover:bg-accent-600 disabled:bg-dark-700 disabled:text-dark-500 rounded-xl flex items-center justify-center text-white transition-colors"
                >
                  <Send size={18} />
                </button>
              </div>

              {/* API key warning */}
              {!settings.apiKey && !settings.ollamaEnabled && (
                <p className="mt-2 text-xs text-yellow-400">
                  Kein API-Key konfiguriert. Bitte in den Einstellungen hinterlegen.
                </p>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
