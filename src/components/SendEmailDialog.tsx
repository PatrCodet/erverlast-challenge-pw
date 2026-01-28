'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, Send, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { sendEmail } from '@/lib/gmail';
import { getValidToken } from '@/lib/googleAuth';
import { useAppStore } from '@/stores/appStore';
import { useSettings } from '@/hooks/useSettings';
import { saveSettings } from '@/lib/tauri';

/**
 * RFC 5322 compliant email regex (simplified but robust)
 * Validates common email formats while avoiding overly strict patterns
 * that reject valid but unusual addresses
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * More permissive check for edge cases (allows + and other valid chars)
 */
function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return false;
  if (trimmed.length > 254) return false; // RFC 5321 max length
  if (!EMAIL_REGEX.test(trimmed)) return false;

  // Additional checks
  const [localPart, domain] = trimmed.split('@');
  if (!localPart || localPart.length > 64) return false; // RFC 5321
  if (!domain || domain.length > 253) return false;

  return true;
}

interface SendEmailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialTo?: string;
  initialSubject: string;
  initialBody: string;
}

interface ValidationState {
  email: { valid: boolean; message: string };
  subject: { warning: boolean; message: string };
}

export function SendEmailDialog({ isOpen, onClose, onSuccess, initialTo, initialSubject, initialBody }: SendEmailDialogProps) {
  const [to, setTo] = useState(initialTo || '');
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [sending, setSending] = useState(false);
  const [touched, setTouched] = useState({ email: false, subject: false });
  const { settings } = useSettings();
  const { updateSettings } = useAppStore();

  // Reset form when dialog opens with new initial values
  useEffect(() => {
    if (isOpen) {
      setTo(initialTo || '');
      setSubject(initialSubject);
      setBody(initialBody);
      setTouched({ email: false, subject: false });
    }
  }, [isOpen, initialTo, initialSubject, initialBody]);

  // Validate inputs
  const validate = useCallback((): ValidationState => {
    const emailValid = isValidEmail(to);
    const emailMessage = !to.trim()
      ? 'Bitte E-Mail-Adresse eingeben'
      : !emailValid
        ? 'Ungültiges E-Mail-Format'
        : '';

    const subjectWarning = !subject.trim();
    const subjectMessage = subjectWarning ? 'E-Mail ohne Betreff senden?' : '';

    return {
      email: { valid: emailValid, message: emailMessage },
      subject: { warning: subjectWarning, message: subjectMessage },
    };
  }, [to, subject]);

  const validation = validate();
  const canSend = validation.email.valid && !sending;

  const handleSend = async () => {
    // Mark all fields as touched to show validation errors
    setTouched({ email: true, subject: true });

    if (!validation.email.valid) {
      toast.error(validation.email.message);
      return;
    }

    // Warn about empty subject but allow sending
    if (validation.subject.warning) {
      // User can still send - this is just a visual warning
    }

    setSending(true);
    try {
      const googleOAuth = settings.googleOAuth ?? { clientId: '', clientSecret: '' };
      const { token, updatedConfig } = await getValidToken(googleOAuth);

      // Persist refreshed tokens if updated
      if (updatedConfig) {
        const newGoogleOAuth = { ...googleOAuth, ...updatedConfig };
        const newSettings = { ...settings, googleOAuth: newGoogleOAuth };
        updateSettings({ googleOAuth: newGoogleOAuth });
        await saveSettings(newSettings);
      }

      const result = await sendEmail(token, to.trim(), subject, body);

      if (result.success) {
        toast.success('Email sent successfully');
        onSuccess?.();
        onClose();
      } else {
        toast.error(result.error || 'Failed to send email');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send email');
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="w-full max-w-lg mx-4 bg-dark-900 border border-dark-700 rounded-xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <h2 className="text-sm font-medium text-dark-100">E-Mail senden</h2>
              <button
                onClick={onClose}
                className="p-1 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Form */}
            <div className="p-4 space-y-3">
              {/* Email Address Field */}
              <div>
                <label className="block text-xs text-dark-400 mb-1">An (To)</label>
                <input
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  placeholder="empfaenger@example.com"
                  aria-invalid={touched.email && !validation.email.valid}
                  aria-describedby={touched.email && !validation.email.valid ? 'email-error' : undefined}
                  className={`w-full px-3 py-2 bg-dark-800 border rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none transition-colors ${
                    touched.email && !validation.email.valid
                      ? 'border-red-500 focus:border-red-400'
                      : 'border-dark-600 focus:border-accent-500'
                  }`}
                  autoFocus
                />
                {touched.email && !validation.email.valid && (
                  <p id="email-error" className="flex items-center gap-1 mt-1 text-xs text-red-400">
                    <AlertCircle size={12} />
                    {validation.email.message}
                  </p>
                )}
              </div>

              {/* Subject Field */}
              <div>
                <label className="block text-xs text-dark-400 mb-1">Betreff (Subject)</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, subject: true }))}
                  placeholder="Betreff eingeben..."
                  className={`w-full px-3 py-2 bg-dark-800 border rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none transition-colors ${
                    touched.subject && validation.subject.warning
                      ? 'border-yellow-500/50 focus:border-yellow-400'
                      : 'border-dark-600 focus:border-accent-500'
                  }`}
                />
                {touched.subject && validation.subject.warning && (
                  <p className="flex items-center gap-1 mt-1 text-xs text-yellow-400/80">
                    <AlertCircle size={12} />
                    {validation.subject.message}
                  </p>
                )}
              </div>

              {/* Body Field */}
              <div>
                <label className="block text-xs text-dark-400 mb-1">Nachricht (Body)</label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Nachricht eingeben..."
                  rows={10}
                  className="w-full px-3 py-2 bg-dark-800 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 resize-none"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-dark-700">
              <button
                onClick={onClose}
                disabled={sending}
                className="px-3 py-1.5 text-sm text-dark-300 hover:text-dark-100 transition-colors"
              >
                Abbrechen
              </button>
              <button
                onClick={handleSend}
                disabled={!canSend}
                className="flex items-center gap-2 px-4 py-1.5 text-sm bg-accent-500 hover:bg-accent-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Senden
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
