'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  FileText,
  Mail,
  CheckSquare,
  Sparkles,
  Globe,
  Code,
  ClipboardList,
  LayoutTemplate,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/stores/appStore';
import { useSettings } from '@/hooks/useSettings';
import { ENRICHMENT_MODES, TRANSLATE_LANGUAGES, type EnrichmentMode, type TranslateLanguage } from '@/types';

const modeIcons: Record<EnrichmentMode, React.ElementType> = {
  note: FileText,
  email: Mail,
  tasks: CheckSquare,
  summary: ClipboardList,
  polish: Sparkles,
  translate: Globe,
  code: Code,
  template: LayoutTemplate,
};

function TranslateLanguageSelector() {
  const { settings, updateSettings } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });

  const selectedLang = TRANSLATE_LANGUAGES.find(
    (l) => l.id === settings.translateTargetLanguage
  ) ?? TRANSLATE_LANGUAGES[0]!;

  const handleSelect = useCallback((langId: TranslateLanguage) => {
    updateSettings({ translateTargetLanguage: langId });
    setIsOpen(false);
  }, [updateSettings]);

  // Position dropdown when opening
  const toggleDropdown = useCallback(() => {
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 4,
        left: rect.left,
      });
    }
    setIsOpen(!isOpen);
  }, [isOpen]);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        buttonRef.current && !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        onClick={toggleDropdown}
        className="flex items-center gap-2 px-3 py-1.5 bg-dark-700 hover:bg-dark-600 rounded-lg transition-colors text-sm text-dark-200"
      >
        <span>{selectedLang.flag}</span>
        <span>{selectedLang.label}</span>
        <ChevronDown
          size={14}
          className={`text-dark-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="fixed bg-dark-700 border border-dark-600 rounded-lg shadow-xl z-[100] max-h-60 overflow-y-auto min-w-[180px]"
            style={{ top: dropdownPos.top, left: dropdownPos.left }}
          >
            {TRANSLATE_LANGUAGES.map((lang) => (
              <button
                key={lang.id}
                onClick={() => handleSelect(lang.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors text-left ${
                  lang.id === settings.translateTargetLanguage
                    ? 'bg-accent-500/20 text-accent-400'
                    : 'text-dark-200 hover:bg-dark-600'
                }`}
              >
                <span>{lang.flag}</span>
                <span>{lang.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function ModeSelector() {
  const { selectedMode, setSelectedMode, isRecording, isProcessing } = useAppStore();

  const isDisabled = isRecording || isProcessing;

  return (
    <div className="w-full" data-tour="mode-selector">
      <div
        role="radiogroup"
        aria-label="Enrichment mode selection"
        className="flex items-center justify-center gap-1 p-1 bg-dark-800 rounded-xl"
      >
        {ENRICHMENT_MODES.map((mode) => {
          const Icon = modeIcons[mode.id];
          const isActive = selectedMode === mode.id;

          return (
            <button
              key={mode.id}
              role="radio"
              aria-checked={isActive}
              aria-label={`${mode.label}: ${mode.description}`}
              onClick={() => !isDisabled && setSelectedMode(mode.id)}
              disabled={isDisabled}
              className={`
                relative flex flex-col items-center gap-1 px-2.5 py-2 rounded-lg
                transition-all duration-200 group
                ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                ${isActive ? '' : 'hover:bg-dark-700'}
              `}
              title={`${mode.label}: ${mode.description} (${mode.shortcut})`}
            >
              {/* Active background */}
              {isActive && (
                <motion.div
                  layoutId="activeMode"
                  className="absolute inset-0 bg-accent-500/20 rounded-lg border border-accent-500/30"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}

              {/* Icon */}
              <Icon
                size={18}
                className={`relative z-10 transition-colors ${
                  isActive ? 'text-accent-400' : 'text-dark-400 group-hover:text-dark-200'
                }`}
              />

              {/* Label */}
              <span
                className={`relative z-10 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-accent-400' : 'text-dark-500 group-hover:text-dark-300'
                }`}
              >
                {mode.label}
              </span>

              {/* Shortcut badge */}
              <span
                className={`absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-bold
                  flex items-center justify-center transition-opacity
                  ${isActive ? 'bg-accent-500 text-white opacity-100' : 'bg-dark-700 text-dark-500 opacity-0 group-hover:opacity-100'}
                `}
              >
                {mode.shortcut}
              </span>
            </button>
          );
        })}
      </div>

      {/* Translate language selector */}
      <AnimatePresence>
        {selectedMode === 'translate' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-center gap-2 pt-2">
              <span className="text-xs text-dark-400">Translate to:</span>
              <TranslateLanguageSelector />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
