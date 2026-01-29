/**
 * AI Chat Service
 * Handles message sending, action parsing, and action execution.
 */

import type { ChatAction, ChatMessage, Settings } from '@/types';
import { useChatStore } from '@/stores/chatStore';
import { useAppStore } from '@/stores/appStore';
import { useJournalStore } from '@/stores/journalStore';
import { useStatsStore } from '@/stores/statsStore';
import { generateChatResponse } from './gemini';
import { getOllamaClient } from './ollama';
import { buildAppContext, searchAppData } from './chatContext';
import { CHAT_SYSTEM_PROMPT, formatContext } from './chatPrompts';
import { logError } from './errorHandler';
import { saveSettings as saveTauriSettings, setAlwaysOnTop, showWidget, hideWidget } from './tauri';

/**
 * Regex to extract action JSON from AI response.
 * Matches ```action { ... } ``` blocks.
 */
const ACTION_REGEX = /```action\s*(\{[\s\S]*?\})\s*```/;

/**
 * Valid action types that can be executed.
 */
const VALID_ACTION_TYPES = ['open_panel', 'show_item', 'search', 'explain', 'change_setting'] as const;

/**
 * Valid panel targets for open_panel action.
 */
const VALID_PANELS = ['history', 'journal', 'continuous', 'settings', 'stats', 'notes'] as const;

/**
 * Valid settings that can be changed via chat.
 * Maps setting names to their type for validation.
 * Excludes sensitive settings like API keys.
 */
const CHANGEABLE_SETTINGS: Record<string, 'boolean' | 'string' | 'number'> = {
  // Boolean toggles
  journalEnabled: 'boolean',
  continuousRecordingEnabled: 'boolean',
  clipboardHistoryEnabled: 'boolean',
  autoPasteEnabled: 'boolean',
  soundsEnabled: 'boolean',
  alwaysOnTop: 'boolean',
  contextDetectionEnabled: 'boolean',
  followUpQuestionsEnabled: 'boolean',
  multiSpeakerEnabled: 'boolean',
  ollamaEnabled: 'boolean',
  ollamaFallbackToGemini: 'boolean',
  floatingWidgetEnabled: 'boolean',
  enrichmentCacheEnabled: 'boolean',
  // String settings
  transcriptionMode: 'string',
  selectedMode: 'string',
  theme: 'string',
  ollamaModel: 'string',
  ollamaEndpoint: 'string',
  whisperModel: 'string',
  translateTargetLanguage: 'string',
  // Number settings
  clipboardHistorySize: 'number',
  continuousSegmentDuration: 'number',
  enrichmentCacheTTL: 'number',
};

/**
 * Human-readable names for settings (German)
 */
const SETTING_LABELS: Record<string, string> = {
  journalEnabled: 'Journal',
  continuousRecordingEnabled: 'Continuous Recording',
  clipboardHistoryEnabled: 'Clipboard History',
  autoPasteEnabled: 'Auto-Paste',
  soundsEnabled: 'Sounds',
  alwaysOnTop: 'Always on Top',
  contextDetectionEnabled: 'Context Detection',
  followUpQuestionsEnabled: 'Follow-up Questions',
  multiSpeakerEnabled: 'Multi-Speaker Erkennung',
  ollamaEnabled: 'Ollama/Lokale LLMs',
  ollamaFallbackToGemini: 'Ollama Fallback zu Gemini',
  floatingWidgetEnabled: 'Floating Widget',
  enrichmentCacheEnabled: 'Enrichment Cache',
  transcriptionMode: 'Transkriptionsmodus',
  selectedMode: 'Aktiver Modus',
  theme: 'Theme',
  ollamaModel: 'Ollama Modell',
  ollamaEndpoint: 'Ollama Endpoint',
  whisperModel: 'Whisper Modell',
  translateTargetLanguage: 'Translate Zielsprache',
  clipboardHistorySize: 'Clipboard History Größe',
  continuousSegmentDuration: 'Segment-Dauer (Sekunden)',
  enrichmentCacheTTL: 'Cache TTL (Tage)',
};

/**
 * Sends a chat message and gets a response from the AI.
 * @param userMessage - The user's message
 * @param settings - Current app settings
 * @returns The assistant's response message
 */
