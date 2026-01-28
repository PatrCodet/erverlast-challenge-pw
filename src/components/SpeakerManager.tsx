'use client';

import { useState } from 'react';
import { X, Plus, Trash2, User, Users, Play, Pause } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import type { SpeakerProfile } from '@/types';
import { deleteSpeakerEnrollment, getSpeakerEnrollmentAudio } from '@/lib/speakerIdentification';
import { SpeakerEnrollment } from './SpeakerEnrollment';
import { formatDistanceToNow } from 'date-fns';

interface SpeakerManagerProps {
  isOpen: boolean;
  onClose: () => void;
  speakers: SpeakerProfile[];
  onSpeakersChange: (speakers: SpeakerProfile[]) => void;
}

export function SpeakerManager({
  isOpen,
  onClose,
  speakers,
  onSpeakersChange,
}: SpeakerManagerProps) {
  const [showEnrollment, setShowEnrollment] = useState(false);
  const [playingSpeakerId, setPlayingSpeakerId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const handleDelete = async (speaker: SpeakerProfile) => {
    try {
      await deleteSpeakerEnrollment(speaker.id);
      const newSpeakers = speakers.filter((s) => s.id !== speaker.id);
      onSpeakersChange(newSpeakers);
      toast.success(`${speaker.name} has been removed`);
    } catch {
      toast.error('Failed to delete speaker');
    }
  };

  const handleEnrolled = (profile: SpeakerProfile) => {
    onSpeakersChange([...speakers, profile]);
    setShowEnrollment(false);
  };

  const handlePlaySample = async (speaker: SpeakerProfile) => {
    if (playingSpeakerId === speaker.id) {
      // Stop playing
      if (audioElement) {
        audioElement.pause();
        audioElement.currentTime = 0;
      }
      setPlayingSpeakerId(null);
      return;
    }

    try {
      const audioData = await getSpeakerEnrollmentAudio(speaker.id);
      const blob = new Blob([audioData.buffer as ArrayBuffer], { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);

      const audio = new Audio(url);
      audio.onended = () => {
        setPlayingSpeakerId(null);
        URL.revokeObjectURL(url);
      };

      if (audioElement) {
        audioElement.pause();
      }

      audio.play();
      setAudioElement(audio);
      setPlayingSpeakerId(speaker.id);
    } catch {
      toast.error('Failed to play audio sample');
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-accent-400" />
            <h2 className="text-lg font-semibold text-dark-100">
              Speaker Management
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {speakers.length === 0 ? (
            <div className="text-center py-8 text-dark-500">
              <Users size={48} className="mx-auto mb-3 opacity-50" />
              <p className="text-sm">No speakers enrolled</p>
              <p className="text-xs mt-1 opacity-75">
                Enroll speakers to enable speaker identification
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {speakers.map((speaker) => (
                <div
                  key={speaker.id}
                  className="flex items-center justify-between p-3 bg-dark-900 rounded-lg border border-dark-700"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: speaker.color
                          ? `${speaker.color}20`
                          : 'rgba(139, 92, 246, 0.2)',
                      }}
                    >
                      <User
                        size={20}
                        style={{ color: speaker.color || '#8B5CF6' }}
                      />
                    </div>
                    <div>
                      <p className="font-medium text-dark-100">{speaker.name}</p>
                      <p className="text-xs text-dark-500">
                        Enrolled{' '}
                        {formatDistanceToNow(speaker.enrolledAt, {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handlePlaySample(speaker)}
                      className="p-2 rounded hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
                      title="Play sample"
                    >
                      {playingSpeakerId === speaker.id ? (
                        <Pause size={16} />
                      ) : (
                        <Play size={16} />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(speaker)}
                      className="p-2 rounded hover:bg-dark-700 text-dark-400 hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-dark-700">
          <button
            onClick={() => setShowEnrollment(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-accent-500 hover:bg-accent-600 rounded-lg text-white font-medium transition-colors"
          >
            <Plus size={16} />
            Enroll New Speaker
          </button>
        </div>
      </motion.div>

      {/* Enrollment Dialog */}
      <SpeakerEnrollment
        isOpen={showEnrollment}
        onClose={() => setShowEnrollment(false)}
        onEnrolled={handleEnrolled}
        existingSpeakers={speakers}
      />
    </AnimatePresence>
  );
}
