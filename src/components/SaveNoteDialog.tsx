'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, Calendar, Clock, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import type { Note, NoteColor } from '@/types';
import { NOTE_COLORS } from '@/types';
import { addNote, generateNoteId, getAutoColor, loadNotes } from '@/lib/notesStorage';
import { parseNoteDate } from '@/lib/parseNoteDate';

interface SaveNoteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialContent: string;
  apiKey?: string;
}

export function SaveNoteDialog({
  isOpen,
  onClose,
  onSuccess,
  initialContent,
  apiKey,
}: SaveNoteDialogProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [color, setColor] = useState<NoteColor>('blue');
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Parse the initial content when dialog opens
  useEffect(() => {
    if (isOpen && initialContent && apiKey) {
      setIsParsing(true);
      parseNoteDate(initialContent, apiKey)
        .then(async (parsed) => {
          setTitle(parsed.title);
          setContent(parsed.content);
          setDate(parsed.date);
          setTime(parsed.time || '');

          // Auto-assign color based on existing notes count
          const existingNotes = await loadNotes();
          setColor(getAutoColor(existingNotes.length));
        })
        .catch(() => {
          // Fallback
          setTitle(initialContent.slice(0, 50));
          setContent(initialContent);
          setDate(new Date().toISOString().split('T')[0] ?? '');
          setTime('');
        })
        .finally(() => {
          setIsParsing(false);
        });
    } else if (isOpen && initialContent) {
      // No API key, use fallback
      setTitle(initialContent.slice(0, 50));
      setContent(initialContent);
      setDate(new Date().toISOString().split('T')[0] ?? '');
      setTime('');
    }
  }, [isOpen, initialContent, apiKey]);

  const handleSave = async () => {
    if (!title.trim() || !content.trim() || !date) {
      toast.error('Bitte fülle alle Pflichtfelder aus');
      return;
    }

    setIsSaving(true);
    try {
      const note: Note = {
        id: generateNoteId(),
        title: title.trim(),
        content: content.trim(),
        date,
        time: time || undefined,
        color,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await addNote(note);
      toast.success('Notiz gespeichert');
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Failed to save note:', error);
      toast.error('Fehler beim Speichern der Notiz');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-50"
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 z-50 m-auto w-full max-w-md h-fit max-h-[calc(100vh-2rem)] bg-dark-850 rounded-xl border border-dark-700 shadow-xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <h2 className="font-medium text-dark-100">Notiz speichern</h2>
              <button
                onClick={onClose}
                className="p-1 rounded hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              {isParsing ? (
                <div className="flex items-center justify-center py-8 gap-2 text-dark-400">
                  <Loader2 size={20} className="animate-spin" />
                  <span>Analysiere Text...</span>
                </div>
              ) : (
                <>
                  {/* Title */}
                  <div>
                    <label className="block text-xs text-dark-400 mb-1.5">Titel *</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Notiz-Titel"
                      className="w-full px-3 py-2 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 transition-colors"
                    />
                  </div>

                  {/* Content */}
                  <div>
                    <label className="block text-xs text-dark-400 mb-1.5">Inhalt *</label>
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Notiz-Inhalt"
                      rows={4}
                      className="w-full px-3 py-2 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 transition-colors resize-none"
                    />
                  </div>

                  {/* Date & Time */}
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="block text-xs text-dark-400 mb-1.5 flex items-center gap-1">
                        <Calendar size={12} />
                        Datum *
                      </label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-2 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 focus:outline-none focus:border-accent-500 transition-colors"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-dark-400 mb-1.5 flex items-center gap-1">
                        <Clock size={12} />
                        Uhrzeit
                      </label>
                      <input
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full px-3 py-2 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 focus:outline-none focus:border-accent-500 transition-colors"
                      />
                    </div>
                  </div>

                  {/* Color */}
                  <div>
                    <label className="block text-xs text-dark-400 mb-1.5">Farbe</label>
                    <div className="flex gap-2">
                      {NOTE_COLORS.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => setColor(c.id)}
                          className={`w-8 h-8 rounded-full transition-transform ${
                            color === c.id ? 'ring-2 ring-offset-2 ring-offset-dark-850 ring-white scale-110' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 px-4 py-3 border-t border-dark-700 bg-dark-800/50">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-dark-300 hover:text-dark-100 transition-colors"
              >
                Abbrechen
              </button>
              <button
                onClick={handleSave}
                disabled={isParsing || isSaving || !title.trim() || !date}
                className="flex items-center gap-2 px-4 py-2 bg-accent-500 hover:bg-accent-600 disabled:bg-dark-600 disabled:text-dark-400 text-white text-sm rounded-lg transition-colors disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Speichern
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
