'use client';

import { useState, useCallback } from 'react';
import { Mic, Square, RotateCcw, Check, User, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import {
  enrollSpeaker,
  generateSpeakerColor,
} from '@/lib/speakerIdentification';
import type { SpeakerProfile } from '@/types';

interface SpeakerEnrollmentProps {
  isOpen: boolean;
  onClose: () => void;
  onEnrolled: (profile: SpeakerProfile) => void;
  existingSpeakers: SpeakerProfile[];
}

const SAMPLE_TEXTS = [
  'The quick brown fox jumps over the lazy dog.',
  'Hello, my name is [Your Name] and I am enrolling my voice for speaker recognition.',
  'Pack my box with five dozen liquor jugs.',
];

type EnrollmentStep = 'name' | 'record' | 'confirm';

export function SpeakerEnrollment({
  isOpen,
  onClose,
  onEnrolled,
  existingSpeakers,
}: SpeakerEnrollmentProps) {
  const [step, setStep] = useState<EnrollmentStep>('name');
  const [speakerName, setSpeakerName] = useState('');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [sampleTextIndex, setSampleTextIndex] = useState(0);

  const { isRecording, duration, startRecording, stopRecording } =
    useAudioRecorder({
      maxDuration: 30,
      onMaxDurationReached: async () => {
        const blob = await stopRecording();
        if (blob) {
          setAudioBlob(blob);
          setAudioUrl(URL.createObjectURL(blob));
        }
      },
    });

  const handleStartRecording = useCallback(async () => {
    try {
      await startRecording();
    } catch {
      toast.error('Failed to start recording');
    }
  }, [startRecording]);

  const handleStopRecording = useCallback(async () => {
    const blob = await stopRecording();
    if (blob) {
      setAudioBlob(blob);
      setAudioUrl(URL.createObjectURL(blob));
    }
  }, [stopRecording]);

  const handleReRecord = useCallback(() => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
  }, [audioUrl]);

  const handleClose = useCallback(() => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setStep('name');
    setSpeakerName('');
    setAudioBlob(null);
    setAudioUrl(null);
    setSampleTextIndex(0);
    onClose();
  }, [audioUrl, onClose]);

  const handleNameSubmit = () => {
    if (!speakerName.trim()) {
      toast.error('Please enter a name');
      return;
    }

    if (existingSpeakers.some((s) => s.name.toLowerCase() === speakerName.toLowerCase())) {
      toast.error('A speaker with this name already exists');
      return;
    }

    setStep('record');
  };

  const handleEnroll = useCallback(async () => {
    if (!audioBlob) {
      toast.error('No audio recorded');
      return;
    }

    setIsEnrolling(true);

    try {
      const id = `speaker-${Date.now()}`;
      const profile = await enrollSpeaker(id, speakerName, audioBlob);
      profile.color = generateSpeakerColor();

      toast.success(`${speakerName} has been enrolled`);
      onEnrolled(profile);
      handleClose();
    } catch (err) {
      console.error('Enrollment failed:', err);
      toast.error('Failed to enroll speaker');
    } finally {
      setIsEnrolling(false);
    }
  }, [audioBlob, speakerName, onEnrolled, handleClose]);

  const formatDuration = (seconds: number): string => {
    return `${seconds.toString().padStart(2, '0')}s`;
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50"
        onClick={handleClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
          <div className="flex items-center gap-2">
            <User size={18} className="text-accent-400" />
            <h2 className="text-lg font-semibold text-dark-100">
              Speaker Enrollment
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Step indicator */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {['name', 'record', 'confirm'].map((s, i) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step === s
                      ? 'bg-accent-500 text-white'
                      : i < ['name', 'record', 'confirm'].indexOf(step)
                        ? 'bg-green-500 text-white'
                        : 'bg-dark-700 text-dark-400'
                  }`}
                >
                  {i < ['name', 'record', 'confirm'].indexOf(step) ? (
                    <Check size={14} />
                  ) : (
                    i + 1
                  )}
                </div>
                {i < 2 && (
                  <div
                    className={`w-8 h-0.5 ${
                      i < ['name', 'record', 'confirm'].indexOf(step)
                        ? 'bg-green-500'
                        : 'bg-dark-700'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Step 1: Enter Name */}
          {step === 'name' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-200 mb-1.5">
                  Speaker Name
                </label>
                <input
                  type="text"
                  value={speakerName}
                  onChange={(e) => setSpeakerName(e.target.value)}
                  placeholder="Enter the speaker's name"
                  className="w-full px-3 py-2 bg-dark-900 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500"
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
                />
              </div>
              <button
                onClick={handleNameSubmit}
                className="w-full px-4 py-2.5 bg-accent-500 hover:bg-accent-600 rounded-lg text-white font-medium transition-colors"
              >
                Continue
              </button>
            </div>
          )}

          {/* Step 2: Record Sample */}
          {step === 'record' && (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-sm text-dark-300 mb-2">
                  Please read the following text aloud:
                </p>
                <div className="bg-dark-900 rounded-lg p-4 mb-4">
                  <p className="text-dark-100 italic">
                    "{SAMPLE_TEXTS[sampleTextIndex]}"
                  </p>
                </div>
                <button
                  onClick={() =>
                    setSampleTextIndex((i) => (i + 1) % SAMPLE_TEXTS.length)
                  }
                  className="text-xs text-accent-400 hover:text-accent-300"
                >
                  Try a different text
                </button>
              </div>

              <div className="flex justify-center">
                {!audioBlob ? (
                  <button
                    onClick={isRecording ? handleStopRecording : handleStartRecording}
                    className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors ${
                      isRecording
                        ? 'bg-red-500 hover:bg-red-600'
                        : 'bg-accent-500 hover:bg-accent-600'
                    }`}
                  >
                    {isRecording ? (
                      <Square size={32} fill="white" />
                    ) : (
                      <Mic size={32} className="text-white" />
                    )}
                  </button>
                ) : (
                  <div className="flex items-center gap-4">
                    <audio src={audioUrl!} controls className="h-10" />
                    <button
                      onClick={handleReRecord}
                      className="p-2 rounded-lg bg-dark-700 hover:bg-dark-600 text-dark-200"
                    >
                      <RotateCcw size={20} />
                    </button>
                  </div>
                )}
              </div>

              {isRecording && (
                <div className="text-center">
                  <span className="text-2xl font-mono text-red-400">
                    {formatDuration(duration)}
                  </span>
                  <p className="text-xs text-dark-500 mt-1">Recording...</p>
                </div>
              )}

              {audioBlob && (
                <button
                  onClick={() => setStep('confirm')}
                  className="w-full px-4 py-2.5 bg-accent-500 hover:bg-accent-600 rounded-lg text-white font-medium transition-colors"
                >
                  Continue
                </button>
              )}
            </div>
          )}

          {/* Step 3: Confirm */}
          {step === 'confirm' && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 rounded-full bg-accent-500/20 flex items-center justify-center mx-auto">
                <User size={32} className="text-accent-400" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-dark-100">{speakerName}</h3>
                <p className="text-sm text-dark-400 mt-1">
                  Ready to enroll this speaker
                </p>
              </div>

              {audioUrl && (
                <audio src={audioUrl} controls className="w-full" />
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setStep('record')}
                  className="flex-1 px-4 py-2.5 bg-dark-700 hover:bg-dark-600 rounded-lg text-dark-200 font-medium transition-colors"
                >
                  Re-record
                </button>
                <button
                  onClick={handleEnroll}
                  disabled={isEnrolling}
                  className="flex-1 px-4 py-2.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 rounded-lg text-white font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {isEnrolling ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Enrolling...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      Enroll Speaker
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
