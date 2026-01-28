'use client';

import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { useChatStore } from '@/stores/chatStore';

/**
 * Floating button to open the AI Chat dialog.
 * Positioned above the HelpButton.
 */
export function AIChatButton() {
  const { isChatOpen, setIsChatOpen } = useAppStore();
  const { messages } = useChatStore();

  // Count unread messages (assistant messages after last user message)
  const unreadCount = (() => {
    if (messages.length === 0) return 0;

    // Find the index of the last user message
    let lastUserIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user') {
        lastUserIndex = i;
        break;
      }
    }

    // Count assistant messages after the last user message
    if (lastUserIndex === -1) {
      // No user messages, all assistant messages are "unread"
      return messages.filter((m) => m.role === 'assistant').length;
    }

    // Count assistant messages after the last user message
    return messages.slice(lastUserIndex + 1).filter((m) => m.role === 'assistant').length;
  })();

  const handleClick = () => {
    setIsChatOpen(!isChatOpen);
  };

  return (
    <motion.button
      onClick={handleClick}
      aria-label={isChatOpen ? 'Chat schließen' : 'Chat öffnen'}
      aria-expanded={isChatOpen}
      data-tour="ai-chat-button"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.3, type: 'spring', stiffness: 260, damping: 20 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      className={`fixed bottom-20 right-4 w-12 h-12 rounded-full shadow-lg flex items-center justify-center z-40 transition-colors ${
        isChatOpen
          ? 'bg-accent-500 text-white'
          : 'bg-dark-800 hover:bg-dark-700 text-dark-300 hover:text-dark-100 border border-dark-700'
      }`}
    >
      <MessageCircle size={22} />

      {/* Unread badge */}
      {unreadCount > 0 && !isChatOpen && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1 -right-1 w-5 h-5 bg-accent-500 text-white text-xs font-medium rounded-full flex items-center justify-center"
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </motion.span>
      )}

      {/* Pulse animation when chat is closed and has greeting */}
      {!isChatOpen && messages.length === 0 && (
        <motion.span
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="absolute inset-0 rounded-full bg-accent-500"
        />
      )}
    </motion.button>
  );
}
