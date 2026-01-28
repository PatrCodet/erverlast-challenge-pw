'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import { User, Bot, Play, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import type { ChatMessage as ChatMessageType, ChatAction } from '@/types';

interface ChatMessageProps {
  message: ChatMessageType;
  onExecuteAction?: (action: ChatAction, messageId: string) => void;
}

/**
 * Renders a single chat message with appropriate styling for user/assistant.
 * Supports markdown rendering and action buttons.
 */
export const ChatMessage = memo(function ChatMessage({
  message,
  onExecuteAction,
}: ChatMessageProps) {
  const isUser = message.role === 'user';
  const hasAction = message.action && !message.action.executed;
  const actionExecuted = message.action?.executed;

  const handleExecuteAction = () => {
    if (message.action && onExecuteAction) {
      onExecuteAction(message.action, message.id);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
    >
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser
            ? 'bg-accent-500/20 text-accent-400'
            : 'bg-dark-700 text-dark-300'
        }`}
      >
        {isUser ? (
          <User size={16} aria-hidden="true" />
        ) : (
          <Bot size={16} aria-hidden="true" />
        )}
      </div>

      {/* Message content */}
      <div
        className={`flex-1 max-w-[85%] ${isUser ? 'text-right' : 'text-left'}`}
      >
        <div
          className={`inline-block px-4 py-2.5 rounded-2xl ${
            isUser
              ? 'bg-accent-500 text-white rounded-tr-sm'
              : 'bg-dark-800 text-dark-200 rounded-tl-sm'
          }`}
        >
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="text-sm prose prose-invert prose-sm max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
              <ReactMarkdown
                components={{
                  // Style links
                  a: ({ ...props }) => (
                    <a
                      className="text-accent-400 hover:text-accent-300 underline"
                      {...props}
                    />
                  ),
                  // Style code blocks
                  code: ({ className, children, ...props }) => {
                    const isInline = !className;
                    if (isInline) {
                      return (
                        <code
                          className="bg-dark-700 px-1.5 py-0.5 rounded text-accent-400 text-xs"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    }
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                  // Style lists
                  ul: ({ ...props }) => (
                    <ul className="list-disc list-inside space-y-1 my-2" {...props} />
                  ),
                  ol: ({ ...props }) => (
                    <ol className="list-decimal list-inside space-y-1 my-2" {...props} />
                  ),
                  // Style paragraphs
                  p: ({ ...props }) => (
                    <p className="my-1.5 leading-relaxed" {...props} />
                  ),
                  // Style bold text
                  strong: ({ ...props }) => (
                    <strong className="font-semibold text-dark-100" {...props} />
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Action button */}
        {hasAction && message.action && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={handleExecuteAction}
            className="mt-2 flex items-center gap-2 px-3 py-1.5 bg-accent-500/10 hover:bg-accent-500/20 border border-accent-500/30 rounded-lg text-accent-400 text-sm transition-colors"
          >
            <Play size={14} aria-hidden="true" />
            <span>{getActionLabel(message.action)}</span>
          </motion.button>
        )}

        {/* Executed action indicator */}
        {actionExecuted && message.action && (
          <div className="mt-2 flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm">
            <Check size={14} aria-hidden="true" />
            <span>{getActionLabel(message.action)} - Ausgeführt</span>
          </div>
        )}

        {/* Timestamp */}
        <p
          className={`text-xs text-dark-500 mt-1 ${
            isUser ? 'text-right' : 'text-left'
          }`}
        >
          {formatTime(message.timestamp)}
        </p>
      </div>
    </motion.div>
  );
});

/**
 * Gets a human-readable label for an action.
 * @param action - The chat action
 * @returns Label string
 */
function getActionLabel(action: ChatAction): string {
  switch (action.type) {
    case 'open_panel':
      const panelNames: Record<string, string> = {
        history: 'History öffnen',
        journal: 'Journal öffnen',
        continuous: 'Continuous Recording öffnen',
        settings: 'Einstellungen öffnen',
        stats: 'Statistiken öffnen',
      };
      return panelNames[action.target || ''] || 'Panel öffnen';

    case 'show_item':
      return `${action.target === 'journal' ? 'Journal-Eintrag' : 'History-Item'} anzeigen`;

    case 'search':
      return `Nach "${action.params?.query || ''}" suchen`;

    case 'explain':
      return 'Erklärung anzeigen';

    case 'change_setting':
      const settingNames: Record<string, string> = {
        journalEnabled: 'Journal',
        continuousRecordingEnabled: 'Continuous Recording',
        clipboardHistoryEnabled: 'Clipboard History',
        autoPasteEnabled: 'Auto-Paste',
        soundsEnabled: 'Sounds',
        alwaysOnTop: 'Always on Top',
        contextDetectionEnabled: 'Context Detection',
        followUpQuestionsEnabled: 'Follow-up Questions',
        multiSpeakerEnabled: 'Multi-Speaker',
        ollamaEnabled: 'Ollama',
        selectedMode: 'Modus',
        theme: 'Theme',
      };
      const settingLabel = settingNames[action.target || ''] || action.target || 'Einstellung';
      const value = action.params?.value;
      const valueStr = typeof value === 'boolean' ? (value ? 'aktivieren' : 'deaktivieren') : `auf "${value}" setzen`;
      return `${settingLabel} ${valueStr}`;

    default:
      return 'Aktion ausführen';
  }
}

/**
 * Formats a timestamp to a readable time string.
 * @param timestamp - Unix timestamp in milliseconds
 * @returns Formatted time string
 */
function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
