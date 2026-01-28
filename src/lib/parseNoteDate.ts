import { GoogleGenerativeAI } from '@google/generative-ai';

interface ParsedNoteDate {
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  title: string;
  content: string;
}

/**
 * Parse date, time, and content from spoken text using Gemini
 */
export async function parseNoteDate(text: string, apiKey: string): Promise<ParsedNoteDate> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const now = new Date();
  const currentDateTimeInfo = {
    date: now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    time: now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    isoDate: now.toISOString().split('T')[0],
  };

  const prompt = `Du bist ein Notiz-Assistent. Extrahiere Datum, Uhrzeit und Inhalt aus dem folgenden Text.

AKTUELLE ZEIT (als Referenz):
- Datum: ${currentDateTimeInfo.date}
- Uhrzeit: ${currentDateTimeInfo.time}
- ISO-Datum: ${currentDateTimeInfo.isoDate}

TEXT:
"${text}"

AUFGABE:
1. Wenn ein KONKRETES Datum genannt wird (z.B. "am 15. Februar", "nächsten Montag", "morgen", "übermorgen"), berechne das ISO-Datum
2. Wenn eine Uhrzeit genannt wird (z.B. "um 14 Uhr", "nachmittags um 3"), extrahiere sie im Format HH:MM
3. Erstelle einen kurzen Titel (max 50 Zeichen) basierend auf dem Inhalt
4. Der Content ist der bereinigte Text ohne Datumsangaben

WICHTIG:
- Wenn KEIN Datum genannt wird, verwende das aktuelle Datum: ${currentDateTimeInfo.isoDate}
- "morgen" = aktuelles Datum + 1 Tag
- "übermorgen" = aktuelles Datum + 2 Tage
- "nächste Woche Montag" = berechne das korrekte Datum

Antworte NUR mit einem JSON-Objekt (ohne Markdown-Formatierung):
{
  "date": "YYYY-MM-DD",
  "time": "HH:MM oder null",
  "title": "Kurzer Titel",
  "content": "Bereinigter Inhalt"
}`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response.text();

    // Clean the response - remove markdown code blocks if present
    let cleanedResponse = response.trim();
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.slice(7);
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.slice(3);
    }
    if (cleanedResponse.endsWith('```')) {
      cleanedResponse = cleanedResponse.slice(0, -3);
    }
    cleanedResponse = cleanedResponse.trim();

    const parsed = JSON.parse(cleanedResponse);

    return {
      date: parsed.date || currentDateTimeInfo.isoDate,
      time: parsed.time || undefined,
      title: parsed.title || text.slice(0, 50),
      content: parsed.content || text,
    };
  } catch (error) {
    console.error('Failed to parse note date:', error);
    // Fallback: use current date and original text
    return {
      date: currentDateTimeInfo.isoDate!,
      time: undefined,
      title: text.slice(0, 50),
      content: text,
    };
  }
}
