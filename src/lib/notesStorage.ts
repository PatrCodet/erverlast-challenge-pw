import { invoke } from '@tauri-apps/api/core';
import type { Note } from '@/types';

const NOTES_STORE_KEY = 'notes';

// Check if we're running in Tauri
const isTauri = (): boolean => {
  return typeof window !== 'undefined' && '__TAURI__' in window;
};

// Browser storage fallback
const BROWSER_NOTES_STORAGE = 'vol_notes';

/**
 * Load all notes from storage
 */
export async function loadNotes(): Promise<Note[]> {
  if (!isTauri()) {
    const stored = localStorage.getItem(BROWSER_NOTES_STORAGE);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return [];
      }
    }
    return [];
  }

  try {
    const notes = await invoke<Note[]>('get_notes');
    return notes || [];
  } catch {
    return [];
  }
}

/**
 * Save all notes to storage
 */
export async function saveNotes(notes: Note[]): Promise<void> {
  if (!isTauri()) {
    localStorage.setItem(BROWSER_NOTES_STORAGE, JSON.stringify(notes));
    return;
  }

  await invoke('save_notes', { notes });
}

/**
 * Add a new note
 */
export async function addNote(note: Note): Promise<void> {
  const notes = await loadNotes();
  notes.push(note);
  await saveNotes(notes);
}

/**
 * Update an existing note
 */
export async function updateNote(updatedNote: Note): Promise<void> {
  const notes = await loadNotes();
  const index = notes.findIndex((n) => n.id === updatedNote.id);
  if (index !== -1) {
    notes[index] = updatedNote;
    await saveNotes(notes);
  }
}

/**
 * Delete a note
 */
export async function deleteNote(noteId: string): Promise<void> {
  const notes = await loadNotes();
  const filtered = notes.filter((n) => n.id !== noteId);
  await saveNotes(filtered);
}

/**
 * Get notes for a specific date, including incomplete notes from past dates
 */
export async function getNotesForDate(date: string, includeCarryOver = true): Promise<Note[]> {
  const notes = await loadNotes();

  // Get notes for the specific date
  const dateNotes = notes.filter((n) => n.date === date);

  // Get incomplete notes from past dates (carry-over)
  let carryOverNotes: Note[] = [];
  if (includeCarryOver) {
    carryOverNotes = notes.filter((n) =>
      n.date < date && !n.completed
    );
  }

  // Combine and sort
  const allNotes = [...dateNotes, ...carryOverNotes];

  return allNotes.sort((a, b) => {
    // Completed notes go to the bottom
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    // Carry-over notes (older dates) go to the top
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    // Sort by time if available
    if (a.time && b.time) {
      return a.time.localeCompare(b.time);
    }
    return a.createdAt - b.createdAt;
  });
}

/**
 * Check if a note is carried over from a previous date
 */
export function isCarryOverNote(note: Note, currentDate: string): boolean {
  return note.date < currentDate && !note.completed;
}

/**
 * Get notes for a date range (for calendar view)
 */
export async function getNotesInRange(startDate: string, endDate: string): Promise<Note[]> {
  const notes = await loadNotes();
  return notes.filter((n) => n.date >= startDate && n.date <= endDate);
}

/**
 * Generate a unique ID for a note
 */
export function generateNoteId(): string {
  return `note_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Auto-assign a color based on note index
 */
export function getAutoColor(index: number): Note['color'] {
  const colors: Note['color'][] = ['blue', 'green', 'yellow', 'purple', 'orange', 'red'];
  return colors[index % colors.length] ?? 'blue';
}
