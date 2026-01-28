import { useState, useRef, useCallback, useEffect } from 'react';
import type { RecordingSegment, AudioBookmark } from '@/types';

interface UseContinuousRecorderOptions {
  segmentDuration?: number; // Duration of each segment in seconds
  onSegmentComplete?: (segment: RecordingSegment) => void;
  onBookmarkAdded?: (bookmark: AudioBookmark) => void;
  onError?: (error: Error) => void;
}

interface UseContinuousRecorderReturn {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  segments: RecordingSegment[];
  bookmarks: AudioBookmark[];
  currentSegmentDuration: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<RecordingSegment[]>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  addBookmark: (label?: string) => void;
  getFullAudioBlob: () => Promise<Blob | null>;
}

function generateId(): string {
  return `seg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function useContinuousRecorder(
  options: UseContinuousRecorderOptions = {}
): UseContinuousRecorderReturn {
  const {
    segmentDuration = 60,
    onSegmentComplete,
    onBookmarkAdded,
    onError,
  } = options;

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentSegmentDuration, setCurrentSegmentDuration] = useState(0);
  const [segments, setSegments] = useState<RecordingSegment[]>([]);
  const [bookmarks, setBookmarks] = useState<AudioBookmark[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const segmentStartTimeRef = useRef<number>(0);
  const totalDurationRef = useRef<number>(0);
  const currentSegmentDurationRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const segmentIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
      if (segmentIntervalRef.current) {
        clearInterval(segmentIntervalRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const createSegment = useCallback(async () => {
    if (!mediaRecorderRef.current || chunksRef.current.length === 0) return;

    const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
    chunksRef.current = [];

    const segment: RecordingSegment = {
      id: generateId(),
      startTime: segmentStartTimeRef.current,
      endTime: totalDurationRef.current * 1000,
      audioBlob,
      processed: false,
    };

    setSegments((prev) => [...prev, segment]);
    segmentStartTimeRef.current = totalDurationRef.current * 1000;
    currentSegmentDurationRef.current = 0;
    setCurrentSegmentDuration(0);

    onSegmentComplete?.(segment);
  }, [onSegmentComplete]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm',
      });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      segmentStartTimeRef.current = 0;
      totalDurationRef.current = 0;
      currentSegmentDurationRef.current = 0;
      isPausedRef.current = false;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(1000); // Collect data every second
      setIsRecording(true);
      setIsPaused(false);
      setSegments([]);
      setBookmarks([]);

      // Duration counter (use refs to avoid closure issues)
      durationIntervalRef.current = setInterval(() => {
        if (!isPausedRef.current) {
          totalDurationRef.current += 1;
          currentSegmentDurationRef.current += 1;
          setDuration(totalDurationRef.current);
          setCurrentSegmentDuration(currentSegmentDurationRef.current);
        }
      }, 1000);

      // Segment auto-split (use refs to avoid closure issues)
      segmentIntervalRef.current = setInterval(() => {
        if (!isPausedRef.current && currentSegmentDurationRef.current >= segmentDuration) {
          createSegment();
        }
      }, 1000);
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to start recording');
      onError?.(err);
      throw err;
    }
  }, [segmentDuration, createSegment, onError]);

  const stopRecording = useCallback(async (): Promise<RecordingSegment[]> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current) {
        resolve([]);
        return;
      }

      const mediaRecorder = mediaRecorderRef.current;

      mediaRecorder.onstop = async () => {
        // Create final segment from remaining chunks
        if (chunksRef.current.length > 0) {
          const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const segment: RecordingSegment = {
            id: generateId(),
            startTime: segmentStartTimeRef.current,
            endTime: totalDurationRef.current * 1000,
            audioBlob,
            processed: false,
          };

          setSegments((prev) => {
            const newSegments = [...prev, segment];
            resolve(newSegments);
            return newSegments;
          });
        } else {
          setSegments((prev) => {
            resolve(prev);
            return prev;
          });
        }
      };

      mediaRecorder.stop();

      // Clean up
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
      if (segmentIntervalRef.current) {
        clearInterval(segmentIntervalRef.current);
      }

      setIsRecording(false);
      setIsPaused(false);
    });
  }, []);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.pause();
      isPausedRef.current = true;
      setIsPaused(true);
    }
  }, [isRecording]);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && isPaused) {
      mediaRecorderRef.current.resume();
      isPausedRef.current = false;
      setIsPaused(false);
    }
  }, [isPaused]);

  const addBookmark = useCallback(
    (label?: string) => {
      const bookmark: AudioBookmark = {
        id: generateId(),
        timestamp: totalDurationRef.current * 1000,
        label,
      };

      setBookmarks((prev) => [...prev, bookmark]);
      onBookmarkAdded?.(bookmark);
    },
    [onBookmarkAdded]
  );

  const getFullAudioBlob = useCallback(async (): Promise<Blob | null> => {
    if (segments.length === 0) return null;

    const blobs = segments
      .filter((s) => s.audioBlob)
      .map((s) => s.audioBlob as Blob);

    if (blobs.length === 0) return null;

    return new Blob(blobs, { type: 'audio/webm' });
  }, [segments]);

  return {
    isRecording,
    isPaused,
    duration,
    segments,
    bookmarks,
    currentSegmentDuration,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    addBookmark,
    getFullAudioBlob,
  };
}
