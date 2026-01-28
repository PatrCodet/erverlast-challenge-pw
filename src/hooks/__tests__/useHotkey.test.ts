import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useHotkeys, useKeyboardShortcuts } from '../useHotkey';

// Use vi.hoisted to ensure mocks are available before vi.mock hoisting
const { mockListenToHotkey } = vi.hoisted(() => ({
  mockListenToHotkey: vi.fn(() => Promise.resolve(() => {})),
}));

vi.mock('@/lib/tauri', () => ({
  listenToHotkey: mockListenToHotkey,
}));

describe('useHotkeys', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListenToHotkey.mockResolvedValue(() => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should setup listener for toggle recording', async () => {
    const onToggleRecording = vi.fn();

    renderHook(() => useHotkeys({ onToggleRecording }));

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledWith('hotkey:toggle-recording', onToggleRecording);
    });
  });

  it('should setup listener for auto paste', async () => {
    const onAutoPaste = vi.fn();

    renderHook(() => useHotkeys({ onAutoPaste }));

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledWith('hotkey:auto-paste', onAutoPaste);
    });
  });

  it('should setup listener for export', async () => {
    const onExport = vi.fn();

    renderHook(() => useHotkeys({ onExport }));

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledWith('hotkey:export', onExport);
    });
  });

  it('should setup listener for settings', async () => {
    const onSettings = vi.fn();

    renderHook(() => useHotkeys({ onSettings }));

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledWith('hotkey:settings', onSettings);
    });
  });

  it('should setup listener for start continuous', async () => {
    const onStartContinuous = vi.fn();

    renderHook(() => useHotkeys({ onStartContinuous }));

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledWith('hotkey:start-continuous', onStartContinuous);
    });
  });

  it('should setup multiple listeners', async () => {
    const handlers = {
      onToggleRecording: vi.fn(),
      onAutoPaste: vi.fn(),
      onExport: vi.fn(),
    };

    renderHook(() => useHotkeys(handlers));

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledTimes(3);
    });
  });

  it('should not setup listener if handler not provided', async () => {
    renderHook(() => useHotkeys({}));

    // Give time for async operations
    await new Promise((r) => setTimeout(r, 50));

    expect(mockListenToHotkey).not.toHaveBeenCalled();
  });

  it('should cleanup listeners on unmount', async () => {
    const unlisten = vi.fn();
    mockListenToHotkey.mockResolvedValue(unlisten);

    const { unmount } = renderHook(() =>
      useHotkeys({ onToggleRecording: vi.fn() })
    );

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalled();
    });

    unmount();

    // The unlisten function should be called during cleanup
    await waitFor(() => {
      expect(unlisten).toHaveBeenCalled();
    });
  });

  it('should cleanup immediately if unmounted during async setup', async () => {
    const unlisten = vi.fn();
    // Delay the resolution to simulate slow setup
    mockListenToHotkey.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(unlisten), 100))
    );

    const { unmount } = renderHook(() =>
      useHotkeys({ onToggleRecording: vi.fn() })
    );

    // Unmount before setup completes
    unmount();

    // Wait for the delayed setup to complete
    await new Promise((r) => setTimeout(r, 150));

    // The unlisten should still be called since component was unmounted
    expect(unlisten).toHaveBeenCalled();
  });

  it('should re-setup listeners when handlers change', async () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    const { rerender } = renderHook(
      (props) => useHotkeys({ onToggleRecording: props.handler }),
      { initialProps: { handler: handler1 } }
    );

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledWith('hotkey:toggle-recording', handler1);
    });

    vi.clearAllMocks();

    rerender({ handler: handler2 });

    await waitFor(() => {
      expect(mockListenToHotkey).toHaveBeenCalledWith('hotkey:toggle-recording', handler2);
    });
  });
});

