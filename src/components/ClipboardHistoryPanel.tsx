'use client';

import { useEffect } from 'react';
import { X, Pin, PinOff, Trash2, Copy, ClipboardList, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useClipboardStore } from '@/stores/clipboardStore';
import { useAppStore } from '@/stores/appStore';
import { copyToClipboard, autoPaste } from '@/lib/tauri';
import { ENRICHMENT_MODES } from '@/types';
import { formatDistanceToNow } from 'date-fns';

export function ClipboardHistoryPanel() {
  const { items, isOpen, setIsOpen, removeItem, togglePin, clearUnpinned, loadFromStorage } =
    useClipboardStore();
  const { settings } = useAppStore();

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const handleCopy = async (text: string) => {
    try {
      await copyToClipboard(text);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handlePaste = async (text: string) => {
    try {
      if (settings.autoPasteEnabled) {
        await autoPaste(text);
        toast.success('Pasted to active window');
      } else {
        await copyToClipboard(text);
        toast.success('Copied to clipboard');
      }
      setIsOpen(false);
    } catch {
      toast.error('Failed to paste');
    }
  };

  const getModeLabel = (modeId: string) => {
    const mode = ENRICHMENT_MODES.find((m) => m.id === modeId);
    return mode?.label || modeId;
  };

  const sortedItems = [...items].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return b.timestamp - a.timestamp;
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="clipboard-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Panel */}
          <motion.div
            key="clipboard-panel"
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="fixed right-0 top-0 bottom-0 w-80 bg-dark-800 border-l border-dark-600 shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <ClipboardList size={18} className="text-accent-400" />
                <h2 className="text-lg font-semibold text-dark-100">
                  Clipboard History
                </h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {sortedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-dark-500 p-4">
                  <ClipboardList size={48} className="mb-3 opacity-50" />
                  <p className="text-sm text-center">No clipboard history yet</p>
                  <p className="text-xs text-center mt-1 opacity-75">
                    Enriched results will appear here
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-dark-700">
                  {sortedItems.map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-3 hover:bg-dark-700/50 transition-colors ${
                        item.pinned ? 'bg-accent-500/5' : ''
                      }`}
                    >
                      {/* Item header */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-dark-500 w-5">
                            {index + 1}
                          </span>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-dark-700 text-dark-300">
                            {getModeLabel(item.mode)}
                          </span>
                          {item.pinned && (
                            <Pin size={12} className="text-accent-400" />
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => togglePin(item.id)}
                            className="p-1 rounded hover:bg-dark-600 text-dark-400 hover:text-dark-200 transition-colors"
                            title={item.pinned ? 'Unpin' : 'Pin'}
                          >
                            {item.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                          </button>
                          <button
                            onClick={() => handleCopy(item.text)}
                            className="p-1 rounded hover:bg-dark-600 text-dark-400 hover:text-dark-200 transition-colors"
                            title="Copy"
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="p-1 rounded hover:bg-dark-600 text-dark-400 hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Item content - clickable to paste */}
                      <button
                        onClick={() => handlePaste(item.text)}
                        className="w-full text-left"
                      >
                        <p className="text-sm text-dark-200 line-clamp-3 whitespace-pre-wrap">
                          {item.text}
                        </p>
                      </button>

                      {/* Timestamp */}
                      <div className="flex items-center gap-1 mt-2 text-xs text-dark-500">
                        <Clock size={10} />
                        <span>
                          {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {sortedItems.length > 0 && (
              <div className="px-4 py-3 border-t border-dark-700">
                <button
                  onClick={clearUnpinned}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-dark-400 hover:text-dark-200 hover:bg-dark-700 rounded-lg transition-colors"
                >
                  <Trash2 size={14} />
                  Clear Unpinned Items
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
