'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Layers,
  Mic,
  FileText,
  History,
  BookOpen,
  Radio,
  Settings,
  HelpCircle,
  StickyNote,
  MessageCircle,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';

interface TourStep {
  id: string;
  selector: string;
  title: string;
  description: string;
  icon: React.ElementType;
  position: 'top' | 'bottom' | 'left' | 'right';
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'mode-selector',
    selector: '[data-tour="mode-selector"]',
    title: 'Modus wählen',
    description: 'Hier wählst du einen der 8 Modi. Jeder Modus verarbeitet deine Sprache anders - als Notiz, Email, Aufgabenliste und mehr. Drücke 1-8 als Shortcut.',
    icon: Layers,
    position: 'bottom',
  },
  {
    id: 'record-button',
    selector: '[data-tour="record-button"]',
    title: 'Aufnahme starten',
    description: 'Der große Button startet und stoppt die Aufnahme. Klicke einmal zum Starten, nochmal zum Stoppen. Die pulsierenden Ringe zeigen deine Lautstärke.',
    icon: Mic,
    position: 'bottom',
  },
  {
    id: 'result-display',
    selector: '[data-tour="result-display"]',
    title: 'Ergebnis-Bereich',
    description: 'Hier erscheint dein aufbereiteter Text nach der Verarbeitung. Du kannst ihn kopieren, bearbeiten oder exportieren.',
    icon: FileText,
    position: 'bottom',
  },
  {
    id: 'history-button',
    selector: '[data-tour="history-button"]',
    title: 'Verlauf',
    description: 'Alle deine Aufnahmen werden hier gespeichert. Du kannst alte Ergebnisse wiederverwenden oder erneut bearbeiten.',
    icon: History,
    position: 'top',
  },
  {
    id: 'journal-button',
    selector: '[data-tour="journal-button"]',
    title: 'Voice Journal',
    description: 'Dein persönliches Sprachtagebuch mit automatischer Stimmungserkennung. Aktiviere es im Journal-Fenster.',
    icon: BookOpen,
    position: 'top',
  },
  {
    id: 'continuous-button',
    selector: '[data-tour="continuous-button"]',
    title: 'Continuous Recording',
    description: 'Für längere Aufnahmen wie Meetings oder Vorlesungen. Gib jeder Session einen Namen und finde sie später wieder.',
    icon: Radio,
    position: 'top',
  },
  {
    id: 'notes-button',
    selector: '[data-tour="notes-button"]',
    title: 'Notizen',
    description: 'Dein Notizen-Panel mit Kalender-Tagesansicht und Wochen-Übersicht. Unerledigte Notizen werden automatisch in den nächsten Tag übernommen (Carry-Over). Markiere Einträge als erledigt mit einem Klick.',
    icon: StickyNote,
    position: 'top',
  },
  {
    id: 'ai-chat-button',
    selector: '[data-tour="ai-chat-button"]',
    title: 'AI Assistent',
    description: 'Dein persönlicher AI-Assistent. Stelle Fragen zur App, suche in deinen Daten, ändere Einstellungen per Chat oder lass dir Features erklären.',
    icon: MessageCircle,
    position: 'top',
  },
  {
    id: 'settings-button',
    selector: '[data-tour="settings-button"]',
    title: 'Einstellungen',
    description: 'Hier konfigurierst du deinen API-Key, Auto-Paste, eigene Templates, Hotkeys und vieles mehr.',
    icon: Settings,
    position: 'bottom',
  },
  {
    id: 'help-button',
    selector: '[data-tour="help-button"]',
    title: 'Hilfe',
    description: 'Jederzeit verfügbar! Hier findest du alle Erklärungen, Tastenkürzel und Tipps.',
    icon: HelpCircle,
    position: 'top',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function AppTour() {
  const { isTourActive, currentTourStep, endTour, nextTourStep, prevTourStep } = useAppStore();
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  const [mounted, setMounted] = useState(false);
  const observerRef = useRef<ResizeObserver | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const currentStep = TOUR_STEPS[currentTourStep];
  const isFirstStep = currentTourStep === 0;
  const isLastStep = currentTourStep === TOUR_STEPS.length - 1;

  // Ensure portal target exists (client-side only)
  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    if (!currentStep) return;

    const element = document.querySelector(currentStep.selector);
    if (!element) {
      console.warn(`[AppTour] Element not found: ${currentStep.selector}`);
      return;
    }

    const rect = element.getBoundingClientRect();
    const padding = 8;

    const newRect: SpotlightRect = {
      top: rect.top - padding,
      left: rect.left - padding,
      width: rect.width + padding * 2,
      height: rect.height + padding * 2,
    };

    setSpotlightRect(newRect);

    // Measure the actual tooltip dimensions, fall back to estimates
    const tooltipEl = tooltipRef.current;
    const tooltipWidth = tooltipEl ? tooltipEl.offsetWidth : 320;
    const tooltipHeight = tooltipEl ? tooltipEl.offsetHeight : 220;
    const gap = 16;
    const vPad = 12;

    // Available space in each direction
    const spaceTop = rect.top - gap - vPad;
    const spaceBottom = window.innerHeight - rect.top - rect.height - gap - vPad;
    const spaceLeft = rect.left - gap - vPad;
    const spaceRight = window.innerWidth - rect.left - rect.width - gap - vPad;

    // Determine best vertical/horizontal placement
    const preferredPos = currentStep.position;
    type Dir = 'top' | 'bottom' | 'left' | 'right';
    const fits = (dir: Dir): boolean => {
      switch (dir) {
        case 'top': return spaceTop >= tooltipHeight;
        case 'bottom': return spaceBottom >= tooltipHeight;
        case 'left': return spaceLeft >= tooltipWidth;
        case 'right': return spaceRight >= tooltipWidth;
      }
    };

    // Try preferred, then fallbacks
    const fallbackOrder: Dir[] = ['top', 'bottom', 'left', 'right'];
    let chosenDir: Dir = preferredPos;
    if (!fits(preferredPos)) {
      for (const dir of fallbackOrder) {
        if (fits(dir)) { chosenDir = dir; break; }
      }
    }

    let x = 0;
    let y = 0;

    switch (chosenDir) {
      case 'top':
        x = rect.left + rect.width / 2 - tooltipWidth / 2;
        y = rect.top - tooltipHeight - gap;
        break;
      case 'bottom':
        x = rect.left + rect.width / 2 - tooltipWidth / 2;
        y = rect.top + rect.height + gap;
        break;
      case 'left':
        x = rect.left - tooltipWidth - gap;
        y = rect.top + rect.height / 2 - tooltipHeight / 2;
        break;
      case 'right':
        x = rect.left + rect.width + gap;
        y = rect.top + rect.height / 2 - tooltipHeight / 2;
        break;
    }

    // Clamp to visible area
    x = Math.max(vPad, Math.min(x, window.innerWidth - tooltipWidth - vPad));
    y = Math.max(vPad, Math.min(y, window.innerHeight - tooltipHeight - vPad));

    setTooltipPos({ left: x, top: y });
  }, [currentStep]);

  // Position on step change, resize, scroll
  useEffect(() => {
    if (!isTourActive) return;

    // Initial position
    updatePosition();
    // Second pass after render to use measured tooltip size
    const raf = requestAnimationFrame(updatePosition);

    const element = currentStep ? document.querySelector(currentStep.selector) : null;
    if (element) {
      observerRef.current = new ResizeObserver(updatePosition);
      observerRef.current.observe(element);
    }

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      cancelAnimationFrame(raf);
      observerRef.current?.disconnect();
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isTourActive, currentTourStep, currentStep, updatePosition]);

  // Keyboard navigation
  useEffect(() => {
    if (!isTourActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        endTour();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (isLastStep) endTour(); else nextTourStep();
      } else if (e.key === 'ArrowLeft') {
        if (!isFirstStep) prevTourStep();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTourActive, isFirstStep, isLastStep, endTour, nextTourStep, prevTourStep]);

  if (!isTourActive || !currentStep || !mounted) return null;

  const Icon = currentStep.icon;

  // Render via portal into document.body to escape any CSS context from <main>
  const tourContent = (
    <AnimatePresence>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 99999,
        }}
        aria-modal="true"
        role="dialog"
      >
        {/* Click-catcher: dismiss tour on outside click */}
        <div
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}
          onClick={endTour}
        />

        {/* Spotlight: box-shadow creates the dark overlay with a hole */}
        {/* Using transform:translate for positioning — most reliable method */}
        {spotlightRect && (
          <div
            style={{
              position: 'absolute',
              zIndex: 1,
              top: 0,
              left: 0,
              width: spotlightRect.width,
              height: spotlightRect.height,
              transform: `translate(${spotlightRect.left}px, ${spotlightRect.top}px)`,
              borderRadius: '12px',
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.80)',
              pointerEvents: 'none',
              transition: 'transform 0.3s ease, width 0.3s ease, height 0.3s ease',
            }}
          />
        )}

        {/* Highlight border around target */}
        {spotlightRect && (
          <div
            style={{
              position: 'absolute',
              zIndex: 2,
              top: 0,
              left: 0,
              width: spotlightRect.width,
              height: spotlightRect.height,
              transform: `translate(${spotlightRect.left}px, ${spotlightRect.top}px)`,
              borderRadius: '12px',
              border: '2px solid #60a5fa',
              pointerEvents: 'none',
              transition: 'transform 0.3s ease, width 0.3s ease, height 0.3s ease',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '12px',
                border: '2px solid #60a5fa',
                opacity: 0.5,
              }}
              className="animate-ping"
            />
          </div>
        )}

        {/* Tooltip */}
        <motion.div
          ref={tooltipRef}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300, delay: 0.1 }}
          className="bg-dark-800/95 backdrop-blur-xl border border-dark-600 rounded-2xl shadow-2xl overflow-hidden"
          style={{
            position: 'absolute',
            zIndex: 3,
            left: tooltipPos.left,
            top: tooltipPos.top,
            width: '20rem',
            maxWidth: 'calc(100vw - 1.5rem)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700 bg-dark-900/50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent-500/20 flex items-center justify-center">
                <Icon size={18} className="text-accent-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-dark-100">{currentStep.title}</h3>
                <p className="text-xs text-dark-500">
                  Schritt {currentTourStep + 1} von {TOUR_STEPS.length}
                </p>
              </div>
            </div>
            <button
              onClick={endTour}
              className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              aria-label="Tour beenden"
            >
              <X size={16} />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="h-1 bg-dark-700">
            <motion.div
              className="h-full bg-accent-500"
              initial={{ width: 0 }}
              animate={{ width: `${((currentTourStep + 1) / TOUR_STEPS.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          {/* Content */}
          <div className="p-4">
            <p className="text-sm text-dark-300 leading-relaxed">
              {currentStep.description}
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-dark-700 bg-dark-900/30">
            <div className="flex items-center gap-1">
              {TOUR_STEPS.map((_, index) => (
                <div
                  key={index}
                  className={`h-1.5 rounded-full transition-all ${
                    index === currentTourStep
                      ? 'w-4 bg-accent-500'
                      : index < currentTourStep
                      ? 'w-1.5 bg-accent-500/50'
                      : 'w-1.5 bg-dark-600'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {!isFirstStep && (
                <button
                  onClick={prevTourStep}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-dark-300 hover:text-dark-100 hover:bg-dark-700 rounded-lg transition-colors"
                >
                  <ChevronLeft size={14} />
                  Zurück
                </button>
              )}
              {isLastStep ? (
                <button
                  onClick={endTour}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-accent-500 hover:bg-accent-600 rounded-lg transition-colors"
                >
                  Fertig
                </button>
              ) : (
                <button
                  onClick={nextTourStep}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-accent-500 hover:bg-accent-600 rounded-lg transition-colors"
                >
                  Weiter
                  <ChevronRight size={14} />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(tourContent, document.body);
}
