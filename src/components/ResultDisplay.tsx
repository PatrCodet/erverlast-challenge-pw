'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Copy, Check, Download, ClipboardPaste, ChevronDown, Loader2, CalendarPlus, Send, StickyNote } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { useSettings } from '@/hooks/useSettings';
import { copyToClipboard, autoPaste, saveSettings } from '@/lib/tauri';
import { exportToFile, formatForExport, generateFileName, type ExportFormat } from '@/lib/export';
import { QuickActions } from './QuickActions';
import { getEnabledIntegrations } from '@/lib/integrations';
import { applyFollowUp } from '@/lib/followUpQuestions';
import { isGoogleConnected, getValidToken } from '@/lib/googleAuth';
import { parseEventFromText, createGoogleCalendarEvent } from '@/lib/googleCalendar';
import { parseEmailContent } from '@/lib/gmail';
import { SendEmailDialog } from './SendEmailDialog';
import { SaveNoteDialog } from './SaveNoteDialog';

// Color palette for speakers
const SPEAKER_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

function getSpeakerColor(speakerId: string): string {
  const index = speakerId.charCodeAt(0) % SPEAKER_COLORS.length;
  return SPEAKER_COLORS[index] ?? '#888888';
}

export function ResultDisplay() {
  const { enrichedResult, selectedMode, followUpQuestions, diarizedResult, setEnrichedResult, setFollowUpQuestions, updateSettings } = useAppStore();
  const { settings, apiKey } = useSettings();
  const [copied, setCopied] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [applyingFollowUp, setApplyingFollowUp] = useState<string | null>(null);
  const [addingToCalendar, setAddingToCalendar] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const googleOAuth = settings.googleOAuth ?? { clientId: '', clientSecret: '' };
  const googleConnected = isGoogleConnected(googleOAuth);

  // Auto-resize textarea
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, []);

  useEffect(() => {
    adjustTextareaHeight();
  }, [enrichedResult, adjustTextareaHeight]);

  if (!enrichedResult) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-dark-850 rounded-xl border border-dark-700" data-tour="result-display">
        <p className="text-dark-500 text-sm text-center">
          Nimm eine Sprachnachricht auf, um das Ergebnis hier zu sehen
        </p>
      </div>
    );
  }

  const handleCopy = async (): Promise<void> => {
    try {
      await copyToClipboard(enrichedResult);
      // Only show success state after confirmed copy
      setCopied(true);
      toast.success('Copied to clipboard');
      // Reset copied state after delay
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      // Ensure copied state is false on error
      setCopied(false);
      toast.error('Failed to copy to clipboard');
      console.error('Copy error:', error);
    }
  };

  const handleAutoPaste = async () => {
    try {
      const result = await autoPaste(enrichedResult);
      if (result.pasted) {
        toast.success('Pasted to active window');
      } else if (result.copied) {
        toast.success('Copied to clipboard (use Ctrl+V to paste)');
      }
    } catch (error) {
      toast.error('Failed to auto-paste');
      console.error('Auto-paste error:', error);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    try {
      const content = formatForExport(enrichedResult, format, selectedMode);
      const fileName = generateFileName(selectedMode);
      const success = await exportToFile(content, format, fileName);

      if (success) {
        toast.success(`Exported as ${format.toUpperCase()}`);
      }
    } catch (error) {
      toast.error('Failed to export');
      console.error('Export error:', error);
    }
    setShowExportMenu(false);
  };

  const handleFollowUp = async (instruction: string) => {
    if (!apiKey || applyingFollowUp) return;

    setApplyingFollowUp(instruction);
    try {
      const refined = await applyFollowUp(enrichedResult, instruction, apiKey);
      setEnrichedResult(refined);
      setFollowUpQuestions([]);
      toast.success('Refinement applied');
    } catch {
      toast.error('Failed to apply refinement');
    } finally {
      setApplyingFollowUp(null);
    }
  };

  const handleAddToCalendar = async () => {
    if (!apiKey || !googleConnected || addingToCalendar) return;

    setAddingToCalendar(true);
    try {
      const { token, updatedConfig } = await getValidToken(googleOAuth);

      if (updatedConfig) {
        const newGoogleOAuth = { ...googleOAuth, ...updatedConfig };
        const newSettings = { ...settings, googleOAuth: newGoogleOAuth };
        updateSettings({ googleOAuth: newGoogleOAuth });
        await saveSettings(newSettings);
      }

      const eventDetails = await parseEventFromText(enrichedResult, apiKey);
      const result = await createGoogleCalendarEvent(token, eventDetails);
      toast.success(`Event "${result.summary}" erstellt!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create calendar event');
    } finally {
      setAddingToCalendar(false);
    }
  };

  const handleOpenEmailDialog = () => {
    setIsEmailDialogOpen(true);
  };

  const emailParsed = selectedMode === 'email' ? parseEmailContent(enrichedResult) : { subject: '', body: '' };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-dark-850 rounded-xl border border-dark-700 overflow-hidden" data-tour="result-display">
      {/* Header with actions */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-dark-700 bg-dark-800/50">
        <span id="result-heading" className="text-xs font-medium text-dark-400 uppercase tracking-wide">
          Result
        </span>

        <div className="flex items-center gap-1" role="toolbar" aria-label="Result actions">
          {/* Save to Notes button */}
          <button
            onClick={() => setIsNoteDialogOpen(true)}
            aria-label="Save to Notes"
            className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
            title="Als Notiz speichern"
          >
            <StickyNote size={14} aria-hidden="true" />
          </button>

          {/* Add to Google Calendar button */}
          {googleConnected && (
            <button
              onClick={handleAddToCalendar}
              disabled={addingToCalendar}
              aria-label="Add to Google Calendar"
              className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors disabled:opacity-50"
              title="Add to Google Calendar"
            >
              {addingToCalendar ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <CalendarPlus size={14} aria-hidden="true" />
              )}
            </button>
          )}

          {/* Send Email button */}
          {selectedMode === 'email' && googleConnected && (
            <button
              onClick={handleOpenEmailDialog}
              aria-label="Send as Email"
              className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              title="Send as Email via Gmail"
            >
              <Send size={14} aria-hidden="true" />
            </button>
          )}

          {/* Auto-paste button (if enabled) */}
          {settings.autoPasteEnabled && (
            <button
              onClick={handleAutoPaste}
              aria-label="Auto-paste to active window"
              className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              title="Auto-paste to active window (Ctrl+Shift+V)"
            >
              <ClipboardPaste size={14} aria-hidden="true" />
            </button>
          )}

          {/* Copy button */}
          <button
            onClick={handleCopy}
            aria-label={copied ? "Copied to clipboard" : "Copy to clipboard"}
            className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
            title="Copy to clipboard"
          >
            {copied ? (
              <Check size={14} className="text-green-400" aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
          </button>

          {/* Export dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              aria-label="Export options"
              aria-expanded={showExportMenu}
              aria-haspopup="menu"
              className="flex items-center gap-1 p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              title="Export"
            >
              <Download size={14} aria-hidden="true" />
              <ChevronDown size={10} aria-hidden="true" />
            </button>

            <AnimatePresence>
              {showExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowExportMenu(false)}
                  />
                  <motion.div
                    role="menu"
                    aria-label="Export format options"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute right-0 top-full mt-1 z-20 bg-dark-800 border border-dark-600 rounded-lg shadow-lg overflow-hidden min-w-[120px]"
                  >
                    <button
                      role="menuitem"
                      onClick={() => handleExport('md')}
                      className="w-full px-3 py-2 text-left text-sm text-dark-200 hover:bg-dark-700 transition-colors"
                    >
                      Export as .md
                    </button>
                    <button
                      role="menuitem"
                      onClick={() => handleExport('txt')}
                      className="w-full px-3 py-2 text-left text-sm text-dark-200 hover:bg-dark-700 transition-colors"
                    >
                      Export as .txt
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Content */}
      <div
        className="flex-1 overflow-y-auto p-4"
        role="region"
        aria-labelledby="result-heading"
        aria-live="polite"
        aria-atomic="true"
      >
        {/* Email Recipient Field - at TOP in email mode */}
        {selectedMode === 'email' && (
          <div className="mb-4 pb-3 border-b border-dark-700">
            <label className="block text-xs text-dark-400 mb-1.5">Empfänger (To)</label>
            <div className="flex gap-2">
              <input
                type="email"
                value={emailRecipient}
                onChange={(e) => setEmailRecipient(e.target.value)}
                placeholder="empfaenger@example.com"
                className="flex-1 px-3 py-2 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 transition-colors"
              />
              {googleConnected ? (
                <button
                  onClick={handleOpenEmailDialog}
                  disabled={!emailRecipient.trim()}
                  className="flex items-center gap-1.5 px-3 py-2 bg-accent-500 hover:bg-accent-600 disabled:bg-dark-600 disabled:text-dark-400 text-white text-sm rounded-lg transition-colors disabled:cursor-not-allowed"
                >
                  <Send size={14} />
                  Senden
                </button>
              ) : (
                <span className="flex items-center px-3 py-2 text-xs text-dark-500">
                  Google nicht verbunden
                </span>
              )}
            </div>
          </div>
        )}

        {/* Diarized Speaker Segments */}
        {diarizedResult && diarizedResult.segments.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3 mb-4"
          >
            {diarizedResult.segments.map((seg, i) => (
              <div key={i} className="flex gap-2">
                <span
                  className="font-medium text-sm shrink-0 min-w-[80px]"
                  style={{ color: seg.speakerId ? getSpeakerColor(seg.speakerId) : '#888' }}
                >
                  [{seg.speakerName}]:
                </span>
                <span className="text-dark-200 text-sm">{seg.text}</span>
              </div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <textarea
              ref={textareaRef}
              value={enrichedResult}
              onChange={(e) => {
                setEnrichedResult(e.target.value);
                adjustTextareaHeight();
              }}
              placeholder="Ergebnis hier bearbeiten..."
              className="w-full bg-transparent text-dark-200 font-mono text-sm leading-relaxed resize-none outline-none border-none min-h-[100px]"
              style={{ overflow: 'hidden' }}
            />
          </motion.div>
        )}

        {/* Follow-up Questions */}
        {followUpQuestions.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-dark-700" role="group" aria-label="Refinement options">
            <span className="text-xs text-dark-500 w-full mb-1" id="refine-label">Refine:</span>
            {followUpQuestions.map((q, i) => (
              <button
                key={i}
                onClick={() => handleFollowUp(q)}
                disabled={!!applyingFollowUp}
                aria-label={`Apply refinement: ${q}`}
                aria-busy={applyingFollowUp === q}
                className="flex items-center gap-1 px-3 py-1.5 text-xs bg-dark-800 hover:bg-dark-700 disabled:opacity-50 rounded-full text-dark-300 transition-colors"
              >
                {applyingFollowUp === q && <Loader2 size={12} className="animate-spin" aria-hidden="true" />}
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Email Send Action - prominent button for email mode */}
        {selectedMode === 'email' && googleConnected && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-dark-700">
            <span className="text-xs text-dark-500 self-center mr-1">Senden:</span>
            <button
              onClick={handleOpenEmailDialog}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors bg-accent-500 hover:bg-accent-600 text-white border border-accent-400"
            >
              <Send size={14} />
              E-Mail senden
            </button>
          </div>
        )}

        {/* Quick Actions for Integrations - hide calendar in email mode */}
        {getEnabledIntegrations(settings.integrations).length > 0 && selectedMode !== 'email' && (
          <QuickActions
            integrations={settings.integrations}
            title={`${selectedMode} - ${new Date().toLocaleString()}`}
            content={enrichedResult}
            googleOAuth={googleOAuth}
            apiKey={apiKey}
          />
        )}
      </div>

      {/* Email Send Dialog */}
      <SendEmailDialog
        isOpen={isEmailDialogOpen}
        onClose={() => setIsEmailDialogOpen(false)}
        onSuccess={() => {
          setEnrichedResult('');
          setEmailRecipient('');
        }}
        initialTo={emailRecipient}
        initialSubject={emailParsed.subject}
        initialBody={emailParsed.body}
      />

      {/* Save Note Dialog */}
      <SaveNoteDialog
        isOpen={isNoteDialogOpen}
        onClose={() => setIsNoteDialogOpen(false)}
        onSuccess={() => {
          setEnrichedResult('');
        }}
        initialContent={enrichedResult}
        apiKey={apiKey}
      />
    </div>
  );
}