export async function sendChatMessage(
  userMessage: string,
  settings: Settings
): Promise<ChatMessage> {
  const chatStore = useChatStore.getState();

  // Get recent chat history BEFORE adding new message to avoid duplication
  const previousMessages = chatStore.getRecentMessages(14);

  // Add user message to store
  chatStore.addMessage('user', userMessage);
  chatStore.setIsLoading(true);
  chatStore.setError(null);

  try {
    // Build context
    const appContext = await buildAppContext();
    const contextStr = formatContext(appContext);

    // Build full system prompt with context
    // Note: Chat history is sent via Gemini's native chat history feature, not in system prompt
    const fullSystemPrompt = `${CHAT_SYSTEM_PROMPT}

---

${contextStr}
`;

    // Prepare messages for API - include previous messages plus the new one
    const apiMessages = previousMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // Add the new user message
    apiMessages.push({ role: 'user' as const, content: userMessage });

    // Log context for debugging
    console.log('[AIChatService] Sending message:', {
      messageCount: apiMessages.length,
      systemPromptLength: fullSystemPrompt.length,
      lastMessage: userMessage,
      previousMessagesCount: previousMessages.length,
      provider: settings.ollamaEnabled ? 'ollama' : 'gemini',
    });

    // Generate response based on provider
    let response: string;

    if (settings.ollamaEnabled) {
      const client = getOllamaClient(settings.ollamaEndpoint, settings.ollamaModel);

      try {
        const isAvailable = await client.isAvailable();
        if (isAvailable) {
          response = await client.chat(apiMessages, fullSystemPrompt);
        } else if (settings.ollamaFallbackToGemini && settings.apiKey) {
          // Fallback to Gemini
          response = await generateChatResponse(apiMessages, fullSystemPrompt, settings.apiKey);
        } else {
          throw new Error('Ollama ist nicht verfügbar und kein Fallback konfiguriert.');
        }
      } catch (error) {
        if (settings.ollamaFallbackToGemini && settings.apiKey) {
          response = await generateChatResponse(apiMessages, fullSystemPrompt, settings.apiKey);
        } else {
          throw error;
        }
      }
    } else {
      if (!settings.apiKey) {
        throw new Error('Kein API-Key konfiguriert. Bitte konfiguriere einen Gemini API-Key in den Einstellungen.');
      }
      response = await generateChatResponse(apiMessages, fullSystemPrompt, settings.apiKey);
    }

    // Log response for debugging
    const hasActionBlock = ACTION_REGEX.test(response);
    console.log('[AIChatService] AI Response:', {
      responseLength: response.length,
      hasActionBlock,
      responsePreview: response.slice(0, 300),
      fullResponse: response, // Log full response for debugging
    });

    // Parse action from response
    const action = parseAction(response);

    // Clean response text (remove action block for display)
    const cleanContent = response.replace(ACTION_REGEX, '').trim();

    // Add assistant message
    const assistantMessage = chatStore.addMessage('assistant', cleanContent, action);

    chatStore.setIsLoading(false);
    return assistantMessage;
  } catch (error) {
    logError('AIChatService', error);
    const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
    chatStore.setError(errorMessage);
    chatStore.setIsLoading(false);

    // Add error as assistant message
    return chatStore.addMessage(
      'assistant',
      `Es tut mir leid, es ist ein Fehler aufgetreten: ${errorMessage}`
    );
  }
}

/**
 * Parses an action from the AI response.
 * @param response - The raw AI response
 * @returns Parsed action or undefined if no action found
 */
export function parseAction(response: string): ChatAction | undefined {
  const match = response.match(ACTION_REGEX);
  if (!match || !match[1]) {
    return undefined;
  }

  try {
    const actionData = JSON.parse(match[1]);

    // Validate action type
    if (!actionData.type || !VALID_ACTION_TYPES.includes(actionData.type)) {
      console.warn('[AIChatService] Invalid action type:', actionData.type);
      return undefined;
    }

    return {
      type: actionData.type,
      target: actionData.target,
      params: actionData.params,
      executed: false,
    };
  } catch (error) {
    console.warn('[AIChatService] Failed to parse action JSON:', error);
    return undefined;
  }
}

