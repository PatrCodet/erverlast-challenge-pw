interface CalendarEventInput {
  title: string;
  startDateTime: string; // ISO 8601
  endDateTime: string;   // ISO 8601
  description?: string;
  location?: string;
}

interface CalendarEventResponse {
  id: string;
  htmlLink: string;
  summary: string;
}

/**
 * Create a Google Calendar event via the API
 */
export async function createGoogleCalendarEvent(
  accessToken: string,
  event: CalendarEventInput
): Promise<CalendarEventResponse> {
  const body = {
    summary: event.title,
    description: event.description || '',
    location: event.location || '',
    start: {
      dateTime: event.startDateTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    end: {
      dateTime: event.endDateTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  };

  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to create calendar event');
  }

  return response.json();
}

/**
 * Use Gemini to parse free text into calendar event details
 */
export async function parseEventFromText(
  text: string,
  apiKey: string
): Promise<CalendarEventInput> {
  const now = new Date();
  const currentDateTimeInfo = {
    iso: now.toISOString(),
    date: now.toLocaleDateString('de-DE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    time: now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };

  const prompt = `Du bist ein Kalender-Assistent. Extrahiere Termin-Details aus dem folgenden Text.

AKTUELLE ZEIT (als Referenz):
- Datum: ${currentDateTimeInfo.date}
- Uhrzeit: ${currentDateTimeInfo.time}
- Zeitzone: ${currentDateTimeInfo.timezone}
- ISO: ${currentDateTimeInfo.iso}

WICHTIG:
- Wenn der Text ein KONKRETES Datum enthält (z.B. "am 15. Februar", "nächsten Montag", "morgen um 14 Uhr"), verwende DIESES Datum für startDateTime
- Berechne relative Angaben korrekt (z.B. "morgen" = aktuelles Datum + 1 Tag, "nächste Woche Dienstag" = entsprechender Dienstag)
- Wenn KEINE Uhrzeit genannt wird, verwende 09:00 Uhr als Standard
- endDateTime ist standardmäßig 1 Stunde nach startDateTime

Gib NUR ein JSON-Objekt zurück mit:
- title (string, Pflicht - kurzer Titel des Termins)
- startDateTime (ISO 8601 string, Pflicht - das im Text genannte Datum/Uhrzeit)
- endDateTime (ISO 8601 string, Pflicht)
- description (string, optional - zusätzliche Details)
- location (string, optional - Ort wenn genannt)

TEXT:
${text}

Antworte NUR mit validem JSON, keine Erklärung.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1 },
      }),
    }
  );

  if (!response.ok) {
    throw new Error('Failed to parse event details with Gemini');
  }

  const data = await response.json();
  const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

  // Extract JSON from response (handle possible markdown code blocks)
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Could not parse event details from text');
  }

  const parsed = JSON.parse(jsonMatch[0]);

  // Validate required fields
  if (!parsed.title || !parsed.startDateTime || !parsed.endDateTime) {
    throw new Error('Missing required event fields');
  }

  return {
    title: parsed.title,
    startDateTime: parsed.startDateTime,
    endDateTime: parsed.endDateTime,
    description: parsed.description,
    location: parsed.location,
  };
}
