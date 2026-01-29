/**
 * Context builder for the AI chat assistant.
 * Collects data from all stores and formats it for the AI.
 */

import type { ChatContext } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { useJournalStore } from '@/stores/journalStore';
import { useClipboardStore } from '@/stores/clipboardStore';
import { useStatsStore } from '@/stores/statsStore';
import { useContinuousRecordingStore } from '@/stores/continuousRecordingStore';
import { loadNotes } from './notesStorage';

/**
 * Builds the current app context for the AI assistant.
 * Collects data from all stores and creates a summary.
 * @returns The current app context
 */
export async function buildAppContext(): Promise<ChatContext> {
  const appState = useAppStore.getState();
  const journalState = useJournalStore.getState();
  const clipboardState = useClipboardStore.getState();
  const statsState = useStatsStore.getState();
  const continuousState = useContinuousRecordingStore.getState();

  // Load notes (async from Tauri/localStorage)
  let allNotes: Awaited<ReturnType<typeof loadNotes>> = [];
  try {
    allNotes = await loadNotes();
  } catch {
    // Notes loading failed, continue without notes
  }

  // Get recent history items
  const recentHistory = appState.history.slice(0, 5).map((item) => ({
    mode: item.mode,
    timestamp: item.timestamp,
    preview: item.enrichedText.slice(0, 100),
  }));

  // Get recent journal entries
  const recentJournal = journalState.entries.slice(0, 5).map((entry) => ({
    date: entry.date,
    mood: entry.mood,
    preview: entry.enrichedText.slice(0, 100),
  }));

  // Get recent continuous recording sessions with content
  const recentSessions = continuousState.sessions.slice(0, 3).map((session) => ({
    name: session.name,
    date: new Date(session.createdAt).toLocaleDateString('de-DE'),
    duration: Math.round(session.totalDuration / 60),
    segmentCount: session.segments.length,
    preview: session.fullText ? session.fullText.slice(0, 200) :
             (session.segments.length > 0 ? session.segments.map(s => s.enrichedText).join(' ').slice(0, 200) : '(Noch keine Transkription)'),
    isComplete: session.isComplete,
  }));

  // Get recent notes (sorted by date descending)
  const recentNotes = allNotes
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5)
    .map((note) => ({
      title: note.title,
      date: note.date,
      color: note.color,
      completed: note.completed ?? false,
      preview: note.content.slice(0, 100),
    }));

  const settings = appState.settings;

  return {
    // Data counts
    historyCount: appState.history.length,
    journalCount: journalState.entries.length,
    clipboardCount: clipboardState.items.length,
    sessionsCount: continuousState.sessions.length,
    templateCount: settings.templates.length,
    notesCount: allNotes.length,

    // Statistics
    totalWords: statsState.stats.totalWords,
    totalRecordings: statsState.stats.totalRecordings,
    streakDays: statsState.stats.streakDays,
    mostUsedMode: statsState.getMostUsedMode(),

    // Recent data
    recentHistory,
    recentJournal,
    recentSessions,
    recentNotes,

    // Current state
    currentMode: appState.selectedMode,
    isRecording: appState.isRecording,
    hasResult: Boolean(appState.enrichedResult),

    // Feature settings (enabled/disabled)
    journalEnabled: settings.journalEnabled,
    continuousEnabled: settings.continuousRecordingEnabled,
    clipboardHistoryEnabled: settings.clipboardHistoryEnabled,
    ollamaEnabled: settings.ollamaEnabled,
    multiSpeakerEnabled: settings.multiSpeakerEnabled,
    contextDetectionEnabled: settings.contextDetectionEnabled,
    followUpQuestionsEnabled: settings.followUpQuestionsEnabled,
    autoPasteEnabled: settings.autoPasteEnabled,
    soundsEnabled: settings.soundsEnabled,

    // Configuration
    transcriptionMode: settings.transcriptionMode,
    hasApiKey: Boolean(settings.apiKey),
  };
}

/**
 * Gets detailed data for a specific category.
 * Used when the user asks about specific items.
 * @param category - The data category to get details for
 * @param limit - Maximum number of items to return
 * @returns Detailed data string
 */
