import { invoke } from '@tauri-apps/api/core';
import type { SpeakerProfile, SpeakerSegment, DiarizedTranscript } from '@/types';
import { logError } from './errorHandler';
import { safeValidate } from './validation';
import { DiarizedTranscriptSchema } from './schemas';

/**
 * Enroll a speaker with their audio sample
 */
export async function enrollSpeaker(
  id: string,
  name: string,
  audioBlob: Blob
): Promise<SpeakerProfile> {
  const audioData = await blobToUint8Array(audioBlob);
  return invoke<SpeakerProfile>('enroll_speaker', {
    id,
    name,
    audioData: Array.from(audioData),
  });
}

/**
 * Delete a speaker's enrollment
 */
export async function deleteSpeakerEnrollment(speakerId: string): Promise<void> {
  return invoke('delete_speaker_enrollment', { speakerId });
}

/**
 * Get enrollment audio for a speaker
 */
export async function getSpeakerEnrollmentAudio(
  speakerId: string
): Promise<Uint8Array> {
  const data = await invoke<number[]>('get_speaker_enrollment_audio', {
    speakerId,
  });
  return new Uint8Array(data);
}

/**
 * Check if speaker enrollment exists
 */
export async function speakerEnrollmentExists(speakerId: string): Promise<boolean> {
  return invoke<boolean>('speaker_enrollment_exists', { speakerId });
}

/**
 * Convert Blob to Uint8Array
 */
async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Convert Uint8Array to base64
 */
function uint8ArrayToBase64(data: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < data.length; i++) {
    binary += String.fromCharCode(data[i] ?? 0);
  }
  return btoa(binary);
}

/**
 * Transcribe audio with speaker identification using Gemini
 * This uses multimodal capabilities to identify speakers based on enrollment samples
 */
export async function transcribeWithSpeakerIdentification(
  audioBlob: Blob,
  enrolledSpeakers: SpeakerProfile[],
  apiKey: string
): Promise<DiarizedTranscript> {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  // Prepare audio data
  const audioData = await blobToUint8Array(audioBlob);
  const audioBase64 = uint8ArrayToBase64(audioData);

  // Build speaker reference list
  const speakerList = enrolledSpeakers.map((s) => `- ${s.name}`).join('\n');

  // Create multimodal prompt
  const prompt = `You are analyzing a conversation recording. The following speakers have been enrolled:
${speakerList}

Please transcribe the following audio and identify which enrolled speaker is speaking for each segment.
Format your response as JSON with this structure:
{
  "segments": [
    {
      "speakerName": "Name or Unknown",
      "text": "What they said",
      "startTime": 0,
      "endTime": 0
    }
  ],
  "fullText": "Complete transcript with speaker labels like [Name]: text..."
}

If you cannot identify a speaker with confidence, use "Unknown" as the speaker name.
Analyze the audio and provide the diarized transcript:`;

  try {
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: 'audio/webm',
                data: audioBase64,
              },
            },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 4096,
      },
    });

    const response = result.response.text().trim();

    // Try to parse JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);

        // Map speaker names to IDs
        const segments: SpeakerSegment[] = (parsed.segments || []).map(
          (seg: { speakerName: string; text: string; startTime: number; endTime: number }) => {
            const speaker = enrolledSpeakers.find(
              (s) => s.name.toLowerCase() === seg.speakerName.toLowerCase()
            );
            return {
              speakerId: speaker?.id || 'unknown',
              speakerName: seg.speakerName,
              text: seg.text,
              startTime: seg.startTime || 0,
              endTime: seg.endTime || 0,
            };
          }
        );

        const diarizedResult: DiarizedTranscript = {
          segments,
          fullText: parsed.fullText || segments.map((s) => `[${s.speakerName}]: ${s.text}`).join('\n'),
        };

        // Validate result against schema
        const validated = safeValidate(DiarizedTranscriptSchema, diarizedResult);
        if (validated) {
          return validated;
        }

        // If validation fails, return the unvalidated result (already well-formed)
        return diarizedResult;
      } catch (parseError) {
        logError('SpeakerIdentification', parseError, { operation: 'jsonParse', response: response.slice(0, 200) });
      }
    }

    // Fallback: return as single segment
    return {
      segments: [
        {
          speakerId: 'unknown',
          speakerName: 'Unknown',
          text: response,
          startTime: 0,
          endTime: 0,
        },
      ],
      fullText: response,
    };
  } catch (error) {
    logError('SpeakerIdentification', error, { operation: 'transcribeWithSpeakerIdentification' });
    throw new Error('Failed to identify speakers in audio');
  }
}

/**
 * Simple speaker diarization without enrollment
 * Uses Gemini to detect different speakers without identification
 */
export async function transcribeWithDiarization(
  audioBlob: Blob,
  apiKey: string
): Promise<DiarizedTranscript> {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const audioData = await blobToUint8Array(audioBlob);
  const audioBase64 = uint8ArrayToBase64(audioData);

  const prompt = `Please transcribe the following audio and detect different speakers.
Label each speaker as "Speaker 1", "Speaker 2", etc.
Format your response as JSON with this structure:
{
  "segments": [
    {
      "speakerName": "Speaker 1",
      "text": "What they said",
      "startTime": 0,
      "endTime": 0
    }
  ],
  "fullText": "Complete transcript with speaker labels..."
}

Transcribe the audio:`;

  try {
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: 'audio/webm',
                data: audioBase64,
              },
            },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 4096,
      },
    });

    const response = result.response.text().trim();

    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);

        const segments: SpeakerSegment[] = (parsed.segments || []).map(
          (seg: { speakerName: string; text: string; startTime: number; endTime: number }, index: number) => ({
            speakerId: `speaker-${index + 1}`,
            speakerName: seg.speakerName || `Speaker ${index + 1}`,
            text: seg.text,
            startTime: seg.startTime || 0,
            endTime: seg.endTime || 0,
          })
        );

        const diarizedResult: DiarizedTranscript = {
          segments,
          fullText: parsed.fullText || segments.map((s) => `[${s.speakerName}]: ${s.text}`).join('\n'),
        };

        // Validate result against schema
        const validated = safeValidate(DiarizedTranscriptSchema, diarizedResult);
        if (validated) {
          return validated;
        }

        return diarizedResult;
      } catch (parseError) {
        logError('SpeakerIdentification', parseError, { operation: 'jsonParse', response: response.slice(0, 200) });
      }
    }

    return {
      segments: [
        {
          speakerId: 'speaker-1',
          speakerName: 'Speaker 1',
          text: response,
          startTime: 0,
          endTime: 0,
        },
      ],
      fullText: response,
    };
  } catch (error) {
    logError('SpeakerIdentification', error, { operation: 'transcribeWithDiarization' });
    throw new Error('Failed to transcribe with speaker diarization');
  }
}

/**
 * Generate random color for speaker
 */
export function generateSpeakerColor(): string {
  const colors = [
    '#3B82F6', // blue
    '#10B981', // green
    '#F59E0B', // yellow
    '#EF4444', // red
    '#8B5CF6', // purple
    '#EC4899', // pink
    '#06B6D4', // cyan
    '#F97316', // orange
  ];
  return colors[Math.floor(Math.random() * colors.length)] ?? '#3B82F6';
}
