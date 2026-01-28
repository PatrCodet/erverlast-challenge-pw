import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Tauri APIs
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(() => Promise.resolve(() => {})),
}));

vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: vi.fn(() => ({
    minimize: vi.fn(() => Promise.resolve()),
    maximize: vi.fn(() => Promise.resolve()),
    unmaximize: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    hide: vi.fn(() => Promise.resolve()),
    show: vi.fn(() => Promise.resolve()),
    setFocus: vi.fn(() => Promise.resolve()),
    setAlwaysOnTop: vi.fn(() => Promise.resolve()),
    startDragging: vi.fn(() => Promise.resolve()),
    isMaximized: vi.fn(() => Promise.resolve(false)),
  })),
}));

// Mock Web Audio API - using proper class syntax
class MockMediaStreamAudioSourceNode {
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockAudioContext {
  createAnalyser() {
    return {
      fftSize: 256,
      getFloatTimeDomainData: vi.fn(),
      connect: vi.fn(),
    };
  }
  createMediaStreamSource() {
    return new MockMediaStreamAudioSourceNode();
  }
  close() {
    return Promise.resolve();
  }
  decodeAudioData() {
    return Promise.resolve({
      getChannelData: () => new Float32Array(1000),
    });
  }
  sampleRate = 48000;
}

global.AudioContext = MockAudioContext as unknown as typeof AudioContext;

// Mock MediaRecorder using proper class syntax
class MockMediaRecorder {
  stream: MediaStream;
  mimeType: string;
  state: string = 'inactive';
  ondataavailable: ((event: BlobEvent) => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(stream: MediaStream, options?: { mimeType?: string }) {
    this.stream = stream;
    this.mimeType = options?.mimeType || 'audio/webm';
  }

  start(_timeslice?: number) {
    this.state = 'recording';
    // Simulate data available
    setTimeout(() => {
      if (this.ondataavailable) {
        this.ondataavailable({ data: new Blob(['test'], { type: this.mimeType }) } as BlobEvent);
      }
    }, 100);
  }

  stop() {
    this.state = 'inactive';
    setTimeout(() => {
      if (this.onstop) {
        this.onstop();
      }
    }, 50);
  }

  pause() {
    this.state = 'paused';
  }

  resume() {
    this.state = 'recording';
  }

  static isTypeSupported(_mimeType: string) {
    return true;
  }
}

global.MediaRecorder = MockMediaRecorder as unknown as typeof MediaRecorder;

// Mock navigator.mediaDevices
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: vi.fn(() =>
      Promise.resolve({
        getTracks: () => [{ stop: vi.fn() }],
      })
    ),
  },
  writable: true,
  configurable: true,
});

// Mock localStorage with proper implementation
const createLocalStorageMock = () => {
  let store: Record<string, string> = {};
  return {
    get store() { return store; },
    set store(value: Record<string, string>) { store = value; },
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    get length() { return Object.keys(store).length; },
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
  };
};
const localStorageMock = createLocalStorageMock();
Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });

// Mock requestAnimationFrame
global.requestAnimationFrame = vi.fn((cb) => {
  setTimeout(cb, 16);
  return 1;
});
global.cancelAnimationFrame = vi.fn();

// Mock URL.createObjectURL
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

// Mock crypto.randomUUID
Object.defineProperty(global.crypto, 'randomUUID', {
  value: vi.fn(() => `mock-uuid-${Date.now()}-${Math.random()}`),
  configurable: true,
});

// Mock crypto.subtle for SHA-256 with deterministic hash
Object.defineProperty(global.crypto, 'subtle', {
  value: {
    digest: vi.fn().mockImplementation(async (_algorithm: string, data: ArrayBuffer) => {
      // Generate a simple deterministic hash based on input
      const view = new Uint8Array(data);
      let hash = 0;
      for (let i = 0; i < view.length; i++) {
        const byte = view[i];
        if (byte !== undefined) {
          hash = ((hash << 5) - hash + byte) | 0;
        }
      }
      // Return a 32-byte ArrayBuffer with deterministic values
      const result = new Uint8Array(32);
      for (let i = 0; i < 32; i++) {
        result[i] = (hash + i * 7) & 0xff;
      }
      return result.buffer;
    }),
  },
  configurable: true,
});

// Mock window.__TAURI__ for isTauri check
Object.defineProperty(window, '__TAURI__', {
  value: {},
  writable: true,
  configurable: true,
});

// Mock fetch for API testing
global.fetch = vi.fn();

// Polyfill Blob.prototype.arrayBuffer if not available
if (!Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function (): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(this);
    });
  };
}
