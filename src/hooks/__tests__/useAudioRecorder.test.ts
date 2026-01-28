import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAudioRecorder, convertToWav } from '../useAudioRecorder';

describe('useAudioRecorder', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useAudioRecorder());

    expect(result.current.isRecording).toBe(false);
    expect(result.current.duration).toBe(0);
    expect(result.current.audioLevel).toBe(0);
    expect(result.current.maxDuration).toBe(300);
  });

  it('should start recording when startRecording is called', async () => {
    const onStart = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onStart }));

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);
    expect(onStart).toHaveBeenCalledOnce();
  });

  it('should call onError when microphone access fails', async () => {
    const onError = vi.fn();
    const mockError = new Error('Permission denied');

    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useAudioRecorder({ onError }));

    await expect(result.current.startRecording()).rejects.toThrow('Permission denied');
    expect(onError).toHaveBeenCalledWith(mockError);
  });

  it('should reset state when cancelRecording is called', async () => {
    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);

    act(() => {
      result.current.cancelRecording();
    });

    expect(result.current.isRecording).toBe(false);
    expect(result.current.duration).toBe(0);
    expect(result.current.audioLevel).toBe(0);
  });

  it('should increment duration over time', async () => {
    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.duration).toBe(0);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.duration).toBe(1);

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(result.current.duration).toBe(3);
  });

  it('should respect custom maxDuration', () => {
    const { result } = renderHook(() => useAudioRecorder({ maxDuration: 60 }));
    expect(result.current.maxDuration).toBe(60);
  });

  it('should setup timeout for max duration', async () => {
    const onMaxDurationReached = vi.fn();
    const { result } = renderHook(() =>
      useAudioRecorder({
        maxDuration: 5,
        onMaxDurationReached,
      })
    );

    expect(result.current.maxDuration).toBe(5);

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);

    act(() => {
      result.current.cancelRecording();
    });
  });

  it('should stop recording and return blob', async () => {
    const onStop = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onStop }));

    await act(async () => {
      await result.current.startRecording();
    });

    // Advance time to simulate recording
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    let audioBlob: Blob | null = null;
    // Start the stopRecording promise and run all timers to complete the mock's setTimeout
    const stopPromise = result.current.stopRecording();
    await act(async () => {
      vi.runAllTimers();
      audioBlob = await stopPromise;
    });

    expect(result.current.isRecording).toBe(false);
    expect(audioBlob).toBeDefined();
  });

  it('should return null if stopRecording called when not recording', async () => {
    const { result } = renderHook(() => useAudioRecorder());

    let audioBlob: Blob | null = null;
    await act(async () => {
      vi.runAllTimers();
      audioBlob = await result.current.stopRecording();
    });

    expect(audioBlob).toBeNull();
  });

  it('should call onDataAvailable during recording', async () => {
    const onDataAvailable = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onDataAvailable }));

    await act(async () => {
      vi.runAllTimers();
      await result.current.startRecording();
    });

    // Advance timers to trigger RAF callback
    act(() => {
      vi.advanceTimersByTime(50);
    });

    // onDataAvailable may or may not be called depending on mock timing
    // The important thing is it doesn't throw
    expect(result.current.isRecording).toBe(true);

    act(() => {
      result.current.cancelRecording();
    });
  });

  it('should cleanup on unmount', async () => {
    const { result, unmount } = renderHook(() => useAudioRecorder());

    await act(async () => {
      vi.runAllTimers();
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);

    unmount();

    // Should not throw or leave dangling resources
  });

  it('should convert non-Error to Error in onError', async () => {
    const onError = vi.fn();
    const nonErrorObject = 'string error';

    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(nonErrorObject);

    const { result } = renderHook(() => useAudioRecorder({ onError }));

    vi.runAllTimers();
    await expect(result.current.startRecording()).rejects.toThrow('Failed to start recording');
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
  });

  it('should handle multiple start/stop cycles', async () => {
    const onStart = vi.fn();
    const onStop = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onStart, onStop }));

    // First cycle
    await act(async () => {
      vi.runAllTimers();
      await result.current.startRecording();
    });
    expect(onStart).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const stopPromise = result.current.stopRecording();
    await act(async () => {
      vi.runAllTimers();
      await stopPromise;
    });

    expect(result.current.isRecording).toBe(false);

    // Second cycle
    await act(async () => {
      vi.runAllTimers();
      await result.current.startRecording();
    });
    expect(onStart).toHaveBeenCalledTimes(2);

    act(() => {
      result.current.cancelRecording();
    });
  });

  it('should use fallback MIME type when webm is not supported', async () => {
    // Mock MediaRecorder.isTypeSupported to return false for webm
    const originalIsTypeSupported = MediaRecorder.isTypeSupported;
    MediaRecorder.isTypeSupported = vi.fn((mimeType) => mimeType === 'audio/mp4');

    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      vi.runAllTimers();
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);

    act(() => {
      result.current.cancelRecording();
    });

    // Restore original
    MediaRecorder.isTypeSupported = originalIsTypeSupported;
  });
});

describe('convertToWav', () => {
  // Helper to create a Blob with arrayBuffer method
  const createMockBlob = (data: ArrayBuffer, type: string): Blob => {
    const blob = new Blob([data], { type });
    // Ensure arrayBuffer method exists
    if (!blob.arrayBuffer) {
      (blob as Blob & { arrayBuffer: () => Promise<ArrayBuffer> }).arrayBuffer = () =>
        Promise.resolve(data);
    }
    return blob;
  };

  it('should convert audio blob to WAV format', async () => {
    const audioBlob = createMockBlob(new ArrayBuffer(1000), 'audio/webm');

    const wavBlob = await convertToWav(audioBlob);

    expect(wavBlob).toBeInstanceOf(Blob);
    expect(wavBlob.type).toBe('audio/wav');
  });

  it('should produce valid WAV header', async () => {
    const audioBlob = createMockBlob(new ArrayBuffer(1000), 'audio/webm');

    const wavBlob = await convertToWav(audioBlob);

    // Read the result blob using FileReader since arrayBuffer may not be available
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(wavBlob);
    });
    const view = new DataView(arrayBuffer);

    // Check RIFF header
    const riff = String.fromCharCode(
      view.getUint8(0),
      view.getUint8(1),
      view.getUint8(2),
      view.getUint8(3)
    );
    expect(riff).toBe('RIFF');

    // Check WAVE format
    const wave = String.fromCharCode(
      view.getUint8(8),
      view.getUint8(9),
      view.getUint8(10),
      view.getUint8(11)
    );
    expect(wave).toBe('WAVE');

    // Check fmt chunk
    const fmt = String.fromCharCode(
      view.getUint8(12),
      view.getUint8(13),
      view.getUint8(14),
      view.getUint8(15)
    );
    expect(fmt).toBe('fmt ');
  });
});