export function getDetailedData(
  category: 'history' | 'journal' | 'clipboard' | 'sessions',
  limit: number = 10
): string {
  switch (category) {
    case 'history': {
      const items = useAppStore.getState().history.slice(0, limit);
      if (items.length === 0) return 'Keine History-Einträge vorhanden.';

      return items.map((item, i) => {
        const date = new Date(item.timestamp);
        const dateStr = date.toLocaleDateString('de-DE');
        const timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        return `${i + 1}. [${item.mode}] ${dateStr} ${timeStr}\n   "${item.enrichedText.slice(0, 150)}..."`;
      }).join('\n\n');
    }

    case 'journal': {
      const entries = useJournalStore.getState().entries.slice(0, limit);
      if (entries.length === 0) return 'Keine Journal-Einträge vorhanden.';

      return entries.map((entry, i) => {
        const moodEmoji = entry.mood === 'positive' ? '😊' : entry.mood === 'negative' ? '😔' : '😐';
        const tags = entry.tags.length > 0 ? ` | Tags: ${entry.tags.join(', ')}` : '';
        return `${i + 1}. ${entry.date} ${moodEmoji}${tags}\n   "${entry.enrichedText.slice(0, 150)}..."`;
      }).join('\n\n');
    }

    case 'clipboard': {
      const items = useClipboardStore.getState().items.slice(0, limit);
      if (items.length === 0) return 'Keine Clipboard-Einträge vorhanden.';

      return items.map((item, i) => {
        const date = new Date(item.timestamp);
        const dateStr = date.toLocaleDateString('de-DE');
        const pinned = item.pinned ? ' 📌' : '';
        return `${i + 1}. [${item.mode}] ${dateStr}${pinned}\n   "${item.text.slice(0, 150)}..."`;
      }).join('\n\n');
    }

    case 'sessions': {
      const sessions = useContinuousRecordingStore.getState().sessions.slice(0, limit);
      if (sessions.length === 0) return 'Keine Aufnahme-Sessions vorhanden.';

      return sessions.map((session, i) => {
        const date = new Date(session.createdAt);
        const dateStr = date.toLocaleDateString('de-DE');
        const timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        const duration = Math.round(session.totalDuration / 60);
        const status = session.isComplete ? '✓ Abgeschlossen' : '⏳ Läuft noch';

        // Get the full content from segments or fullText
        const content = session.fullText ||
          session.segments.map(s => s.enrichedText).join('\n\n') ||
          '(Noch keine Transkription)';

        return `### ${i + 1}. "${session.name}"
**Datum:** ${dateStr} ${timeStr}
**Dauer:** ${duration} Minuten
**Segmente:** ${session.segments.length}
**Status:** ${status}

**Inhalt:**
${content.slice(0, 500)}${content.length > 500 ? '...\n(gekürzt)' : ''}`;
      }).join('\n\n---\n\n');
    }

    default:
      return 'Unbekannte Kategorie.';
  }
}

/**
 * Searches across all app data for a query string.
 * @param query - The search query
 * @param target - Which data to search (all, history, journal, clipboard)
 * @returns Search results as formatted string
 */
export async function searchAppData(
  query: string,
  target: 'all' | 'history' | 'journal' | 'clipboard' | 'notes' = 'all'
): Promise<string> {
  const results: string[] = [];
  const queryLower = query.toLowerCase();

  if (target === 'all' || target === 'history') {
    const historyMatches = useAppStore.getState().history.filter(
      (item) =>
        item.originalText.toLowerCase().includes(queryLower) ||
        item.enrichedText.toLowerCase().includes(queryLower)
    );
    if (historyMatches.length > 0) {
      results.push(`**History (${historyMatches.length} Treffer):**`);
      historyMatches.slice(0, 3).forEach((item) => {
        const date = new Date(item.timestamp).toLocaleDateString('de-DE');
        results.push(`- [${item.mode}] ${date}: "${item.enrichedText.slice(0, 80)}..."`);
      });
    }
  }

  if (target === 'all' || target === 'journal') {
    const journalMatches = useJournalStore.getState().entries.filter(
      (entry) =>
        entry.transcript.toLowerCase().includes(queryLower) ||
        entry.enrichedText.toLowerCase().includes(queryLower) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(queryLower))
    );
    if (journalMatches.length > 0) {
      results.push(`**Journal (${journalMatches.length} Treffer):**`);
      journalMatches.slice(0, 3).forEach((entry) => {
        results.push(`- ${entry.date}: "${entry.enrichedText.slice(0, 80)}..."`);
      });
    }
  }

  if (target === 'all' || target === 'clipboard') {
    const clipboardMatches = useClipboardStore.getState().items.filter(
      (item) => item.text.toLowerCase().includes(queryLower)
    );
    if (clipboardMatches.length > 0) {
      results.push(`**Clipboard (${clipboardMatches.length} Treffer):**`);
      clipboardMatches.slice(0, 3).forEach((item) => {
        results.push(`- [${item.mode}]: "${item.text.slice(0, 80)}..."`);
      });
    }
  }

  if (target === 'all' || target === 'notes') {
    try {
      const notes = await loadNotes();
      const notesMatches = notes.filter(
        (note) =>
          note.title.toLowerCase().includes(queryLower) ||
          note.content.toLowerCase().includes(queryLower)
      );
      if (notesMatches.length > 0) {
        results.push(`**Notizen (${notesMatches.length} Treffer):**`);
        notesMatches.slice(0, 3).forEach((note) => {
          const status = note.completed ? '✓' : '○';
          results.push(`- [${status}] ${note.date}: "${note.title}" - "${note.content.slice(0, 80)}..."`);
        });
      }
    } catch {
      // Notes loading failed, skip notes search
    }
  }

  if (results.length === 0) {
    return `Keine Treffer für "${query}" gefunden.`;
  }

  return results.join('\n');
}
