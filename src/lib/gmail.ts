interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Encode a string to base64url (RFC 4648 §5)
 * Used for Gmail API raw message encoding
 */
function base64urlEncode(str: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const base64 = btoa(String.fromCharCode(...data));
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Format date according to RFC 5322 (Internet Message Format)
 * Example: "Tue, 28 Jan 2025 14:30:00 +0100"
 */
function formatRFC5322Date(date: Date): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const day = days[date.getDay()];
  const dayNum = date.getDate().toString().padStart(2, '0');
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');

  // Calculate timezone offset
  const tzOffset = -date.getTimezoneOffset();
  const tzSign = tzOffset >= 0 ? '+' : '-';
  const tzHours = Math.floor(Math.abs(tzOffset) / 60).toString().padStart(2, '0');
  const tzMinutes = (Math.abs(tzOffset) % 60).toString().padStart(2, '0');

  return `${day}, ${dayNum} ${month} ${year} ${hours}:${minutes}:${seconds} ${tzSign}${tzHours}${tzMinutes}`;
}

/**
 * Encode subject line for non-ASCII characters (RFC 2047)
 * Uses Base64 encoding for UTF-8 subjects
 */
function encodeSubject(subject: string): string {
  // Check if subject contains non-ASCII characters
  const hasNonAscii = /[^\x00-\x7F]/.test(subject);
  if (!hasNonAscii) {
    return subject;
  }
  // RFC 2047: =?charset?encoding?encoded_text?=
  const encoded = btoa(unescape(encodeURIComponent(subject)));
  return `=?UTF-8?B?${encoded}?=`;
}

/**
 * Strip HTML tags to create plain text version
 * Preserves line breaks and basic structure
 */
function htmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Build an RFC 5322 compliant email message
 * Includes proper headers, MIME structure, and encoding
 */
function buildRawEmail(to: string, subject: string, htmlBody: string): string {
  const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  const dateHeader = formatRFC5322Date(new Date());
  const encodedSubject = encodeSubject(subject);
  const plainTextBody = htmlToPlainText(htmlBody);

  const lines = [
    // RFC 5322 required/recommended headers
    `Date: ${dateHeader}`,
    `To: ${to}`,
    `Subject: ${encodedSubject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '', // Empty line separates headers from body

    // Plain text part (for email clients that don't support HTML)
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    plainTextBody,
    '',

    // HTML part (primary content)
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    htmlBody,
    '',

    // End boundary
    `--${boundary}--`,
  ];

  return lines.join('\r\n');
}

/**
 * Send an email via the Gmail API
 */
export async function sendEmail(
  accessToken: string,
  to: string,
  subject: string,
  htmlBody: string
): Promise<SendEmailResult> {
  try {
    const rawMessage = buildRawEmail(to, subject, htmlBody);
    const encodedMessage = base64urlEncode(rawMessage);

    const response = await fetch(
      'https://www.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: encodedMessage }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error?.message || 'Failed to send email',
      };
    }

    const data = await response.json();
    return {
      success: true,
      messageId: data.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send email',
    };
  }
}

/**
 * Parse enriched email result into subject and body
 */
export function parseEmailContent(text: string): { subject: string; body: string } {
  const lines = text.split('\n');
  let subject = '';
  let bodyStartIndex = 0;

  // Look for "Subject: ..." line
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim() ?? '';
    const subjectMatch = line.match(/^(?:Subject|Betreff)\s*:\s*(.+)/i);
    if (subjectMatch) {
      subject = subjectMatch[1]?.trim() ?? '';
      bodyStartIndex = i + 1;
      // Skip empty line after subject
      if (bodyStartIndex < lines.length && lines[bodyStartIndex]?.trim() === '') {
        bodyStartIndex++;
      }
      break;
    }
  }

  const body = lines.slice(bodyStartIndex).join('\n').trim();

  return { subject, body };
}
