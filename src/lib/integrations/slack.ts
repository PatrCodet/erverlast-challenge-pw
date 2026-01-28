import { z } from 'zod';
import type { SlackIntegration } from '@/types';
import { logError } from '../errorHandler';
import { IntegrationError } from './errors';

/**
 * Zod schema for Slack webhook URL validation
 * Ensures the URL is a valid Slack webhook endpoint
 */
const SlackWebhookUrlSchema = z.string().url().refine(
  url => url.startsWith('https://hooks.slack.com/'),
  'Invalid Slack webhook URL: must start with https://hooks.slack.com/'
);

interface SlackMessage {
  success: boolean;
  timestamp?: string;
}

interface SlackWebhookPayload {
  text?: string;
  blocks?: SlackBlock[];
  channel?: string;
  username?: string;
  icon_emoji?: string;
}

interface SlackBlock {
  type: string;
  text?: {
    type: string;
    text: string;
  };
  elements?: Array<{
    type: string;
    text: string;
  }>;
}

/**
 * Validate Slack webhook URL using Zod schema
 */
function validateWebhookUrl(webhookUrl: string): void {
  const result = SlackWebhookUrlSchema.safeParse(webhookUrl);
  if (!result.success) {
    throw new IntegrationError(
      result.error.errors[0]?.message || 'Invalid Slack webhook URL',
      'VALIDATION_ERROR',
      'slack'
    );
  }
}

/**
 * Format text as Slack blocks for better presentation
 */
function formatAsBlocks(text: string, title?: string): SlackBlock[] {
  const blocks: SlackBlock[] = [];

  if (title) {
    blocks.push({
      type: 'header',
      text: {
        type: 'plain_text',
        text: title,
      },
    });
  }

  // Split text into sections by double newlines
  const sections = text.split('\n\n').filter(Boolean);

  for (const section of sections) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: section,
      },
    });
  }

  // Add a context block with timestamp
  blocks.push({
    type: 'context',
    elements: [
      {
        type: 'mrkdwn',
        text: `Sent via Vision of Language | ${new Date().toLocaleString()}`,
      },
    ],
  });

  return blocks;
}

/**
 * Send message via Slack webhook
 */
export async function sendSlackMessage(
  config: SlackIntegration,
  text: string,
  options?: {
    title?: string;
    channel?: string;
    useBlocks?: boolean;
  }
): Promise<SlackMessage> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Slack integration is disabled',
      'DISABLED',
      'slack'
    );
  }

  if (!config.webhookUrl) {
    throw new IntegrationError(
      'Slack webhook URL is not configured',
      'INVALID_CONFIG',
      'slack'
    );
  }

  // Validate webhook URL format
  validateWebhookUrl(config.webhookUrl);

  const payload: SlackWebhookPayload = {
    username: 'Vision of Language',
    icon_emoji: ':microphone:',
  };

  if (options?.channel || config.defaultChannel) {
    payload.channel = options?.channel || config.defaultChannel;
  }

  if (options?.useBlocks !== false) {
    payload.blocks = formatAsBlocks(text, options?.title);
    // Also include plain text as fallback
    payload.text = options?.title ? `${options.title}\n\n${text}` : text;
  } else {
    payload.text = options?.title ? `*${options.title}*\n\n${text}` : text;
  }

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
        `Slack webhook failed: ${errorText}`,
        'API_ERROR',
        'slack'
      );
    }

    return {
      success: true,
    };
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('sendSlackMessage', error, { integration: 'slack' });
      throw error;
    }

    // Network errors (fetch failed)
    if (error instanceof TypeError && error.message.includes('fetch')) {
      const networkError = new IntegrationError(
        'Failed to connect to Slack webhook',
        'NETWORK_ERROR',
        'slack'
      );
      logError('sendSlackMessage', networkError, { integration: 'slack' });
      throw networkError;
    }

    const apiError = new IntegrationError(
      error instanceof Error ? error.message : 'Unknown error occurred',
      'API_ERROR',
      'slack'
    );
    logError('sendSlackMessage', apiError, { integration: 'slack' });
    throw apiError;
  }
}

/**
 * Validate Slack webhook URL format
 * @deprecated Use the Zod schema validation instead. This function is kept for backwards compatibility.
 */
export function validateSlackWebhook(webhookUrl: string): boolean {
  const result = SlackWebhookUrlSchema.safeParse(webhookUrl);
  return result.success;
}

/**
 * Test Slack webhook connection
 */
export async function testSlackConnection(
  config: SlackIntegration
): Promise<boolean> {
  try {
    await sendSlackMessage(config, 'Vision of Language connection test', {
      title: 'Connection Test',
      useBlocks: false,
    });
    return true;
  } catch (error) {
    logError('testSlackConnection', error, { integration: 'slack' });
    return false;
  }
}

/**
 * Send to Slack (convenience wrapper)
 */
export async function sendToSlack(
  config: SlackIntegration,
  title: string,
  content: string
): Promise<SlackMessage> {
  return sendSlackMessage(config, content, { title });
}
