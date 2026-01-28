import { z } from 'zod';
import type { TeamsIntegration } from '@/types';
import { logError } from '../errorHandler';
import { IntegrationError } from './errors';

/**
 * Zod schema for Teams webhook URL validation
 * Ensures the URL is a valid Microsoft Teams webhook endpoint
 */
const TeamsWebhookUrlSchema = z.string().url().refine(
  url => /^https:\/\/[a-zA-Z0-9-]+\.webhook\.office\.com\//.test(url),
  'Invalid Teams webhook URL: must be a valid Office 365 webhook URL'
);

interface TeamsMessage {
  success: boolean;
}

interface TeamsAdaptiveCard {
  type: string;
  version: string;
  body: TeamsCardElement[];
  actions?: TeamsCardAction[];
}

interface TeamsCardElement {
  type: string;
  text?: string;
  size?: string;
  weight?: string;
  wrap?: boolean;
  items?: TeamsCardElement[];
  spacing?: string;
}

interface TeamsCardAction {
  type: string;
  title: string;
  url?: string;
}

interface TeamsWebhookPayload {
  type: string;
  attachments: Array<{
    contentType: string;
    contentUrl: null;
    content: TeamsAdaptiveCard;
  }>;
}

/**
 * Validate Teams webhook URL using Zod schema
 */
function validateWebhookUrl(webhookUrl: string): void {
  const result = TeamsWebhookUrlSchema.safeParse(webhookUrl);
  if (!result.success) {
    throw new IntegrationError(
      result.error.errors[0]?.message || 'Invalid Teams webhook URL',
      'VALIDATION_ERROR',
      'teams'
    );
  }
}

/**
 * Create an Adaptive Card for Teams
 */
function createAdaptiveCard(
  title: string,
  content: string
): TeamsAdaptiveCard {
  return {
    type: 'AdaptiveCard',
    version: '1.4',
    body: [
      {
        type: 'TextBlock',
        text: title,
        size: 'Large',
        weight: 'Bolder',
        wrap: true,
      },
      {
        type: 'TextBlock',
        text: content,
        wrap: true,
      },
      {
        type: 'Container',
        spacing: 'Medium',
        items: [
          {
            type: 'TextBlock',
            text: `Sent via Vision of Language | ${new Date().toLocaleString()}`,
            size: 'Small',
            weight: 'Lighter',
          },
        ],
      },
    ],
  };
}

/**
 * Send message via Teams webhook
 */
export async function sendTeamsMessage(
  config: TeamsIntegration,
  title: string,
  content: string
): Promise<TeamsMessage> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Teams integration is disabled',
      'DISABLED',
      'teams'
    );
  }

  if (!config.webhookUrl) {
    throw new IntegrationError(
      'Teams webhook URL is not configured',
      'INVALID_CONFIG',
      'teams'
    );
  }

  // Validate webhook URL format
  validateWebhookUrl(config.webhookUrl);

  const card = createAdaptiveCard(title, content);

  const payload: TeamsWebhookPayload = {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        contentUrl: null,
        content: card,
      },
    ],
  };

  try {
    const response = await fetch(config.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => response.statusText);
      throw new IntegrationError(
        `Teams webhook failed: ${errorText}`,
        'API_ERROR',
        'teams'
      );
    }

    return {
      success: true,
    };
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('sendTeamsMessage', error, { integration: 'teams' });
      throw error;
    }

    // Network errors (fetch failed)
    if (error instanceof TypeError && error.message.includes('fetch')) {
      const networkError = new IntegrationError(
        'Failed to connect to Teams webhook',
        'NETWORK_ERROR',
        'teams'
      );
      logError('sendTeamsMessage', networkError, { integration: 'teams' });
      throw networkError;
    }

    const apiError = new IntegrationError(
      error instanceof Error ? error.message : 'Unknown error occurred',
      'API_ERROR',
      'teams'
    );
    logError('sendTeamsMessage', apiError, { integration: 'teams' });
    throw apiError;
  }
}

/**
 * Validate Teams webhook URL format
 * @deprecated Use the Zod schema validation instead. This function is kept for backwards compatibility.
 */
export function validateTeamsWebhook(webhookUrl: string): boolean {
  const result = TeamsWebhookUrlSchema.safeParse(webhookUrl);
  return result.success;
}

/**
 * Test Teams webhook connection
 */
export async function testTeamsConnection(
  config: TeamsIntegration
): Promise<boolean> {
  try {
    await sendTeamsMessage(config, 'Connection Test', 'Vision of Language connection test');
    return true;
  } catch (error) {
    logError('testTeamsConnection', error, { integration: 'teams' });
    return false;
  }
}

/**
 * Send to Teams (convenience wrapper)
 */
export async function sendToTeams(
  config: TeamsIntegration,
  title: string,
  content: string
): Promise<TeamsMessage> {
  return sendTeamsMessage(config, title, content);
}
