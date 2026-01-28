'use client';

import { useState } from 'react';
import { Trash2, Clock, Calendar, Edit2, Check, X, CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Note } from '@/types';
import { NOTE_COLORS } from '@/types';

interface NoteCardProps {
  note: Note;
  onDelete: (id: string) => void;
  onUpdate: (note: Note) => void;
  isCarryOver?: boolean;
}

export function NoteCard({ note, onDelete, onUpdate, isCarryOver = false }: NoteCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(note.title);
  const [editContent, setEditContent] = useState(note.content);

  const colorHex = note.completed
    ? '#10B981'
    : isCarryOver
      ? '#F59E0B' // Orange for carry-over
      : (NOTE_COLORS.find(c => c.id === note.color)?.hex || '#3B82F6');

  const handleSave = () => {
    onUpdate({
      ...note,
      title: editTitle,
      content: editContent,
      updatedAt: Date.now(),
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditTitle(note.title);
    setEditContent(note.content);
    setIsEditing(false);
  };

  const handleToggleComplete = () => {
    onUpdate({
      ...note,
      completed: !note.completed,
      completedAt: !note.completed ? Date.now() : undefined,
      updatedAt: Date.now(),
    });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('de-DE', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={`rounded-lg border overflow-hidden transition-colors ${
        note.completed
          ? 'bg-green-900/20 border-green-700/50'
          : 'bg-dark-800 border-dark-700'
      }`}
      style={{ borderLeftWidth: '4px', borderLeftColor: colorHex }}
    >
      <div className="p-3">
        {/* Header */}
        <div className="flex items-start gap-2 mb-2">
          {/* Checkbox */}
          <button
            onClick={handleToggleComplete}
            className={`mt-0.5 shrink-0 transition-colors ${
              note.completed
                ? 'text-green-400 hover:text-green-300'
                : 'text-dark-500 hover:text-dark-300'
            }`}
            title={note.completed ? 'Als unerledigt markieren' : 'Als erledigt markieren'}
          >
            {note.completed ? (
              <CheckCircle2 size={18} />
            ) : (
              <Circle size={18} />
            )}
          </button>

          {isEditing ? (
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="flex-1 px-2 py-1 bg-dark-700 border border-dark-600 rounded text-sm text-dark-100 focus:outline-none focus:border-accent-500"
              autoFocus
            />
          ) : (
            <h3 className={`flex-1 font-medium text-sm line-clamp-1 ${
              note.completed ? 'text-green-300 line-through' : 'text-dark-100'
            }`}>
              {note.title}
            </h3>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  className="p-1 rounded hover:bg-dark-700 text-green-400 transition-colors"
                  title="Speichern"
                >
                  <Check size={14} />
                </button>
                <button
                  onClick={handleCancel}
                  className="p-1 rounded hover:bg-dark-700 text-dark-400 transition-colors"
                  title="Abbrechen"
                >
                  <X size={14} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-1 rounded hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
                  title="Bearbeiten"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => onDelete(note.id)}
                  className="p-1 rounded hover:bg-dark-700 text-dark-400 hover:text-red-400 transition-colors"
                  title="Löschen"
                >
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        {isEditing ? (
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full px-2 py-1 bg-dark-700 border border-dark-600 rounded text-sm text-dark-200 focus:outline-none focus:border-accent-500 resize-none min-h-[60px] ml-6"
            rows={3}
          />
        ) : (
          <p className={`text-sm line-clamp-3 mb-2 ml-6 ${
            note.completed ? 'text-green-400/70' : 'text-dark-300'
          }`}>
            {note.content}
          </p>
        )}

        {/* Footer with date/time */}
        {!isEditing && (
          <div className={`flex items-center gap-3 text-xs mt-2 pt-2 border-t ml-6 ${
            note.completed
              ? 'text-green-500/70 border-green-700/30'
              : 'text-dark-500 border-dark-700'
          }`}>
            <span className="flex items-center gap-1">
              <Calendar size={12} />
              {formatDate(note.date)}
            </span>
            {note.time && (
              <span className="flex items-center gap-1">
                <Clock size={12} />
                {note.time}
              </span>
            )}
            {note.completed && (
              <span className="text-green-400 ml-auto">Erledigt</span>
            )}
            {isCarryOver && !note.completed && (
              <span className="text-amber-400 ml-auto flex items-center gap-1">
                <ArrowRight size={10} />
                Übertragen
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
