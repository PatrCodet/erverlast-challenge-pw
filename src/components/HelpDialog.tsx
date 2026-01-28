'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Mic,
  FileText,
  Mail,
  CheckSquare,
  ClipboardList,
  Sparkles,
  Globe,
  Code,
  Keyboard,
  Lightbulb,
  Zap,
  LayoutTemplate,
  BookOpen,
  Radio,
  Smile,
  History,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { Navigation } from 'lucide-react';

// Welcome content as a component so it can access the store
function WelcomeContent() {
  const { startTour } = useAppStore();

  return (
    <div className="space-y-4">
      <p className="text-dark-300 leading-relaxed">
        <strong className="text-dark-100">Vision of Language</strong> verwandelt deine gesprochenen Worte
        in intelligent aufbereitete Texte. Sprechen statt Tippen.
      </p>

      {/* Interactive Tour Button */}
      <button
        onClick={startTour}
        className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-accent-500/10 hover:bg-accent-500/20 border border-accent-500/30 hover:border-accent-500/50 rounded-xl transition-all group"
      >
        <div className="w-10 h-10 rounded-full bg-accent-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
          <Navigation size={20} className="text-accent-400" />
        </div>
        <div className="text-left">
          <p className="text-sm font-medium text-dark-100">Interaktive App-Tour</p>
          <p className="text-xs text-dark-400">Lass dich durch alle Funktionen führen</p>
        </div>
        <ChevronRight size={16} className="text-dark-400 ml-auto group-hover:translate-x-1 transition-transform" />
      </button>

      <div className="bg-dark-800 rounded-lg p-4 space-y-3">
        <h4 className="text-sm font-medium text-dark-200">So funktioniert's:</h4>
        <ol className="text-sm text-dark-400 space-y-2">
          <li className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent-500/20 text-accent-400 text-xs flex items-center justify-center">1</span>
            <span>Wähle einen <strong className="text-dark-300">Modus</strong> (Note, Email, Tasks, etc.)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent-500/20 text-accent-400 text-xs flex items-center justify-center">2</span>
            <span>Klicke den <strong className="text-dark-300">Mikrofon-Button</strong> und sprich</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent-500/20 text-accent-400 text-xs flex items-center justify-center">3</span>
            <span>Erhalte deinen <strong className="text-dark-300">aufbereiteten Text</strong></span>
          </li>
        </ol>
      </div>

      <div className="bg-accent-500/10 border border-accent-500/20 rounded-lg p-3">
        <p className="text-sm text-accent-400">
          <strong>Tipp:</strong> Nutze den <strong>AI Chat</strong> (Sprechblasen-Icon) für Fragen zur App oder um schnell zu deinen Daten zu navigieren.
        </p>
      </div>
    </div>
  );
}

interface TourStep {
  id: string;
  title: string;
  icon: React.ElementType;
  content: React.ReactNode;
}

