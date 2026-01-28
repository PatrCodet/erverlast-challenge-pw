export * from './notion';
export * from './obsidian';
export * from './slack';
export * from './teams';
export * from './calendar';
export { IntegrationError, type IntegrationErrorCode } from './errors';

import type { IntegrationSettings, GoogleOAuthConfig } from '@/types';
import { logError } from '../errorHandler';
import { IntegrationError } from './errors';
import { sendToNotion } from './notion';
import { sendToObsidian } from './obsidian';
import { sendToSlack } from './slack';
import { sendToTeams } from './teams';
import { sendToCalendar } from './calendar';

export type IntegrationTarget = 'notion' | 'obsidian' | 'slack' | 'teams' | 'calendar';

interface SendResult {
  success: boolean;
  message?: string;
  url?: string;
}

/**
 * Send content to a specific integration
 */
export async function sendToIntegration(
  integrations: IntegrationSettings,
  target: IntegrationTarget,
  title: string,
  content: string,
  googleOAuth?: GoogleOAuthConfig,
  apiKey?: string
): Promise<SendResult> {
  try {
    switch (target) {
      case 'notion': {
        const result = await sendToNotion(integrations.notion, title, content);
        return {
          success: true,
          message: 'Saved to Notion',
          url: result.url,
        };
      }

      case 'obsidian': {
        const result = await sendToObsidian(integrations.obsidian, title, content);
        return {
          success: true,
          message: `Created ${result.filename}`,
        };
      }

      case 'slack': {
        await sendToSlack(integrations.slack, title, content);
        return {
          success: true,
          message: 'Sent to Slack',
        };
      }

      case 'teams': {
        await sendToTeams(integrations.teams, title, content);
        return {
          success: true,
          message: 'Sent to Teams',
        };
      }

      case 'calendar': {
        await sendToCalendar(integrations.calendar, title, content, googleOAuth, apiKey);
        return {
          success: true,
          message: 'Calendar event created',
        };
      }

      default:
        throw new IntegrationError(
          `Unknown integration: ${target}`,
          'INVALID_CONFIG'
        );
    }
  } catch (error) {
    // Log the error with context
    logError('sendToIntegration', error, { target, title });

    // Return structured error response
    if (error instanceof IntegrationError) {
      return {
        success: false,
        message: error.message,
      };
    }

    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get list of enabled integrations
 */
export function getEnabledIntegrations(
  integrations: IntegrationSettings
): IntegrationTarget[] {
  const enabled: IntegrationTarget[] = [];

  if (integrations.notion.enabled) enabled.push('notion');
  if (integrations.obsidian.enabled) enabled.push('obsidian');
  if (integrations.slack.enabled) enabled.push('slack');
  if (integrations.teams.enabled) enabled.push('teams');
  if (integrations.calendar.enabled) enabled.push('calendar');

  return enabled;
}

/**
 * Integration display info
 */
export const INTEGRATION_INFO: Record<
  IntegrationTarget,
  { name: string; icon: string; description: string }
> = {
  notion: {
    name: 'Notion',
    icon: 'FileText',
    description: 'Save to Notion database',
  },
  obsidian: {
    name: 'Obsidian',
    icon: 'BookOpen',
    description: 'Create note in Obsidian vault',
  },
  slack: {
    name: 'Slack',
    icon: 'MessageSquare',
    description: 'Send to Slack channel',
  },
  teams: {
    name: 'Teams',
    icon: 'Users',
    description: 'Send to Microsoft Teams',
  },
  calendar: {
    name: 'Calendar',
    icon: 'Calendar',
    description: 'Create calendar event',
  },
};
