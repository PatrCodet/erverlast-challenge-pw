import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import type { EnrichmentMode } from '@/types';
import { safeValidate } from './validation';
import { logError } from './errorHandler';

// Schema for validating follow-up questions response
const FollowUpSchema = z.array(z.string()).min(1).max(5);

const DEFAULT_FOLLOW_UPS: Record<EnrichmentMode, string[]> = {
  note: ['Make it shorter', 'Add more detail', 'Make it more formal'],
  email: ['Make it more formal', 'Make it friendlier', 'Add a call to action'],
  tasks: ['Add deadlines', 'Prioritize items', 'Break into subtasks'],
  summary: ['Make it shorter', 'Add key points', 'Include action items'],
  polish: ['Make it more concise', 'Use simpler language', 'Make it professional'],
  translate: ['Make it natural', 'Keep original tone', 'Simplify language'],
  code: ['Add comments', 'Optimize for readability', 'Add error handling'],
  template: ['Make it shorter', 'Add more detail', 'Adjust tone'],
};

/**
 * Generate follow-up refinement suggestions for enriched text
 */
export async function generateFollowUpQuestions(
  enrichedText: string,
  mode: EnrichmentMode,
  apiKey: string
): Promise<string[]> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `Based on this ${mode} content, suggest exactly 3 short follow-up refinement options (max 5 words each):
"${enrichedText.slice(0, 500)}"

Return ONLY a JSON array of 3 strings. Example: ["Make more formal", "Add bullet points", "Shorten by half"]`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Try to parse as JSON array with schema validation
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        const jsonParsed = JSON.parse(match[0]);
        const validated = safeValidate(FollowUpSchema, jsonParsed);
        if (validated) {
          return validated.slice(0, 3).map((q: string) => String(q).trim());
        }
      } catch (parseError) {
        logError('FollowUpQuestions', parseError, { operation: 'jsonParse', rawMatch: match[0] });
      }
    }
  } catch (e) {
    logError('FollowUpQuestions', e, { operation: 'generateFollowUpQuestions', mode });
  }

  // Return defaults if generation fails
  return DEFAULT_FOLLOW_UPS[mode] || DEFAULT_FOLLOW_UPS.note;
}

/**
 * Apply a follow-up refinement to existing text
 */
export async function applyFollowUp(
  text: string,
  followUpInstruction: string,
  apiKey: string
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `Apply this instruction to the text below:
Instruction: "${followUpInstruction}"

Text:
${text}

Return ONLY the modified text, no explanations.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}
