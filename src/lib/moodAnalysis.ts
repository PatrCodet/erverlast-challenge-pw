import type { MoodType } from '@/types';

// Simple keyword-based mood analysis
// In a production app, this would use a proper NLP model or API

const POSITIVE_KEYWORDS = [
  'happy', 'great', 'wonderful', 'amazing', 'excellent', 'fantastic',
  'good', 'love', 'excited', 'joy', 'grateful', 'thankful', 'blessed',
  'awesome', 'brilliant', 'perfect', 'incredible', 'delighted', 'pleased',
  'thrilled', 'content', 'satisfied', 'cheerful', 'optimistic', 'hopeful',
  'confident', 'proud', 'accomplished', 'successful', 'peaceful', 'calm',
  'relaxed', 'inspired', 'motivated', 'energized', 'fun', 'enjoyed',
  // German
  'glücklich', 'toll', 'wunderbar', 'super', 'fantastisch', 'gut',
  'freude', 'dankbar', 'zufrieden', 'begeistert', 'stolz',
];

const NEGATIVE_KEYWORDS = [
  'sad', 'angry', 'frustrated', 'annoyed', 'upset', 'worried', 'anxious',
  'stressed', 'tired', 'exhausted', 'disappointed', 'depressed', 'lonely',
  'overwhelmed', 'confused', 'afraid', 'scared', 'nervous', 'unhappy',
  'terrible', 'awful', 'horrible', 'bad', 'difficult', 'hard', 'struggle',
  'fail', 'failed', 'failing', 'problem', 'issue', 'trouble', 'concern',
  'hate', 'dislike', 'pain', 'hurt', 'sick', 'ill', 'weak', 'lost',
  // German
  'traurig', 'wütend', 'frustriert', 'besorgt', 'müde', 'erschöpft',
  'enttäuscht', 'verwirrt', 'ängstlich', 'schlecht', 'schwer', 'problem',
];

const NEUTRAL_MODIFIERS = [
  'not', 'no', "don't", "didn't", "wasn't", "weren't", "isn't", "aren't",
  'never', 'nothing', 'without',
  // German
  'nicht', 'kein', 'keine', 'ohne', 'niemals',
];

interface MoodAnalysisResult {
  mood: MoodType;
  score: number; // -1 to 1
  confidence: number; // 0 to 1
  keywords: { positive: string[]; negative: string[] };
}

export function analyzeMood(text: string): MoodAnalysisResult {
  const lowerText = text.toLowerCase();
  const words = lowerText.split(/\s+/);

  const foundPositive: string[] = [];
  const foundNegative: string[] = [];

  // Simple approach: count positive and negative keywords
  // Consider negation modifiers
  for (let i = 0; i < words.length; i++) {
    const currentWord = words[i] ?? '';
    const word = currentWord.replace(/[.,!?;:'"()[\]{}]/g, '');
    const previousWord = words[i - 1] ?? '';
    const prevWord = i > 0 ? previousWord.replace(/[.,!?;:'"()[\]{}]/g, '') : '';

    const isNegated = NEUTRAL_MODIFIERS.includes(prevWord);

    if (POSITIVE_KEYWORDS.includes(word)) {
      if (isNegated) {
        foundNegative.push(word);
      } else {
        foundPositive.push(word);
      }
    } else if (NEGATIVE_KEYWORDS.includes(word)) {
      if (isNegated) {
        foundPositive.push(word);
      } else {
        foundNegative.push(word);
      }
    }
  }

  const positiveCount = foundPositive.length;
  const negativeCount = foundNegative.length;
  const totalKeywords = positiveCount + negativeCount;

  // Calculate score
  let score = 0;
  if (totalKeywords > 0) {
    score = (positiveCount - negativeCount) / totalKeywords;
  }

  // Determine mood
  let mood: MoodType;
  if (score > 0.2) {
    mood = 'positive';
  } else if (score < -0.2) {
    mood = 'negative';
  } else {
    mood = 'neutral';
  }

  // Calculate confidence based on keyword density
  const wordCount = words.length;
  const keywordDensity = wordCount > 0 ? totalKeywords / wordCount : 0;
  const confidence = Math.min(keywordDensity * 5, 1); // Cap at 1

  return {
    mood,
    score,
    confidence,
    keywords: {
      positive: [...new Set(foundPositive)],
      negative: [...new Set(foundNegative)],
    },
  };
}

/**
 * Enhanced mood analysis using Gemini API
 * This provides more accurate results but requires API calls
 */
export async function analyzeMoodWithAI(
  text: string,
  apiKey: string
): Promise<MoodAnalysisResult> {
  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `Analyze the emotional tone of the following text and respond with ONLY a JSON object in this exact format:
{
  "mood": "positive" | "negative" | "neutral",
  "score": number between -1 and 1,
  "confidence": number between 0 and 1,
  "keywords": { "positive": ["word1", "word2"], "negative": ["word1", "word2"] }
}

Text to analyze:
"${text}"

JSON response:`;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 256,
      },
    });

    const response = result.response.text().trim();

    // Try to parse JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        mood: parsed.mood || 'neutral',
        score: typeof parsed.score === 'number' ? parsed.score : 0,
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
        keywords: parsed.keywords || { positive: [], negative: [] },
      };
    }
  } catch (error) {
    console.error('AI mood analysis failed, falling back to keyword analysis:', error);
  }

  // Fallback to keyword-based analysis
  return analyzeMood(text);
}

/**
 * Get mood emoji
 */
export function getMoodEmoji(mood: MoodType): string {
  switch (mood) {
    case 'positive':
      return '😊';
    case 'negative':
      return '😔';
    default:
      return '😐';
  }
}

/**
 * Get mood color
 */
export function getMoodColor(mood: MoodType): string {
  switch (mood) {
    case 'positive':
      return '#10B981'; // green
    case 'negative':
      return '#EF4444'; // red
    default:
      return '#6B7280'; // gray
  }
}

/**
 * Get mood label
 */
export function getMoodLabel(mood: MoodType): string {
  switch (mood) {
    case 'positive':
      return 'Positive';
    case 'negative':
      return 'Negative';
    default:
      return 'Neutral';
  }
}