/**
 * Executes a chat action in the app.
 * @param action - The action to execute
 * @param messageId - The message ID containing the action
 * @returns Result message or undefined
 */
export async function executeAction(action: ChatAction, messageId: string): Promise<string | undefined> {
  const chatStore = useChatStore.getState();
  const appStore = useAppStore.getState();
  const journalStore = useJournalStore.getState();
  const statsStore = useStatsStore.getState();

  try {
    switch (action.type) {
      case 'open_panel': {
        const target = action.target as (typeof VALID_PANELS)[number];
        if (!VALID_PANELS.includes(target)) {
          return `Unbekanntes Panel: ${action.target}`;
        }

        // Close the chat dialog first so the opened panel is visible
        appStore.setIsChatOpen(false);

        switch (target) {
          case 'history':
            appStore.setIsHistoryOpen(true);
            break;
          case 'journal':
            journalStore.setIsOpen(true);
            break;
          case 'continuous':
            appStore.setIsContinuousOpen(true);
            break;
          case 'settings':
            appStore.setIsSettingsOpen(true);
            break;
          case 'stats':
            statsStore.setIsOpen(true);
            break;
          case 'notes':
            appStore.setIsNotesOpen(true);
            break;
        }

        chatStore.markActionExecuted(messageId);
        return undefined;
      }

      case 'show_item': {
        const target = action.target;
        const params = action.params || {};

        // Close the chat dialog first so the opened panel is visible
        appStore.setIsChatOpen(false);

        if (target === 'journal') {
          journalStore.setIsOpen(true);

          // If a specific date is requested
          if (params.date) {
            const dateStr = resolveDateString(params.date as string);
            const entries = journalStore.getEntriesByDate(dateStr);
            if (entries.length > 0 && entries[0]) {
              journalStore.setSelectedEntry(entries[0]);
            }
          }
        } else if (target === 'history') {
          appStore.setIsHistoryOpen(true);

          // If a specific ID is provided
          if (params.id) {
            const item = appStore.history.find((h) => h.id === params.id);
            if (item) {
              appStore.loadHistoryItem(item);
            }
          }
        }

        chatStore.markActionExecuted(messageId);
        return undefined;
      }

      case 'search': {
        const query = (action.params?.query as string) || '';
        const target = (action.target as 'all' | 'history' | 'journal' | 'clipboard' | 'notes') || 'all';

        const results = await searchAppData(query, target);
        chatStore.markActionExecuted(messageId);

        // Add search results as a follow-up message
        chatStore.addMessage('assistant', `**Suchergebnisse für "${query}":**\n\n${results}`);
        return results;
      }

      case 'explain': {
        // Explanation is already in the message content, just mark as executed
        chatStore.markActionExecuted(messageId);
        return undefined;
      }

      case 'change_setting': {
        const settingName = action.target;
        const newValue = action.params?.value;

        // Validate setting name
        if (!settingName || !(settingName in CHANGEABLE_SETTINGS)) {
          return `Unbekannte oder nicht änderbare Einstellung: ${settingName}`;
        }

        const expectedType = CHANGEABLE_SETTINGS[settingName];
        const label = SETTING_LABELS[settingName] || settingName;

        // Validate and convert value
        let finalValue: boolean | string | number;

        if (expectedType === 'boolean') {
          // Accept various boolean representations
          if (typeof newValue === 'boolean') {
            finalValue = newValue;
          } else if (typeof newValue === 'string') {
            const lower = newValue.toLowerCase();
            if (['true', 'an', 'ein', 'aktivieren', 'aktiviert', 'ja', 'yes', 'on', '1'].includes(lower)) {
              finalValue = true;
            } else if (['false', 'aus', 'deaktivieren', 'deaktiviert', 'nein', 'no', 'off', '0'].includes(lower)) {
              finalValue = false;
            } else {
              return `Ungültiger Wert für ${label}: "${newValue}". Erwartet: an/aus, true/false, ja/nein`;
            }
          } else {
            return `Ungültiger Wert für ${label}. Erwartet: an/aus, true/false`;
          }
        } else if (expectedType === 'string') {
          if (typeof newValue !== 'string') {
            return `Ungültiger Wert für ${label}. Erwartet: Text`;
          }
          finalValue = newValue;
        } else if (expectedType === 'number') {
          const num = Number(newValue);
          if (isNaN(num)) {
            return `Ungültiger Wert für ${label}. Erwartet: Zahl`;
          }
          finalValue = num;
        } else {
          return `Unbekannter Einstellungstyp für ${settingName}`;
        }

        // Apply the setting change to state
        const currentSettings = appStore.settings;
        const newSettings = { ...currentSettings, [settingName]: finalValue, apiKey: '' };
        appStore.updateSettings({ [settingName]: finalValue });

        // Persist to Tauri store
        saveTauriSettings(newSettings).catch((err) => {
          logError('AIChatService', err, { action: 'save-settings' });
        });

        // Apply system-level settings immediately
        if (settingName === 'alwaysOnTop') {
          setAlwaysOnTop(finalValue as boolean).catch((err) => {
            logError('AIChatService', err, { action: 'set-always-on-top' });
          });
        }

        // Handle floating widget toggle
        if (settingName === 'floatingWidgetEnabled') {
          const widgetPos = currentSettings.floatingWidgetPosition || { x: 100, y: 100 };
          if (finalValue) {
            showWidget(widgetPos.x, widgetPos.y).catch((err) => {
              logError('AIChatService', err, { action: 'show-widget' });
            });
          } else {
            hideWidget().catch((err) => {
              logError('AIChatService', err, { action: 'hide-widget' });
            });
          }
        }

        chatStore.markActionExecuted(messageId);

        // Generate confirmation message
        const valueStr = typeof finalValue === 'boolean'
          ? (finalValue ? 'aktiviert' : 'deaktiviert')
          : String(finalValue);

        chatStore.addMessage('assistant', `✅ **${label}** wurde auf **${valueStr}** gesetzt.`);
        return undefined;
      }

      default:
        return `Unbekannte Aktion: ${action.type}`;
    }
  } catch (error) {
    logError('AIChatService', error, { action: action.type });
    return `Fehler beim Ausführen der Aktion: ${error instanceof Error ? error.message : 'Unbekannt'}`;
  }
}