describe('useKeyboardShortcuts', () => {
  let addEventListenerSpy: ReturnType<typeof vi.spyOn>;
  let removeEventListenerSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
  });

  afterEach(() => {
    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  it('should add keydown event listener', () => {
    renderHook(() => useKeyboardShortcuts({ onModeChange: vi.fn() }));

    expect(addEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('should remove event listener on unmount', () => {
    const { unmount } = renderHook(() => useKeyboardShortcuts({ onModeChange: vi.fn() }));

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('should call onModeChange with correct index for number keys', () => {
    const onModeChange = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onModeChange }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    // Simulate pressing '1'
    const event1 = new KeyboardEvent('keydown', { key: '1' });
    Object.defineProperty(event1, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(event1);
    });
    expect(onModeChange).toHaveBeenCalledWith(0);

    // Simulate pressing '7'
    const event7 = new KeyboardEvent('keydown', { key: '7' });
    Object.defineProperty(event7, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(event7);
    });
    expect(onModeChange).toHaveBeenCalledWith(6);
  });

  it('should not call onModeChange when typing in input', () => {
    const onModeChange = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onModeChange }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    // Simulate pressing '1' in an input field
    const event = new KeyboardEvent('keydown', { key: '1' });
    const inputElement = document.createElement('input');
    Object.defineProperty(event, 'target', { value: inputElement });

    act(() => {
      handler(event);
    });

    expect(onModeChange).not.toHaveBeenCalled();
  });

  it('should not call onModeChange when typing in textarea', () => {
    const onModeChange = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onModeChange }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    const event = new KeyboardEvent('keydown', { key: '2' });
    const textareaElement = document.createElement('textarea');
    Object.defineProperty(event, 'target', { value: textareaElement });

    act(() => {
      handler(event);
    });

    expect(onModeChange).not.toHaveBeenCalled();
  });

  it('should not call onModeChange when typing in select', () => {
    const onModeChange = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onModeChange }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    const event = new KeyboardEvent('keydown', { key: '3' });
    const selectElement = document.createElement('select');
    Object.defineProperty(event, 'target', { value: selectElement });

    act(() => {
      handler(event);
    });

    expect(onModeChange).not.toHaveBeenCalled();
  });

  it('should not call onModeChange when typing in contenteditable', () => {
    const onModeChange = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onModeChange }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    const event = new KeyboardEvent('keydown', { key: '4' });
    const div = document.createElement('div');
    div.contentEditable = 'true';
    // isContentEditable is a computed property based on DOM state, so we need to mock it
    Object.defineProperty(div, 'isContentEditable', { value: true });
    Object.defineProperty(event, 'target', { value: div });

    act(() => {
      handler(event);
    });

    expect(onModeChange).not.toHaveBeenCalled();
  });

  it('should not call onModeChange with modifier keys', () => {
    const onModeChange = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onModeChange }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    // With Ctrl
    const ctrlEvent = new KeyboardEvent('keydown', { key: '1', ctrlKey: true });
    Object.defineProperty(ctrlEvent, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(ctrlEvent);
    });
    expect(onModeChange).not.toHaveBeenCalled();

    // With Meta
    const metaEvent = new KeyboardEvent('keydown', { key: '1', metaKey: true });
    Object.defineProperty(metaEvent, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(metaEvent);
    });
    expect(onModeChange).not.toHaveBeenCalled();

    // With Alt
    const altEvent = new KeyboardEvent('keydown', { key: '1', altKey: true });
    Object.defineProperty(altEvent, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(altEvent);
    });
    expect(onModeChange).not.toHaveBeenCalled();
  });

  it('should call onEscape when Escape is pressed', () => {
    const onEscape = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onEscape }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    const event = new KeyboardEvent('keydown', { key: 'Escape' });
    Object.defineProperty(event, 'target', {
      value: document.createElement('div'),
    });
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault');

    act(() => {
      handler(event);
    });

    expect(onEscape).toHaveBeenCalled();
    expect(preventDefaultSpy).toHaveBeenCalled();
  });

  it('should call onEscape even in input fields', () => {
    const onEscape = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onEscape }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    const event = new KeyboardEvent('keydown', { key: 'Escape' });
    const inputElement = document.createElement('input');
    Object.defineProperty(event, 'target', { value: inputElement });

    act(() => {
      handler(event);
    });

    expect(onEscape).toHaveBeenCalled();
  });

  it('should not call handler if not provided', () => {
    renderHook(() => useKeyboardShortcuts({}));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    const event = new KeyboardEvent('keydown', { key: '1' });
    Object.defineProperty(event, 'target', {
      value: document.createElement('div'),
    });

    // Should not throw
    act(() => {
      handler(event);
    });
  });

  it('should only handle keys 1-7 for mode change', () => {
    const onModeChange = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onModeChange }));

    const handler = addEventListenerSpy.mock.calls.find(
      (call: unknown[]) => call[0] === 'keydown'
    )?.[1] as EventListener;

    // Key '0' should not trigger
    const event0 = new KeyboardEvent('keydown', { key: '0' });
    Object.defineProperty(event0, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(event0);
    });
    expect(onModeChange).not.toHaveBeenCalled();

    // Key '8' should not trigger
    const event8 = new KeyboardEvent('keydown', { key: '8' });
    Object.defineProperty(event8, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(event8);
    });
    expect(onModeChange).not.toHaveBeenCalled();

    // Key 'a' should not trigger
    const eventA = new KeyboardEvent('keydown', { key: 'a' });
    Object.defineProperty(eventA, 'target', {
      value: document.createElement('div'),
    });
    act(() => {
      handler(eventA);
    });
    expect(onModeChange).not.toHaveBeenCalled();
  });
});