const tourSteps: TourStep[] = [
  {
    id: 'welcome',
    title: 'Willkommen bei Vision of Language',
    icon: Zap,
    content: <WelcomeContent />,
  },
  {
    id: 'recording',
    title: 'Sprachaufnahme',
    icon: Mic,
    content: (
      <div className="space-y-4">
        <p className="text-dark-300 leading-relaxed">
          Der große runde Button in der Mitte startet und stoppt die Aufnahme.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-dark-800 rounded-lg p-3 text-center">
            <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-accent-500 flex items-center justify-center">
              <Mic size={24} className="text-white" />
            </div>
            <p className="text-xs text-dark-400">Klicken zum Starten</p>
          </div>
          <div className="bg-dark-800 rounded-lg p-3 text-center">
            <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-red-500 flex items-center justify-center">
              <div className="w-5 h-5 bg-white rounded-sm" />
            </div>
            <p className="text-xs text-dark-400">Klicken zum Stoppen</p>
          </div>
        </div>
        <div className="bg-accent-500/10 border border-accent-500/20 rounded-lg p-3">
          <p className="text-sm text-accent-400">
            <strong>Tipp:</strong> Die pulsierenden Ringe zeigen die Lautstärke deiner Stimme an.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'modes',
    title: 'Die 8 Anreicherungs-Modi',
    icon: FileText,
    content: (
      <div className="space-y-3">
        <p className="text-dark-300 text-sm leading-relaxed">
          Wähle vor der Aufnahme, wie dein Text aufbereitet werden soll:
        </p>
        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-2">
          {[
            { icon: FileText, name: 'Note', key: '1', desc: 'Strukturierte Markdown-Notizen mit Überschriften und Listen' },
            { icon: Mail, name: 'Email', key: '2', desc: 'Professionelle E-Mail mit Betreff, Anrede und Signatur' },
            { icon: CheckSquare, name: 'Tasks', key: '3', desc: 'Extrahiert Aufgaben als Checkbox-Liste' },
            { icon: ClipboardList, name: 'Summary', key: '4', desc: 'Kompakte Zusammenfassung der Kernpunkte' },
            { icon: Sparkles, name: 'Polish', key: '5', desc: 'Verbessert Grammatik und Stil, behält Inhalt' },
            { icon: Globe, name: 'Translate', key: '6', desc: 'Übersetzt automatisch Deutsch ↔ Englisch' },
            { icon: Code, name: 'Code', key: '7', desc: 'Technische Dokumentation mit Code-Blöcken' },
            { icon: LayoutTemplate, name: 'Template', key: '8', desc: 'Eigene Anweisungen - definiere selbst wie der Text aufbereitet wird' },
          ].map(({ icon: Icon, name, key, desc }) => (
            <div key={name} className="flex items-start gap-3 bg-dark-800 rounded-lg p-2.5">
              <div className="flex-shrink-0 w-8 h-8 rounded-md bg-dark-700 flex items-center justify-center">
                <Icon size={16} className="text-accent-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-dark-200">{name}</span>
                  <kbd className="px-1.5 py-0.5 text-[10px] bg-dark-700 text-dark-400 rounded">{key}</kbd>
                </div>
                <p className="text-xs text-dark-500 mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'hotkeys',
    title: 'Tastenkürzel',
    icon: Keyboard,
    content: (
      <div className="space-y-4">
        <p className="text-dark-300 text-sm leading-relaxed">
          Steuere Vision of Language von überall auf deinem System - auch wenn die App im Hintergrund ist.
        </p>
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-dark-400 uppercase tracking-wider">Globale Hotkeys</h4>
          {[
            { keys: 'Ctrl+Shift+Space', action: 'Aufnahme starten/stoppen' },
            { keys: 'Ctrl+Shift+V', action: 'Ergebnis in aktives Fenster einfügen' },
            { keys: 'Ctrl+Shift+E', action: 'Ergebnis als Datei exportieren' },
            { keys: 'Ctrl+Shift+S', action: 'Einstellungen öffnen' },
          ].map(({ keys, action }) => (
            <div key={keys} className="flex items-center justify-between bg-dark-800 rounded-lg p-2.5">
              <span className="text-sm text-dark-300">{action}</span>
              <kbd className="px-2 py-1 text-xs bg-dark-700 text-dark-300 rounded font-mono">{keys}</kbd>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-dark-400 uppercase tracking-wider">In der App</h4>
          {[
            { keys: '1-8', action: 'Modus wechseln' },
            { keys: 'Escape', action: 'Fenster minimieren' },
          ].map(({ keys, action }) => (
            <div key={keys} className="flex items-center justify-between bg-dark-800 rounded-lg p-2.5">
              <span className="text-sm text-dark-300">{action}</span>
              <kbd className="px-2 py-1 text-xs bg-dark-700 text-dark-300 rounded font-mono">{keys}</kbd>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'journal',
    title: 'Voice Journal',
    icon: BookOpen,
    content: (
      <div className="space-y-4">
        <p className="text-dark-300 text-sm leading-relaxed">
          Ein persönliches Sprachtagebuch mit automatischer Stimmungserkennung.
        </p>
        <div className="space-y-3">
          <div className="bg-dark-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Smile size={16} className="text-green-400" />
              <h4 className="text-sm font-medium text-dark-200">Mood-Tracking</h4>
            </div>
            <p className="text-xs text-dark-400 leading-relaxed">
              Die KI analysiert automatisch die Stimmung deiner Einträge (positiv, neutral, negativ) und zeigt Trends über Zeit.
            </p>
          </div>
          <div className="bg-dark-800 rounded-lg p-3">
            <h4 className="text-sm font-medium text-dark-200 mb-1">So aktivierst du es:</h4>
            <ol className="text-xs text-dark-400 space-y-1">
              <li>1. Öffne das Journal (Button unten)</li>
              <li>2. Aktiviere den Schalter im Journal-Header</li>
              <li>3. Alle Aufnahmen werden automatisch gespeichert</li>
            </ol>
          </div>
          <div className="bg-accent-500/10 border border-accent-500/20 rounded-lg p-3">
            <p className="text-xs text-accent-400">
              <strong>Features:</strong> Kalender-Ansicht, Tag-Filter, Mood-Trend-Graph, Original- und angereicherte Texte.
            </p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'continuous',
    title: 'Continuous Recording',
    icon: Radio,
    content: (
      <div className="space-y-4">
        <p className="text-dark-300 text-sm leading-relaxed">
          Für längere Aufnahmen wie Meetings, Vorlesungen oder Interviews.
        </p>
        <div className="space-y-3">
          <div className="bg-dark-800 rounded-lg p-3">
            <h4 className="text-sm font-medium text-dark-200 mb-2">Funktionen:</h4>
            <ul className="text-xs text-dark-400 space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="text-accent-400">•</span>
                <span><strong className="text-dark-300">Benannte Sessions</strong> - Gib jeder Aufnahme einen Namen</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-accent-400">•</span>
                <span><strong className="text-dark-300">Auto-Segmente</strong> - Aufnahme wird automatisch in Teile aufgeteilt</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-accent-400">•</span>
                <span><strong className="text-dark-300">Pause/Fortsetzen</strong> - Unterbreche die Aufnahme jederzeit</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-accent-400">•</span>
                <span><strong className="text-dark-300">Bookmarks</strong> - Markiere wichtige Stellen</span>
              </li>
            </ul>
          </div>
          <div className="bg-dark-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <History size={14} className="text-dark-400" />
              <h4 className="text-sm font-medium text-dark-200">Gespeicherte Aufnahmen</h4>
            </div>
            <p className="text-xs text-dark-400 leading-relaxed">
              Alle verarbeiteten Sessions werden gespeichert. Klicke auf das History-Icon im Continuous Recording Fenster um sie anzuzeigen.
            </p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'tips',
    title: 'Tipps & Tricks',
    icon: Lightbulb,
    content: (
      <div className="space-y-3">
        {[
          {
            title: 'API-Key einrichten',
            desc: 'Du benötigst einen Google Gemini API-Key. Hole ihn dir kostenlos unter aistudio.google.com',
          },
          {
            title: 'Auto-Paste nutzen',
            desc: 'Aktiviere Auto-Paste in den Einstellungen. Das Ergebnis wird automatisch in dein aktives Fenster eingefügt.',
          },
          {
            title: 'Eigene Templates',
            desc: 'Erstelle eigene Verarbeitungs-Anweisungen in den Einstellungen unter "Templates".',
          },
          {
            title: 'Sprich natürlich',
            desc: 'Du musst nicht perfekt sprechen. Die KI korrigiert Versprecher und strukturiert deine Gedanken.',
          },
          {
            title: 'Always on Top',
            desc: 'Aktiviere "Always on Top" in den Einstellungen, damit Vision of Language immer sichtbar bleibt.',
          },
        ].map(({ title, desc }) => (
          <div key={title} className="bg-dark-800 rounded-lg p-3">
            <h4 className="text-sm font-medium text-dark-200 mb-1">{title}</h4>
            <p className="text-xs text-dark-400 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    ),
  },
];

export function HelpDialog() {
  const { isHelpOpen, setIsHelpOpen } = useAppStore();
  const [currentStep, setCurrentStep] = useState(0);

  // Refs for focus management
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    setIsHelpOpen(false);
    setCurrentStep(0);
  }, [setIsHelpOpen]);

  const handleNext = () => {
    if (currentStep < tourSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Store trigger and manage focus on open/close
  useEffect(() => {
    if (isHelpOpen) {
      // Store the currently focused element as trigger
      triggerRef.current = document.activeElement as HTMLElement;

      // Focus the close button when dialog opens
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
    } else {
      // Restore focus to trigger element when dialog closes
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
    }
  }, [isHelpOpen]);

  // Handle Escape key to close dialog
  useEffect(() => {
    if (!isHelpOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isHelpOpen, handleClose]);

  // Focus trap - keep focus within the dialog
  const handleFocusTrap = useCallback((e: KeyboardEvent) => {
    if (!isHelpOpen || !dialogRef.current || e.key !== 'Tab') return;

    const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const focusableArray = Array.from(focusableElements).filter(
      (el) => !el.hasAttribute('disabled') && el.offsetParent !== null
    );

    if (focusableArray.length === 0) return;

    const firstElement = focusableArray[0];
    const lastElement = focusableArray[focusableArray.length - 1];

    if (!firstElement || !lastElement) return;

    if (e.shiftKey) {
      // Shift+Tab: if on first element, wrap to last
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab: if on last element, wrap to first
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  }, [isHelpOpen]);

  useEffect(() => {
    if (!isHelpOpen) return;
    document.addEventListener('keydown', handleFocusTrap);
    return () => document.removeEventListener('keydown', handleFocusTrap);
  }, [isHelpOpen, handleFocusTrap]);

  const currentTourStep = tourSteps[currentStep];
  if (!currentTourStep) {
    return null;
  }
  const Icon = currentTourStep.icon;
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === tourSteps.length - 1;

  return (
    <AnimatePresence>
      {isHelpOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Dialog */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-dialog-title"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[420px] md:max-h-[600px] bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-dark-700">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-accent-500/20 flex items-center justify-center">
                  <Icon size={18} className="text-accent-400" />
                </div>
                <div>
                  <h2 id="help-dialog-title" className="text-base font-semibold text-dark-100">{currentTourStep.title}</h2>
                  <p className="text-xs text-dark-500">
                    Schritt {currentStep + 1} von {tourSteps.length}
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                onClick={handleClose}
                aria-label="Close help dialog"
                className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-dark-800">
              <motion.div
                className="h-full bg-accent-500"
                initial={{ width: 0 }}
                animate={{ width: `${((currentStep + 1) / tourSteps.length) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentTourStep.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  {currentTourStep.content}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-4 border-t border-dark-700">
              {/* Step indicators */}
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Help tour steps">
                {tourSteps.map((step, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentStep(index)}
                    aria-label={`Go to step ${index + 1}: ${step.title}`}
                    aria-selected={index === currentStep}
                    role="tab"
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === currentStep
                        ? 'w-6 bg-accent-500'
                        : index < currentStep
                        ? 'bg-accent-500/50'
                        : 'bg-dark-700'
                    }`}
                  />
                ))}
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center gap-2">
                {!isFirstStep && (
                  <button
                    onClick={handlePrev}
                    aria-label="Previous step"
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-dark-300 hover:text-dark-100 hover:bg-dark-800 rounded-lg transition-colors"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                    Zurück
                  </button>
                )}
                {isLastStep ? (
                  <button
                    onClick={handleClose}
                    aria-label="Finish help tour"
                    className="flex items-center gap-1 px-4 py-1.5 text-sm font-medium text-white bg-accent-500 hover:bg-accent-600 rounded-lg transition-colors"
                  >
                    Fertig
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    aria-label="Next step"
                    className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white bg-accent-500 hover:bg-accent-600 rounded-lg transition-colors"
                  >
                    Weiter
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
