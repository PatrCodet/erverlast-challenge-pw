import type { EnrichmentMode } from '@/types';

export type DetectedContext = 'email' | 'meeting' | 'task' | 'code' | 'social' | 'general';

export interface ContextSuggestion {
  detectedContext: DetectedContext;
  suggestedMode: EnrichmentMode;
  confidence: number;
}

const CONTEXT_PATTERNS: Record<DetectedContext, RegExp[]> = {
  email: [
    /\bdear\b/i,
    /\bregards\b/i,
    /\bsubject:/i,
    /\bhi\s+\w+/i,
    /\bsend\s+(an?\s+)?email\b/i,
    /\breply\s+to\b/i,
    /\bcc\b/i,
    /\bforwarding\b/i,
  ],
  meeting: [
    /\bmeeting\b/i,
    /\bagenda\b/i,
    /\baction items?\b/i,
    /\battendees?\b/i,
    /\bminutes\b/i,
    /\bcall\s+with\b/i,
    /\bsync\s+with\b/i,
    /\bdiscussed?\b/i,
  ],
  task: [
    /\btodo\b/i,
    /\bneed to\b/i,
    /\bdeadline\b/i,
    /\bpriority\b/i,
    /\btask\b/i,
    /\bremind(er)?\b/i,
    /\bdon'?t forget\b/i,
    /\bdue\s+date\b/i,
  ],
  code: [
    /\bfunction\b/i,
    /\bconst\b/i,
    /\bclass\b/i,
    /\bbug\b/i,
    /\bapi\b/i,
    /\bcode\b/i,
    /\bimplement\b/i,
    /\brefactor\b/i,
    /\bdebug\b/i,
  ],
  social: [
    /\bhey\b/i,
    /\blol\b/i,
    /\bpost\b/i,
    /\bshare\b/i,
    /\btweet\b/i,
    /\bsocial\s+media\b/i,
    /\bhashtag\b/i,
  ],
  general: [],
};

const CONTEXT_TO_MODE: Record<DetectedContext, EnrichmentMode> = {
  email: 'email',
  meeting: 'summary',
  task: 'tasks',
  code: 'code',
  social: 'polish',
  general: 'note',
};

/**
 * Analyze text to detect its context and suggest an appropriate enrichment mode
 */
export function detectContext(text: string): ContextSuggestion {
  let bestContext: DetectedContext = 'general';
  let bestScore = 0;

  for (const [context, patterns] of Object.entries(CONTEXT_PATTERNS)) {
    if (context === 'general') continue;

    const matches = patterns.filter((p) => p.test(text)).length;
    const score = patterns.length > 0 ? matches / patterns.length : 0;

    if (score > bestScore) {
      bestScore = score;
      bestContext = context as DetectedContext;
    }
  }

  return {
    detectedContext: bestContext,
    suggestedMode: CONTEXT_TO_MODE[bestContext],
    confidence: bestScore,
  };
}

/**
 * Get a human-readable label for the detected context
 */
export function getContextLabel(context: DetectedContext): string {
  const labels: Record<DetectedContext, string> = {
    email: 'Email',
    meeting: 'Meeting Notes',
    task: 'Task List',
    code: 'Code/Technical',
    social: 'Social Post',
    general: 'General',
  };
  return labels[context];
}
