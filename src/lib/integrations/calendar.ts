import type { CalendarIntegration, GoogleOAuthConfig } from '@/types';
import { logError } from '../errorHandler';
import { IntegrationError } from './errors';
import { getValidToken } from '../googleAuth';
import { createGoogleCalendarEvent, parseEventFromText } from '../googleCalendar';

interface CalendarEvent {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  location?: string;
}

interface ICSEvent {
  ics: string;
  filename: string;
}

/**
 * Generate a unique ID for calendar events
 */
function generateUID(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 11);
  return `${timestamp}-${random}@visionoflanguage`;
}

/**
 * Format date for ICS format (YYYYMMDDTHHMMSSZ)
 */
function formatICSDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

/**
 * Escape text for ICS format
 */
function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Generate ICS file content
 */
export function generateICS(event: CalendarEvent): ICSEvent {
  const uid = generateUID();
  const now = new Date();

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vision of Language//Voice Notes//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatICSDate(now)}`,
    `DTSTART:${formatICSDate(event.startTime)}`,
    `DTEND:${formatICSDate(event.endTime)}`,
    `SUMMARY:${escapeICS(event.title)}`,
    `DESCRIPTION:${escapeICS(event.description)}`,
  ];

  if (event.location) {
    lines.push(`LOCATION:${escapeICS(event.location)}`);
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');

  const ics = lines.join('\r\n');
  const filename = `${event.title.replace(/[^a-zA-Z0-9]/g, '-')}.ics`;

  return { ics, filename };
}

/**
 * Create calendar event and save/open ICS file
 */
export async function createCalendarEvent(
  config: CalendarIntegration,
  event: CalendarEvent
): Promise<ICSEvent> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Calendar integration is disabled',
      'DISABLED',
      'calendar'
    );
  }

  try {
    const { ics, filename } = generateICS(event);

    // Save ICS file to temp directory
    const { writeTextFile } = await import('@tauri-apps/plugin-fs');
    const { join, tempDir } = await import('@tauri-apps/api/path');

    const tempPath = await tempDir();
    const filePath = await join(tempPath, filename);

    await writeTextFile(filePath, ics);

    return { ics, filename };
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('createCalendarEvent', error, { integration: 'calendar' });
      throw error;
    }

    logError('createCalendarEvent', error, { integration: 'calendar' });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to create calendar event',
      'API_ERROR',
      'calendar'
    );
  }
}

/**
 * Open ICS file with default calendar app
 */
export async function openCalendarEvent(filePath: string): Promise<void> {
  try {
    const { open } = await import('@tauri-apps/plugin-shell');
    await open(filePath);
  } catch (error) {
    logError('openCalendarEvent', error, { filePath });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to open calendar event',
      'API_ERROR',
      'calendar'
    );
  }
}

/**
 * Generate Google Calendar URL
 */
export function generateGoogleCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    details: event.description,
    dates: `${formatICSDate(event.startTime)}/${formatICSDate(event.endTime)}`,
  });

  if (event.location) {
    params.set('location', event.location);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Generate Outlook.com Calendar URL
 */
export function generateOutlookCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    body: event.description,
    startdt: event.startTime.toISOString(),
    enddt: event.endTime.toISOString(),
  });

  if (event.location) {
    params.set('location', event.location);
  }

  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

/**
 * Parse text to extract potential meeting details
 */
export function parseMeetingDetails(
  text: string
): Partial<CalendarEvent> | null {
  // Common patterns for meeting times
  const datePatterns = [
    /(?:on|at)\s+(\d{1,2}[:/]\d{2}(?:\s*[ap]m)?)/i,
    /(\d{1,2}[:/]\d{2}(?:\s*[ap]m)?)/i,
    /(?:tomorrow|today|next\s+\w+)/i,
  ];

  // Try to extract a time
  let foundTime: string | null = null;
  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      foundTime = match[1] || match[0];
      break;
    }
  }

  if (!foundTime) {
    return null;
  }

  // Default to 1 hour meeting starting now
  const startTime = new Date();
  const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);

  // Extract first line as potential title
  const firstLine = text.split('\n')[0]?.trim() ?? '';
  const title = firstLine.length > 100 ? firstLine.substring(0, 100) + '...' : firstLine;

  return {
    title,
    description: text,
    startTime,
    endTime,
  };
}

/**
 * Send to Calendar (creates and opens ICS, or uses Google API)
 */
export async function sendToCalendar(
  config: CalendarIntegration,
  title: string,
  content: string,
  googleOAuth?: GoogleOAuthConfig,
  apiKey?: string
): Promise<void> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Calendar integration is disabled',
      'DISABLED',
      'calendar'
    );
  }

  try {
    // Use Google Calendar API if configured - with smart date parsing
    if (config.useGoogleApi && googleOAuth?.accessToken && googleOAuth?.refreshToken) {
      const { token } = await getValidToken(googleOAuth);

      // Use Gemini to parse event details from content if API key available
      if (apiKey) {
        const eventDetails = await parseEventFromText(content, apiKey);
        await createGoogleCalendarEvent(token, eventDetails);
        return;
      }

      // Fallback to current time if no API key
      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);
      await createGoogleCalendarEvent(token, {
        title,
        startDateTime: startTime.toISOString(),
        endDateTime: endTime.toISOString(),
        description: content,
      });
      return;
    }

  // For non-Google API paths, use default times
  const startTime = new Date();
  const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);

  const event: CalendarEvent = {
    title,
    description: content,
    startTime,
    endTime,
  };

    if (config.provider === 'google') {
      const url = generateGoogleCalendarUrl(event);
      const { open } = await import('@tauri-apps/plugin-shell');
      await open(url);
    } else if (config.provider === 'outlook') {
      const url = generateOutlookCalendarUrl(event);
      const { open } = await import('@tauri-apps/plugin-shell');
      await open(url);
    } else {
      // Apple or fallback: create ICS file
      const { writeTextFile } = await import('@tauri-apps/plugin-fs');
      const { join, tempDir } = await import('@tauri-apps/api/path');

      const { ics, filename } = generateICS(event);
      const tempPath = await tempDir();
      const filePath = await join(tempPath, filename);

      await writeTextFile(filePath, ics);

      const { open } = await import('@tauri-apps/plugin-shell');
      await open(filePath);
    }
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('sendToCalendar', error, { integration: 'calendar' });
      throw error;
    }

    logError('sendToCalendar', error, { integration: 'calendar', provider: config.provider });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to send to calendar',
      'API_ERROR',
      'calendar'
    );
  }
}
