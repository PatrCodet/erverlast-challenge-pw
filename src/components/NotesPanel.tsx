'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import type { Note } from '@/types';
import { loadNotes, deleteNote, updateNote, getNotesForDate, isCarryOverNote } from '@/lib/notesStorage';
import { NoteCard } from './NoteCard';

interface NotesPanelProps {
  onAddNote?: () => void;
  embedded?: boolean;
}

export function NotesPanel({ onAddNote, embedded = false }: NotesPanelProps) {
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0] ?? '';
  });
  const [notes, setNotes] = useState<Note[]>([]);
  const [allNotes, setAllNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load all notes and filter for selected date
  const refreshNotes = useCallback(async () => {
    setIsLoading(true);
    try {
      const all = await loadNotes();
      setAllNotes(all);
      const filtered = await getNotesForDate(selectedDate);
      setNotes(filtered);
    } catch (error) {
      console.error('Failed to load notes:', error);
      toast.error('Fehler beim Laden der Notizen');
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    refreshNotes();
  }, [refreshNotes]);

  // Navigate days
  const navigateDay = (direction: 'prev' | 'next') => {
    const current = new Date(selectedDate + 'T00:00:00');
    current.setDate(current.getDate() + (direction === 'next' ? 1 : -1));
    setSelectedDate(current.toISOString().split('T')[0] ?? '');
  };

  const goToToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0] ?? '');
  };

  // Format date for display
  const formatDisplayDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isToday = date.toDateString() === today.toDateString();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow = date.toDateString() === tomorrow.toDateString();

    let prefix = '';
    if (isToday) prefix = 'Heute, ';
    else if (isYesterday) prefix = 'Gestern, ';
    else if (isTomorrow) prefix = 'Morgen, ';

    return prefix + date.toLocaleDateString('de-DE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await deleteNote(noteId);
      toast.success('Notiz gelöscht');
      refreshNotes();
    } catch (error) {
      console.error('Failed to delete note:', error);
      toast.error('Fehler beim Löschen');
    }
  };

  const handleUpdateNote = async (updatedNote: Note) => {
    try {
      await updateNote(updatedNote);
      toast.success('Notiz aktualisiert');
      refreshNotes();
    } catch (error) {
      console.error('Failed to update note:', error);
      toast.error('Fehler beim Aktualisieren');
    }
  };

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  return (
    <div className={`flex flex-col h-full overflow-hidden ${embedded ? 'bg-transparent' : 'bg-dark-850 rounded-xl border border-dark-700'}`}>
      {/* Header with date navigation */}
      <div className="px-4 py-3 border-b border-dark-700 bg-dark-800/50">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-accent-400" />
            <span className="text-xs font-medium text-dark-400 uppercase tracking-wide">
              Notizen
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={refreshNotes}
              className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              title="Aktualisieren"
            >
              <RefreshCw size={14} />
            </button>
            {onAddNote && (
              <button
                onClick={onAddNote}
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
                title="Neue Notiz"
              >
                <Plus size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Date Navigation */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => navigateDay('prev')}
            className="p-2 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors shrink-0"
            title="Vorheriger Tag"
            type="button"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            onClick={goToToday}
            type="button"
            className={`flex-1 text-center py-1.5 rounded-lg transition-colors min-w-0 ${
              isToday ? 'text-dark-100' : 'text-dark-300 hover:text-dark-100 hover:bg-dark-700'
            }`}
          >
            <span className="text-sm font-medium truncate block">{formatDisplayDate(selectedDate)}</span>
          </button>

          <button
            onClick={() => navigateDay('next')}
            className="p-2 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors shrink-0"
            title="Nächster Tag"
            type="button"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Week view - shows 7 days centered on selected date */}
        <div className="flex gap-1 mt-2 justify-between">
          {Array.from({ length: 7 }, (_, i) => {
            const centerDate = new Date(selectedDate + 'T00:00:00');
            const dayOffset = i - 3; // -3 to +3 days from selected
            const date = new Date(centerDate);
            date.setDate(date.getDate() + dayOffset);
            const dateStr = date.toISOString().split('T')[0] ?? '';
            const isSelected = dateStr === selectedDate;
            const hasNotes = allNotes.some(n => n.date === dateStr);
            const todayStr = new Date().toISOString().split('T')[0];
            const isToday = dateStr === todayStr;

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                type="button"
                className={`flex-1 flex flex-col items-center py-1 rounded text-xs transition-colors relative ${
                  isSelected
                    ? 'bg-accent-500 text-white'
                    : isToday
                      ? 'bg-dark-600 text-dark-100'
                      : 'bg-dark-700/50 text-dark-400 hover:bg-dark-600 hover:text-dark-200'
                }`}
              >
                <span className="text-[10px] uppercase">
                  {date.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}
                </span>
                <span className="font-medium">{date.getDate()}</span>
                {hasNotes && !isSelected && (
                  <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-accent-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-dark-400">
            <RefreshCw size={20} className="animate-spin" />
          </div>
        ) : notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-dark-500">
            <Calendar size={32} className="mb-2 opacity-50" />
            <p className="text-sm">Keine Notizen für diesen Tag</p>
            {onAddNote && (
              <button
                onClick={onAddNote}
                className="mt-3 flex items-center gap-1 px-3 py-1.5 text-xs bg-dark-700 hover:bg-dark-600 rounded-lg text-dark-300 transition-colors"
              >
                <Plus size={14} />
                Notiz hinzufügen
              </button>
            )}
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onDelete={handleDeleteNote}
                onUpdate={handleUpdateNote}
                isCarryOver={isCarryOverNote(note, selectedDate)}
              />
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Footer with stats */}
      <div className="px-4 py-2 border-t border-dark-700 bg-dark-800/30">
        <div className="flex items-center justify-between text-xs text-dark-500">
          <span>{notes.length} Notiz{notes.length !== 1 ? 'en' : ''} am {new Date(selectedDate + 'T00:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}</span>
          <span>{allNotes.length} gesamt</span>
        </div>
      </div>
    </div>
  );
}