/**
 * Resolves date strings like "heute", "gestern" to ISO date format.
 * @param dateStr - The date string to resolve
 * @returns ISO date string (YYYY-MM-DD)
 */
function resolveDateString(dateStr: string): string {
  const lower = dateStr.toLowerCase();
  const today = new Date();

  if (lower === 'heute' || lower === 'today') {
    return formatDate(today);
  }

  if (lower === 'gestern' || lower === 'yesterday') {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return formatDate(yesterday);
  }

  // Try to parse as ISO date
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }

  // Try to parse German date format (DD.MM.YYYY)
  const germanMatch = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (germanMatch) {
    const [, day, month, year] = germanMatch;
    return `${year}-${month?.padStart(2, '0')}-${day?.padStart(2, '0')}`;
  }

  // Default to today
  return formatDate(today);
}

/**
 * Formats a Date object to ISO date string.
 * @param date - The date to format
 * @returns ISO date string (YYYY-MM-DD)
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Gets the initial greeting message for the chat.
 * @returns Greeting message content
 */
export function getGreetingMessage(): string {
  const hour = new Date().getHours();
  let greeting = 'Hallo';

  if (hour < 12) {
    greeting = 'Guten Morgen';
  } else if (hour < 18) {
    greeting = 'Guten Tag';
  } else {
    greeting = 'Guten Abend';
  }

  return `${greeting}! Ich bin dein AI-Assistent für Vision of Language. Wie kann ich dir helfen?

**Hier sind einige Dinge, die ich für dich tun kann:**
- Fragen zur App beantworten
- Deine History, Journal oder Stats öffnen
- Nach Inhalten in deinen Daten suchen
- **Einstellungen für dich ändern** (z.B. "Aktiviere das Journal")
- Den Modus wechseln (z.B. "Stelle auf Email-Modus")
- Tipps zur effektiven Nutzung geben

Frag einfach drauf los!`;
}
