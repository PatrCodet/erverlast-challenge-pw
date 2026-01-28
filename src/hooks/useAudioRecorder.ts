'use client';

import { useCallback, useRef, useState, useEffect } from 'react';

// Maximum recording duration in seconds (5 minutes)
const MAX_RECORDING_DURATION_SECONDS = 300;
// Minimum recording duration in seconds (1 second)
const MIN_RECORDING_DURATION_SECONDS = 1;
/**
 * Amplification factor for audio level visualization.
 * Multiplies the RMS value to make quiet audio more visible in the UI.
 * Value of 5 was determined empirically to provide good visual feedback
 * for typical microphone input levels.
 */
const AUDIO_LEVEL_AMPLIFICATION = 5;

interface UseAudioRecorderOptions {
  onStart?: () => void;
  onStop?: (audioBlob: Blob) => void;
  onError?: (error: Error) => void;
  onDataAvailable?: (data: Float32Array) => void;
  onMaxDurationReached?: () => void;
  maxDuration?: number; // Optional custom max duration in seconds
}

interface UseAudioRecorderReturn {
  isRecording: boolean;
  duration: number;
  audioLevel: number;
  maxDuration: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<Blob | null>;
  cancelRecording: () => void;
}

export function useAudioRecorder(
  options: UseAudioRecorderOptions = {}
): UseAudioRecorderReturn {
  const {
    onStart,
    onStop,
    onError,
    onDataAvailable,
    onMaxDurationReached,
    maxDuration = MAX_RECORDING_DURATION_SECONDS
  } = options;

  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const maxDurationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // Use ref to track recording state for RAF callback (avoids stale closure)
  const isRecordingRef = useRef(false);
  // Use ref to track duration for stale closure fix in stopRecording
  const durationRef = useRef(0);
  // Store stopRecording function ref to call from timeout
  const stopRecordingRef = useRef<(() => Promise<Blob | null>) | null>(null);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    if (maxDurationTimeoutRef.current) {
      clearTimeout(maxDurationTimeoutRef.current);
      maxDurationTimeoutRef.current = null;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    // Disconnect source node to prevent memory leak
    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    mediaRecorderRef.current = null;
    chunksRef.current = [];
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  // Update audio level for visualization
  // Uses ref to check recording state to avoid stale closure issues in RAF loop
  const updateAudioLevel = useCallback(() => {
    // Use ref for recording check to get current value, not stale closure
    if (!analyserRef.current || !isRecordingRef.current) {
      // Stop the RAF loop if not recording
      animationFrameRef.current = null;
      return;
    }

    const dataArray = new Float32Array(analyserRef.current.fftSize);
    analyserRef.current.getFloatTimeDomainData(dataArray);

    // Calculate RMS
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const sample = dataArray[i] ?? 0;
      sum += sample * sample;
    }
    const rms = Math.sqrt(sum / dataArray.length);
    // Normalize and clamp audio level between 0 and 1
    const level = Math.min(1, Math.max(0, rms * AUDIO_LEVEL_AMPLIFICATION));

    setAudioLevel(level);
    onDataAvailable?.(dataArray);

    // Only continue RAF loop if still recording
    if (isRecordingRef.current) {
      animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }
  }, [onDataAvailable]);

  const startRecording = useCallback(async () => {
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      // Set up audio context for visualization
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;

      // Store source node in ref to allow proper cleanup and prevent memory leak
      sourceNodeRef.current = audioContextRef.current.createMediaStreamSource(stream);
      sourceNodeRef.current.connect(analyserRef.current);

      // Set up MediaRecorder
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.start(100); // Collect data every 100ms
      isRecordingRef.current = true;
      setIsRecording(true);
      setDuration(0);

      // Start duration counter
      const startTime = Date.now();
      durationIntervalRef.current = setInterval(() => {
        const currentDuration = Math.floor((Date.now() - startTime) / 1000);
        durationRef.current = currentDuration;
        setDuration(currentDuration);
      }, 1000);

      // Set max duration timeout to auto-stop recording
      maxDurationTimeoutRef.current = setTimeout(() => {
        if (isRecordingRef.current && stopRecordingRef.current) {
          onMaxDurationReached?.();
          stopRecordingRef.current();
        }
      }, maxDuration * 1000);

      // Start audio level updates
      animationFrameRef.current = requestAnimationFrame(updateAudioLevel);

      onStart?.();
    } catch (error) {
      isRecordingRef.current = false;
      cleanup();
      const err =
        error instanceof Error ? error : new Error('Failed to start recording');
      onError?.(err);
      throw err;
    }
  }, [onStart, onError, updateAudioLevel, maxDuration, onMaxDurationReached, cleanup]);

  const stopRecording = useCallback(async (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
        resolve(null);
        return;
      }

      // Clear max duration timeout since we're stopping manually
      if (maxDurationTimeoutRef.current) {
        clearTimeout(maxDurationTimeoutRef.current);
        maxDurationTimeoutRef.current = null;
      }

      mediaRecorderRef.current.onstop = () => {
        const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });

        isRecordingRef.current = false;
        setIsRecording(false);
        setAudioLevel(0);

        // Only call onStop if recording was long enough (use ref to avoid stale closure)
        if (durationRef.current >= MIN_RECORDING_DURATION_SECONDS) {
          onStop?.(audioBlob);
        }

        cleanup();
        resolve(audioBlob);
      };

      mediaRecorderRef.current.stop();
    });
  }, [cleanup, onStop]);

  // Store stopRecording in ref for timeout callback
  useEffect(() => {
    stopRecordingRef.current = stopRecording;
  }, [stopRecording]);

  const cancelRecording = useCallback(() => {
    isRecordingRef.current = false;
    setIsRecording(false);
    setDuration(0);
    setAudioLevel(0);
    cleanup();
  }, [cleanup]);

  return {
    isRecording,
    duration,
    audioLevel,
    maxDuration,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}

// Convert audio blob to WAV format for Whisper.cpp compatibility
export async function convertToWav(audioBlob: Blob): Promise<Blob> {
  const audioContext = new AudioContext({ sampleRate: 16000 });
  const arrayBuffer = await audioBlob.arrayBuffer();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  // Get audio data from first channel
  const channelData = audioBuffer.getChannelData(0);

  // Create WAV file
  const wavBuffer = encodeWav(channelData, 16000);
  await audioContext.close();

  return new Blob([wavBuffer], { type: 'audio/wav' });
}

function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size
  view.setUint16(20, 1, true); // AudioFormat (PCM)
  view.setUint16(22, 1, true); // NumChannels
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  // Write samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const rawSample = samples[i] ?? 0;
    const sample = Math.max(-1, Math.min(1, rawSample));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
