import type { EnrichmentMode } from '@/types';
import { getPromptForMode } from './prompts';
import { logError } from './errorHandler';

interface OllamaGenerateRequest {
  model: string;
  prompt: string;
  stream: boolean;
  options?: {
    temperature?: number;
    num_predict?: number;
  };
}

interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OllamaChatRequest {
  model: string;
  messages: OllamaChatMessage[];
  stream: boolean;
  options?: {
    temperature?: number;
    num_predict?: number;
  };
}

interface OllamaChatResponse {
  model: string;
  message: OllamaChatMessage;
  done: boolean;
}

interface OllamaGenerateResponse {
  model: string;
  response: string;
  done: boolean;
  context?: number[];
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
  eval_duration?: number;
}

interface OllamaTagsResponse {
  models: Array<{
    name: string;
    modified_at: string;
    size: number;
  }>;
}

export class OllamaClient {
  private endpoint: string;
  private model: string;

  constructor(endpoint: string = 'http://localhost:11434', model: string = 'llama2') {
    this.endpoint = endpoint.replace(/\/$/, ''); // Remove trailing slash
    this.model = model;
  }

  /**
   * Check if Ollama server is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.endpoint}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Get list of available models
   */
  async getModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.endpoint}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch models from Ollama server: ${response.status} ${response.statusText}`);
      }

      const data: OllamaTagsResponse = await response.json();
      return data.models.map((m) => m.name);
    } catch (error) {
      logError('Ollama', error, { operation: 'getModels', endpoint: this.endpoint });
      return [];
    }
  }

  /**
   * Check if a specific model is available
   */
  async hasModel(modelName: string): Promise<boolean> {
    const models = await this.getModels();
    return models.some((m) => m.startsWith(modelName));
  }

  /**
   * Generate text completion using Ollama
   */
  async generate(prompt: string, options?: { temperature?: number }): Promise<string> {
    const request: OllamaGenerateRequest = {
      model: this.model,
      prompt,
      stream: false,
      options: {
        temperature: options?.temperature ?? 0.7,
      },
    };

    const response = await fetch(`${this.endpoint}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(120000), // 2 minute timeout
    });

    if (!response.ok) {
      const errorText = await response.text();
      const error = new Error(`Ollama API error (${response.status}): ${errorText || response.statusText}`);
      logError('Ollama', error, { operation: 'generate', model: this.model, endpoint: this.endpoint });
      throw error;
    }

    const data: OllamaGenerateResponse = await response.json();
    return data.response;
  }

  /**
   * Enrich text using Ollama
   */
  async enrichText(text: string, mode: EnrichmentMode, translateTargetLanguage?: string): Promise<string> {
    const systemPrompt = getPromptForMode(mode, translateTargetLanguage);
    const prompt = `${systemPrompt}

User input:
${text}

Response:`;

    return this.generate(prompt);
  }

  /**
   * Chat with Ollama using message history
   * @param messages - Array of chat messages
   * @param systemPrompt - System instructions for the AI
   * @returns The assistant's response
   */
  async chat(
    messages: { role: 'user' | 'assistant'; content: string }[],
    systemPrompt: string
  ): Promise<string> {
    const ollamaMessages: OllamaChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    const request: OllamaChatRequest = {
      model: this.model,
      messages: ollamaMessages,
      stream: false,
      options: {
        temperature: 0.7,
        num_predict: 1500,
      },
    };

    const response = await fetch(`${this.endpoint}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(120000), // 2 minute timeout
    });

    if (!response.ok) {
      const errorText = await response.text();
      const error = new Error(`Ollama Chat API error (${response.status}): ${errorText || response.statusText}`);
      logError('Ollama', error, { operation: 'chat', model: this.model, endpoint: this.endpoint });
      throw error;
    }

    const data: OllamaChatResponse = await response.json();
    return data.message.content;
  }
}

// Singleton instance for use across the app
let ollamaClient: OllamaClient | null = null;

export function getOllamaClient(endpoint?: string, model?: string): OllamaClient {
  if (!ollamaClient || endpoint || model) {
    ollamaClient = new OllamaClient(
      endpoint || 'http://localhost:11434',
      model || 'llama2'
    );
  }
  return ollamaClient;
}

/**
 * Enrich text using Ollama with fallback to Gemini
 */
export async function enrichTextWithOllama(
  text: string,
  mode: EnrichmentMode,
  settings: {
    ollamaEnabled: boolean;
    ollamaEndpoint: string;
    ollamaModel: string;
    ollamaFallbackToGemini: boolean;
  },
  geminiApiKey: string,
  geminiEnrichFn: (text: string, mode: EnrichmentMode, apiKey: string) => Promise<string>,
  translateTargetLanguage?: string
): Promise<{ result: string; usedOllama: boolean }> {
  if (!settings.ollamaEnabled) {
    return {
      result: await geminiEnrichFn(text, mode, geminiApiKey),
      usedOllama: false,
    };
  }

  const client = getOllamaClient(settings.ollamaEndpoint, settings.ollamaModel);

  try {
    // Check if Ollama is available
    const isAvailable = await client.isAvailable();
    if (!isAvailable) {
      if (settings.ollamaFallbackToGemini && geminiApiKey) {
        logError('Ollama', new Error('Ollama server not available'), {
          operation: 'enrichTextWithOllama',
          endpoint: settings.ollamaEndpoint,
          fallback: 'Gemini',
        });
        return {
          result: await geminiEnrichFn(text, mode, geminiApiKey),
          usedOllama: false,
        };
      }
      throw new Error(`Ollama server is not available at ${settings.ollamaEndpoint}. Please ensure Ollama is running or enable Gemini fallback.`);
    }

    // Check if model exists
    const hasModel = await client.hasModel(settings.ollamaModel);
    if (!hasModel) {
      if (settings.ollamaFallbackToGemini && geminiApiKey) {
        logError('Ollama', new Error(`Model ${settings.ollamaModel} not found`), {
          operation: 'enrichTextWithOllama',
          model: settings.ollamaModel,
          fallback: 'Gemini',
        });
        return {
          result: await geminiEnrichFn(text, mode, geminiApiKey),
          usedOllama: false,
        };
      }
      throw new Error(`Ollama model "${settings.ollamaModel}" is not installed. Please run "ollama pull ${settings.ollamaModel}" or select a different model.`);
    }

    // Use Ollama for enrichment
    const result = await client.enrichText(text, mode, translateTargetLanguage);
    return { result, usedOllama: true };
  } catch (error) {
    logError('Ollama', error, { operation: 'enrichTextWithOllama', mode });

    if (settings.ollamaFallbackToGemini && geminiApiKey) {
      return {
        result: await geminiEnrichFn(text, mode, geminiApiKey),
        usedOllama: false,
      };
    }

    throw error;
  }
}
