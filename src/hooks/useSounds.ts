'use client';

import { useCallback, useRef, useEffect } from 'react';
import { useSettings } from './useSettings';
import { logWarning } from '@/lib/errorHandler';

/**
 * Hook for playing sound effects
 * Uses Web Audio API to generate simple tones without external audio files
 */
export function useSounds() {
  const { settings } = useSettings();
  const audioContextRef = useRef<AudioContext | null>(null);
  // Track pending timeouts for cleanup to prevent memory leaks
  const pendingTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // Initialize audio context lazily (requires user interaction)
  const getAudioContext = useCallback(async () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }
    // Resume context if suspended (browser autoplay policy)
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, []);

  // Clean up audio context and pending timeouts on unmount
  useEffect(() => {
    // Copy refs to local variables for cleanup (React hooks exhaustive-deps rule)
    const pendingTimeouts = pendingTimeoutsRef.current;
    const audioContext = audioContextRef.current;

    return () => {
      // Clear all pending timeouts
      pendingTimeouts.forEach((timeoutId) => {
        clearTimeout(timeoutId);
      });
      pendingTimeouts.clear();

      if (audioContext) {
        audioContext.close();
      }
    };
  }, []);

  /**
   * Play a tone with the given frequency and duration
   */
  const playTone = useCallback(
    async (frequency: number, duration: number, type: OscillatorType = 'sine') => {
      if (!settings.soundsEnabled) return;

      try {
        const ctx = await getAudioContext();

        // Create oscillator for the tone
        const oscillator = ctx.createOscillator();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

        // Create gain node for volume envelope
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

        // Connect nodes
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        // Play the tone
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + duration);
      } catch (error) {
        logWarning('Sounds', 'Failed to play sound', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
    [settings.soundsEnabled, getAudioContext]
  );

  /**
   * Helper to schedule a timeout and track it for cleanup
   */
  const scheduleTimeout = useCallback((callback: () => void, delay: number) => {
    const timeoutId = setTimeout(() => {
      pendingTimeoutsRef.current.delete(timeoutId);
      callback();
    }, delay);
    pendingTimeoutsRef.current.add(timeoutId);
    return timeoutId;
  }, []);

  /**
   * Play sound when recording starts
   * Two ascending tones to indicate "start"
   */
  const playStartSound = useCallback(() => {
    if (!settings.soundsEnabled) return;

    // First tone (C5)
    playTone(523.25, 0.1);

    // Second tone (E5) after a short delay
    scheduleTimeout(() => {
      playTone(659.25, 0.15);
    }, 100);
  }, [settings.soundsEnabled, playTone, scheduleTimeout]);

  /**
   * Play sound when recording stops
   * Two descending tones to indicate "stop"
   */
  const playStopSound = useCallback(() => {
    if (!settings.soundsEnabled) return;

    // First tone (E5)
    playTone(659.25, 0.1);

    // Second tone (C5) after a short delay
    scheduleTimeout(() => {
      playTone(523.25, 0.15);
    }, 100);
  }, [settings.soundsEnabled, playTone, scheduleTimeout]);

  /**
   * Play sound when processing is complete
   * Three-tone success chime
   */
  const playSuccessSound = useCallback(() => {
    if (!settings.soundsEnabled) return;

    // C5
    playTone(523.25, 0.08);

    // E5
    scheduleTimeout(() => {
      playTone(659.25, 0.08);
    }, 80);

    // G5
    scheduleTimeout(() => {
      playTone(783.99, 0.15);
    }, 160);
  }, [settings.soundsEnabled, playTone, scheduleTimeout]);

  /**
   * Play error sound
   * Low tone to indicate error
   */
  const playErrorSound = useCallback(() => {
    if (!settings.soundsEnabled) return;

    playTone(220, 0.3, 'triangle');
  }, [settings.soundsEnabled, playTone]);

  return {
    playStartSound,
    playStopSound,
    playSuccessSound,
    playErrorSound,
  };
}
