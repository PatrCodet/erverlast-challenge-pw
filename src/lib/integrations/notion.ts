import type { NotionIntegration } from '@/types';
import { logError } from '../errorHandler';
import { IntegrationError } from './errors';

interface NotionPage {
  id: string;
  title: string;
  url: string;
}

interface NotionDatabase {
  id: string;
  title: string;
}

/**
 * Notion API client for creating pages and blocks
 */
export class NotionClient {
  private apiKey: string;
  private baseUrl = 'https://api.notion.com/v1';
  private notionVersion = '2022-06-28';

  constructor(config: NotionIntegration) {
    this.apiKey = config.apiKey;
  }

  /**
   * Sanitize text to prevent security issues and respect Notion limits
   * - Removes null bytes (potential injection vector)
   * - Truncates to Notion's block content limit of 2000 characters
   */
  private sanitizeText(text: string): string {
    return text
      .replace(/\0/g, '') // Remove null bytes
      .slice(0, 2000); // Notion block content limit
  }

  private async request(
    endpoint: string,
    method: 'GET' | 'POST' | 'PATCH' = 'GET',
    body?: Record<string, unknown>
  ): Promise<unknown> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Notion-Version': this.notionVersion,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        const message = (error as { message?: string }).message || `HTTP ${response.status}: ${response.statusText}`;

        if (response.status === 401) {
          throw new IntegrationError('Invalid Notion API key', 'NO_API_KEY', 'notion');
        }

        throw new IntegrationError(message, 'API_ERROR', 'notion');
      }

      return response.json();
    } catch (error) {
      if (error instanceof IntegrationError) {
        throw error;
      }

      // Network errors (fetch failed)
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new IntegrationError(
          'Failed to connect to Notion API',
          'NETWORK_ERROR',
          'notion'
        );
      }

      throw new IntegrationError(
        error instanceof Error ? error.message : 'Unknown error occurred',
        'API_ERROR',
        'notion'
      );
    }
  }

  /**
   * List available databases
   */
  async listDatabases(): Promise<NotionDatabase[]> {
    try {
      const result = (await this.request('/search', 'POST', {
        filter: { property: 'object', value: 'database' },
      })) as { results: Array<{ id: string; title: Array<{ plain_text: string }> }> };

      return result.results.map((db) => ({
        id: db.id,
        title: db.title[0]?.plain_text || 'Untitled',
      }));
    } catch (error) {
      logError('NotionClient.listDatabases', error);
      throw error;
    }
  }

  /**
   * Create a new page in a database
   */
  async createPage(
    databaseId: string,
    title: string,
    content: string
  ): Promise<NotionPage> {
    try {
      const sanitizedTitle = this.sanitizeText(title);
      const result = (await this.request('/pages', 'POST', {
        parent: { database_id: databaseId },
        properties: {
          title: {
            title: [{ text: { content: sanitizedTitle } }],
          },
        },
        children: this.textToBlocks(content),
      })) as { id: string; url: string };

      return {
        id: result.id,
        title: sanitizedTitle,
        url: result.url,
      };
    } catch (error) {
      logError('NotionClient.createPage', error, { databaseId });
      throw error;
    }
  }

  /**
   * Create a new page under another page (not in database)
   */
  async createSubPage(
    parentPageId: string,
    title: string,
    content: string
  ): Promise<NotionPage> {
    try {
      const sanitizedTitle = this.sanitizeText(title);
      const result = (await this.request('/pages', 'POST', {
        parent: { page_id: parentPageId },
        properties: {
          title: {
            title: [{ text: { content: sanitizedTitle } }],
          },
        },
        children: this.textToBlocks(content),
      })) as { id: string; url: string };

      return {
        id: result.id,
        title: sanitizedTitle,
        url: result.url,
      };
    } catch (error) {
      logError('NotionClient.createSubPage', error, { parentPageId });
      throw error;
    }
  }

  /**
   * Append content to an existing page
   */
  async appendToPage(pageId: string, content: string): Promise<void> {
    try {
      await this.request(`/blocks/${pageId}/children`, 'PATCH', {
        children: this.textToBlocks(content),
      });
    } catch (error) {
      logError('NotionClient.appendToPage', error, { pageId });
      throw error;
    }
  }

  /**
   * Convert plain text to Notion blocks
   * Text is sanitized to prevent injection attacks and respect Notion limits
   */
  private textToBlocks(
    text: string
  ): Array<{ object: string; type: string; paragraph?: object }> {
    const sanitizedText = this.sanitizeText(text);
    const paragraphs = sanitizedText.split('\n\n');

    return paragraphs.map((paragraph) => ({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ type: 'text', text: { content: this.sanitizeText(paragraph) } }],
      },
    }));
  }

  /**
   * Validate API key
   */
  async validateConnection(): Promise<boolean> {
    try {
      await this.request('/users/me');
      return true;
    } catch (error) {
      logError('NotionClient.validateConnection', error);
      return false;
    }
  }
}

/**
 * Send text to Notion
 */
export async function sendToNotion(
  config: NotionIntegration,
  title: string,
  content: string
): Promise<NotionPage> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Notion integration is disabled',
      'DISABLED',
      'notion'
    );
  }

  if (!config.apiKey) {
    throw new IntegrationError(
      'Notion API key is not configured',
      'NO_API_KEY',
      'notion'
    );
  }

  try {
    const client = new NotionClient(config);

    if (config.defaultDatabaseId) {
      return await client.createPage(config.defaultDatabaseId, title, content);
    }

    // If no default database, try to find one
    const databases = await client.listDatabases();
    if (databases.length === 0) {
      throw new IntegrationError(
        'No accessible Notion databases found',
        'INVALID_CONFIG',
        'notion'
      );
    }

    const firstDatabase = databases[0];
    if (!firstDatabase) {
      throw new IntegrationError(
        'No accessible Notion databases found',
        'INVALID_CONFIG',
        'notion'
      );
    }
    return await client.createPage(firstDatabase.id, title, content);
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('sendToNotion', error, { integration: 'notion' });
      throw error;
    }

    logError('sendToNotion', error, { integration: 'notion' });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to send to Notion',
      'API_ERROR',
      'notion'
    );
  }
}
