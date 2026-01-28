'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
    position: 'right',
  },
  {
    id: 'result-display',
    selector: '[data-tour="result-display"]',
    title: 'Ergebnis-Bereich',
    description: 'Hier erscheint dein aufbereiteter Text nach der Verarbeitung. Du kannst ihn kopieren, bearbeiten oder exportieren.',
    icon: FileText,
    position: 'left',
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

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function AppTour() {
  const { isTourActive, currentTourStep, endTour, nextTourStep, prevTourStep } = useAppStore();
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const observerRef = useRef<ResizeObserver | null>(null);

  const currentStep = TOUR_STEPS[currentTourStep];
  const isFirstStep = currentTourStep === 0;
  const isLastStep = currentTourStep === TOUR_STEPS.length - 1;

  // Calculate element position and update tooltip
  const updatePosition = useCallback(() => {
    if (!currentStep) return;

    const element = document.querySelector(currentStep.selector);
    if (!element) {
      console.warn(`Tour element not found: ${currentStep.selector}`);
      return;
    }

    const rect = element.getBoundingClientRect();
    const padding = 8;

    const targetRect = {
      x: rect.x - padding,
      y: rect.y - padding,
      width: rect.width + padding * 2,
      height: rect.height + padding * 2,
    };

    setTargetRect(targetRect);

    // Calculate tooltip position with smart positioning
    const tooltipWidth = 320;
    const tooltipHeight = 200;
    const gap = 20;
    const viewportPadding = 16;

    // Helper to check if tooltip overlaps with target
    const checkOverlap = (tx: number, ty: number): boolean => {
      const tooltipRect = { x: tx, y: ty, width: tooltipWidth, height: tooltipHeight };
      return !(
        tooltipRect.x + tooltipRect.width < targetRect.x ||
        tooltipRect.x > targetRect.x + targetRect.width ||
        tooltipRect.y + tooltipRect.height < targetRect.y ||
        tooltipRect.y > targetRect.y + targetRect.height
      );
    };

    // Helper to calculate position for each direction
    const getPosition = (position: 'top' | 'bottom' | 'left' | 'right') => {
      let x = 0;
      let y = 0;

      switch (position) {
        case 'top':
          x = rect.x + rect.width / 2 - tooltipWidth / 2;
          y = rect.y - tooltipHeight - gap;
          break;
        case 'bottom':
          x = rect.x + rect.width / 2 - tooltipWidth / 2;
          y = rect.y + rect.height + gap;
          break;
        case 'left':
          x = rect.x - tooltipWidth - gap;
          y = rect.y + rect.height / 2 - tooltipHeight / 2;
          break;
        case 'right':
          x = rect.x + rect.width + gap;
          y = rect.y + rect.height / 2 - tooltipHeight / 2;
          break;
      }

      // Clamp to viewport
      x = Math.max(viewportPadding, Math.min(x, window.innerWidth - tooltipWidth - viewportPadding));
      y = Math.max(viewportPadding, Math.min(y, window.innerHeight - tooltipHeight - viewportPadding));

      return { x, y };
    };

    // Check if position fits in viewport without overlap
    const fitsInViewport = (position: 'top' | 'bottom' | 'left' | 'right'): boolean => {
      switch (position) {
        case 'top':
          return rect.y - tooltipHeight - gap >= viewportPadding;
        case 'bottom':
          return rect.y + rect.height + tooltipHeight + gap <= window.innerHeight - viewportPadding;
        case 'left':
          return rect.x - tooltipWidth - gap >= viewportPadding;
        case 'right':
          return rect.x + rect.width + tooltipWidth + gap <= window.innerWidth - viewportPadding;
      }
    };

    // Priority order for positions
    const preferredPosition = currentStep.position;
    const allPositions: Array<'top' | 'bottom' | 'left' | 'right'> = ['bottom', 'top', 'right', 'left'];

    // Put preferred position first
    const orderedPositions = [
      preferredPosition,
      ...allPositions.filter(p => p !== preferredPosition)
    ];

    // Find first position that fits
    let finalPosition = getPosition(preferredPosition);

    for (const pos of orderedPositions) {
      if (fitsInViewport(pos)) {
        const candidatePos = getPosition(pos);
        if (!checkOverlap(candidatePos.x, candidatePos.y)) {
          finalPosition = candidatePos;
          break;
        }
      }
    }

    // If all positions overlap, at least ensure we're not directly on top
    // Place it at the bottom of the viewport if element is in upper half, top otherwise
    if (checkOverlap(finalPosition.x, finalPosition.y)) {
      const elementCenterY = rect.y + rect.height / 2;
      const viewportCenterY = window.innerHeight / 2;

      if (elementCenterY < viewportCenterY) {
        // Element is in upper half, place tooltip at bottom
        finalPosition.y = Math.max(rect.y + rect.height + gap, window.innerHeight - tooltipHeight - viewportPadding);
      } else {
        // Element is in lower half, place tooltip at top
        finalPosition.y = Math.min(rect.y - tooltipHeight - gap, viewportPadding);
      }
    }

    setTooltipPosition(finalPosition);
  }, [currentStep]);

  // Update position when step changes or window resizes
  useEffect(() => {
    if (!isTourActive) return;

    updatePosition();

    // Set up resize observer
    const element = currentStep ? document.querySelector(currentStep.selector) : null;
    if (element) {
      observerRef.current = new ResizeObserver(updatePosition);
      observerRef.current.observe(element);
    }

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      observerRef.current?.disconnect();
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isTourActive, currentTourStep, currentStep, updatePosition]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isTourActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        endTour();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (isLastStep) {
          endTour();
        } else {
          nextTourStep();
        }
      } else if (e.key === 'ArrowLeft') {
        if (!isFirstStep) {
          prevTourStep();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTourActive, isFirstStep, isLastStep, endTour, nextTourStep, prevTourStep]);

  if (!isTourActive || !currentStep) return null;

  const Icon = currentStep.icon;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100]" aria-modal="true" role="dialog">
        {/* SVG Overlay with Spotlight */}
        <motion.svg
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 100 }}
        >
          <defs>
            <mask id="spotlight-mask">
              <rect width="100%" height="100%" fill="white" />
              {targetRect && (
                <motion.rect
                  initial={{ opacity: 0 }}
                  animate={{
                    x: targetRect.x,
                    y: targetRect.y,
                    width: targetRect.width,
                    height: targetRect.height,
                    opacity: 1,
                  }}
                  transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  fill="black"
                  rx="12"
                />
              )}
            </mask>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill="rgba(0, 0, 0, 0.80)"
            mask="url(#spotlight-mask)"
            className="pointer-events-auto"
            onClick={endTour}
          />
        </motion.svg>

        {/* Highlight Border */}
        {targetRect && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{
              opacity: 1,
              scale: 1,
              x: targetRect.x,
              y: targetRect.y,
              width: targetRect.width,
              height: targetRect.height,
            }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="absolute rounded-xl border-2 border-accent-400 pointer-events-none"
            style={{ zIndex: 101 }}
          >
            {/* Pulse Animation */}
            <div className="absolute inset-0 rounded-xl border-2 border-accent-400 animate-ping opacity-50" />
          </motion.div>
        )}

        {/* Tooltip */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300, delay: 0.1 }}
          className="absolute w-80 bg-dark-800/95 backdrop-blur-xl border border-dark-600 rounded-2xl shadow-2xl overflow-hidden"
          style={{ zIndex: 102, left: tooltipPosition.x, top: tooltipPosition.y }}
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
            {/* Step indicators */}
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

            {/* Navigation */}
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
}
