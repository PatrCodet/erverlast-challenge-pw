import { GoogleGenerativeAI } from '@google/generative-ai';
import { getPromptForMode, getUserPrompt } from './prompts';
import type { EnrichmentMode, Template } from '@/types';
import { generatePromptFromTemplate } from './templates';
import { validateAudioBlob, validateApiKey } from './validation';
import { logError } from './errorHandler';
import { API_TIMEOUT_MS } from './constants';

/**
 * Wrap a promise with a timeout
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, operation: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout>;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`${operation} timed out after ${timeoutMs / 1000} seconds`)),
      timeoutMs
    );
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutId);
  });
}

/**
 * Transcribe audio using Gemini 2.0 Flash
 */
export async function transcribeAudio(
  audioBlob: Blob,
  apiKey: string
): Promise<{ text: string; language: string }> {
  // Validate inputs using centralized validation
  validateApiKey(apiKey);
  validateAudioBlob(audioBlob);

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  // Convert Blob to base64
  const arrayBuffer = await audioBlob.arrayBuffer();
  const base64Audio = btoa(
    new Uint8Array(arrayBuffer).reduce(
      (data, byte) => data + String.fromCharCode(byte),
      ''
    )
  );

  // Determine MIME type
  let mimeType = audioBlob.type;
  if (!mimeType || mimeType === 'audio/webm') {
    mimeType = 'audio/webm';
  }

  const result = await withTimeout(
    model.generateContent([
      {
        inlineData: {
          mimeType: mimeType,
          data: base64Audio,
        },
      },
      {
        text: `Transcribe this audio exactly as spoken. Output ONLY the transcription text, nothing else. If there is no speech or the audio is empty, respond with an empty string. Do not add any explanations, timestamps, or formatting.`,
      },
    ]),
    API_TIMEOUT_MS,
    'Transcription'
  );

  const response = await result.response;
  const text = response.text().trim();

  return {
    text,
    language: 'auto-detected',
  };
}

/**
 * Enrich text using Gemini 2.0 Flash
 */
export async function enrichText(
  text: string,
  mode: EnrichmentMode,
  apiKey: string,
  template?: Template,
  translateTargetLanguage?: string
): Promise<string> {
  // Validate inputs using centralized validation
  validateApiKey(apiKey);

  if (!text.trim()) {
    throw new Error('Text is required');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2000,
    },
  });

  let fullPrompt: string;

  // If template mode and a template is provided, use the template's prompt
  if (mode === 'template' && template) {
    fullPrompt = generatePromptFromTemplate(template, text);
  } else {
    const systemPrompt = getPromptForMode(mode, translateTargetLanguage);
    const userPrompt = getUserPrompt(text);
    fullPrompt = `${systemPrompt}\n\n---\n\n${userPrompt}`;
  }

  const result = await withTimeout(
    model.generateContent(fullPrompt),
    API_TIMEOUT_MS,
    'Text enrichment'
  );
  const response = await result.response;

  return response.text();
}

/**
 * Generate a chat response using Gemini
 * @param messages - Array of chat messages for context
 * @param systemPrompt - System instructions for the AI
 * @param apiKey - Gemini API key
 * @returns The assistant's response
 */
export async function generateChatResponse(
  messages: { role: 'user' | 'assistant'; content: string }[],
  systemPrompt: string,
  apiKey: string
): Promise<string> {
  validateApiKey(apiKey);

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1500,
    },
    systemInstruction: systemPrompt,
  });

  // Get the last message (must be from user)
  const lastMessage = messages[messages.length - 1];
  if (!lastMessage) {
    throw new Error('No messages provided');
  }

  // Filter history to ensure it starts with a user message
  // Gemini requires history to alternate and start with 'user'
  const historyMessages = messages.slice(0, -1);

  // Find the first user message index
  const firstUserIndex = historyMessages.findIndex((m) => m.role === 'user');

  // Only include history starting from the first user message
  const validHistory = firstUserIndex >= 0
    ? historyMessages.slice(firstUserIndex)
    : [];

  // Convert to Gemini format
  const formattedHistory = validHistory.map((m) => ({
    role: m.role === 'user' ? 'user' as const : 'model' as const,
    parts: [{ text: m.content }],
  }));

  // Start chat with valid history
  const chat = model.startChat({
    history: formattedHistory,
  });

  const result = await withTimeout(
    chat.sendMessage(lastMessage.content),
    API_TIMEOUT_MS,
    'Chat response'
  );

  return result.response.text();
}

/**
 * Handle Gemini API errors
 */
export function handleGeminiError(error: unknown): string {
  // Log error for debugging and monitoring
  logError('GeminiAPI', error);

  const errorMessage = error instanceof Error ? error.message : 'Unknown error';

  if (errorMessage.includes('timed out')) {
    return 'Request timed out. Please try again or check your connection.';
  }

  if (errorMessage.includes('API_KEY_INVALID') || errorMessage.includes('API key not valid')) {
    return 'Invalid API key. Please check your Gemini API key in settings.';
  }

  if (errorMessage.includes('QUOTA_EXCEEDED')) {
    return 'API quota exceeded. Please try again later.';
  }

  if (errorMessage.includes('SAFETY')) {
    return 'Content was blocked by safety filters. Try rephrasing.';
  }

  if (errorMessage.includes('fetch') || errorMessage.includes('network')) {
    return 'Network error. Please check your internet connection.';
  }

  return `Error: ${errorMessage}`;
}
