'use client';

import { Minus, Square, X, Settings } from 'lucide-react';
import { minimizeWindow, maximizeWindow, closeWindow, startDragging, focusWindow } from '@/lib/tauri';
import { useAppStore } from '@/stores/appStore';

export function TitleBar() {
  const { setIsSettingsOpen } = useAppStore();

  const handleDragStart = async (e: React.MouseEvent) => {
    // Always ensure focus first (fixes Tauri focus bug)
    await focusWindow();

    // Only start dragging on left click and not on buttons
    if (e.button === 0 && (e.target as HTMLElement).closest('[data-no-drag]') === null) {
      await startDragging();
    }
  };

  return (
    <div
      className="flex items-center justify-between h-10 px-3 bg-dark-900 border-b border-dark-700 select-none"
      onMouseDown={handleDragStart}
    >
      {/* App Title */}
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-md bg-accent-500 flex items-center justify-center">
          <span className="text-[10px] font-bold text-white">V</span>
        </div>
        <span className="text-sm font-medium text-dark-200">Vision of Language</span>
      </div>

      {/* Window Controls */}
      <div className="flex items-center gap-1" data-no-drag>
        <button
          onClick={() => setIsSettingsOpen(true)}
          aria-label="Settings"
          data-tour="settings-button"
          className="p-1.5 rounded-md hover:bg-dark-700 transition-colors text-dark-400 hover:text-dark-200"
          title="Settings (Ctrl+Shift+S)"
        >
          <Settings size={14} />
        </button>

        <div className="w-px h-4 bg-dark-700 mx-1" />

        <button
          onClick={minimizeWindow}
          aria-label="Minimize window"
          className="p-1.5 rounded-md hover:bg-dark-700 transition-colors text-dark-400 hover:text-dark-200"
          title="Minimize"
        >
          <Minus size={14} />
        </button>

        <button
          onClick={maximizeWindow}
          aria-label="Maximize window"
          className="p-1.5 rounded-md hover:bg-dark-700 transition-colors text-dark-400 hover:text-dark-200"
          title="Maximize"
        >
          <Square size={12} />
        </button>

        <button
          onClick={closeWindow}
          aria-label="Close window"
          className="p-1.5 rounded-md hover:bg-red-500/20 transition-colors text-dark-400 hover:text-red-400"
          title="Close"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
