'use client';

import { useState, useCallback, useRef } from 'react';
import { Keyboard, RotateCcw, AlertCircle, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { HotkeyConfig } from '@/types';
import { DEFAULT_HOTKEYS } from '@/types';
import { validateShortcut } from '@/lib/tauri';

interface HotkeySettingsProps {
  hotkeys: HotkeyConfig[];
  onChange: (hotkeys: HotkeyConfig[]) => void;
}

interface HotkeyEditorProps {
  config: HotkeyConfig;
  onUpdate: (config: HotkeyConfig) => void;
  allHotkeys: HotkeyConfig[];
}

function HotkeyEditor({ config, onUpdate, allHotkeys }: HotkeyEditorProps) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tempShortcut, setTempShortcut] = useState(config.shortcut);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isCapturing) return;

      e.preventDefault();
      e.stopPropagation();

      const modifiers: string[] = [];
      if (e.ctrlKey) modifiers.push('Ctrl');
      if (e.shiftKey) modifiers.push('Shift');
      if (e.altKey) modifiers.push('Alt');
      if (e.metaKey) modifiers.push('Super');

      const key = e.key;

      // Ignore standalone modifier keys
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(key)) {
        return;
      }

      // Build shortcut string
      let keyName = key;
      if (key === ' ') keyName = 'Space';
      else if (key.length === 1) keyName = key.toUpperCase();
      else if (key.startsWith('Arrow')) keyName = key.replace('Arrow', '');

      const shortcut = [...modifiers, keyName].join('+');
      setTempShortcut(shortcut);

      // Check for conflicts
      const conflicting = allHotkeys.find(
        (h) =>
          h.id !== config.id &&
          h.enabled &&
          h.shortcut.toLowerCase() === shortcut.toLowerCase()
      );

      if (conflicting) {
        setError(`Conflicts with "${conflicting.label}"`);
      } else {
        setError(null);
      }
    },
    [isCapturing, allHotkeys, config.id]
  );

  const handleBlur = useCallback(async () => {
    setIsCapturing(false);

    if (tempShortcut !== config.shortcut && !error) {
      try {
        const isValid = await validateShortcut(tempShortcut);
        if (isValid) {
          onUpdate({ ...config, shortcut: tempShortcut });
        } else {
          setError('Invalid shortcut format');
          setTempShortcut(config.shortcut);
        }
      } catch {
        setError('Invalid shortcut format');
        setTempShortcut(config.shortcut);
      }
    } else if (error) {
      setTempShortcut(config.shortcut);
      setError(null);
    }
  }, [tempShortcut, config, error, onUpdate]);

  const handleToggleEnabled = () => {
    onUpdate({ ...config, enabled: !config.enabled });
  };

  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-3">
        <button
          onClick={handleToggleEnabled}
          className={`w-4 h-4 rounded border transition-colors flex items-center justify-center ${
            config.enabled
              ? 'bg-accent-500 border-accent-500'
              : 'bg-dark-900 border-dark-600 hover:border-dark-500'
          }`}
        >
          {config.enabled && <Check size={10} className="text-white" />}
        </button>
        <span
          className={`text-sm ${config.enabled ? 'text-dark-200' : 'text-dark-500'}`}
        >
          {config.label}
        </span>
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={isCapturing ? 'Press keys...' : tempShortcut}
          readOnly
          onFocus={() => setIsCapturing(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className={`w-36 px-2 py-1 text-xs text-center rounded border transition-colors cursor-pointer ${
            isCapturing
              ? 'bg-accent-500/20 border-accent-500 text-accent-400'
              : error
                ? 'bg-red-500/10 border-red-500 text-red-400'
                : config.enabled
                  ? 'bg-dark-800 border-dark-600 text-dark-300 hover:border-dark-500'
                  : 'bg-dark-900 border-dark-700 text-dark-500'
          } focus:outline-none`}
          disabled={!config.enabled}
        />
        {error && (
          <div className="absolute top-full left-0 right-0 mt-1 text-xs text-red-400 flex items-center gap-1">
            <AlertCircle size={10} />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function HotkeySettings({ hotkeys, onChange }: HotkeySettingsProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>('core');

  const handleUpdate = (updatedConfig: HotkeyConfig) => {
    const newHotkeys = hotkeys.map((h) =>
      h.id === updatedConfig.id ? updatedConfig : h
    );
    onChange(newHotkeys);
  };

  const handleResetToDefaults = () => {
    onChange(DEFAULT_HOTKEYS);
  };

  // Group hotkeys by category
  const coreHotkeys = hotkeys.filter((h) =>
    ['toggle-recording', 'auto-paste', 'export', 'settings'].includes(h.action)
  );
  const clipboardHotkeys = hotkeys.filter((h) =>
    h.action.startsWith('clipboard-history')
  );
  const advancedHotkeys = hotkeys.filter((h) =>
    ['toggle-widget', 'start-continuous', 'add-bookmark'].includes(h.action)
  );

  const sections = [
    { id: 'core', label: 'Core Shortcuts', hotkeys: coreHotkeys },
    { id: 'clipboard', label: 'Clipboard History', hotkeys: clipboardHotkeys },
    { id: 'advanced', label: 'Advanced Features', hotkeys: advancedHotkeys },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Keyboard size={16} className="text-dark-400" />
          <label className="text-sm font-medium text-dark-200">
            Keyboard Shortcuts
          </label>
        </div>
        <button
          onClick={handleResetToDefaults}
          className="flex items-center gap-1.5 text-xs text-dark-400 hover:text-dark-200 transition-colors"
        >
          <RotateCcw size={12} />
          Reset to Defaults
        </button>
      </div>

      <div className="bg-dark-900 rounded-lg overflow-hidden divide-y divide-dark-800">
        {sections.map((section) => (
          <div key={section.id}>
            <button
              onClick={() =>
                setExpandedSection(
                  expandedSection === section.id ? null : section.id
                )
              }
              className="w-full px-3 py-2 flex items-center justify-between text-sm font-medium text-dark-300 hover:bg-dark-800/50 transition-colors"
            >
              <span>{section.label}</span>
              <span className="text-xs text-dark-500">
                {section.hotkeys.filter((h) => h.enabled).length}/
                {section.hotkeys.length} active
              </span>
            </button>

            <AnimatePresence>
              {expandedSection === section.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-3 pb-3 space-y-1">
                    {section.hotkeys.map((config) => (
                      <HotkeyEditor
                        key={config.id}
                        config={config}
                        onUpdate={handleUpdate}
                        allHotkeys={hotkeys}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <p className="text-xs text-dark-500">
        Click a shortcut field and press your desired key combination. Changes
        will apply after saving settings.
      </p>
    </div>
  );
}
