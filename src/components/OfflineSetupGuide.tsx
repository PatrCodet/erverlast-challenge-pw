'use client';

import { useState, useEffect } from 'react';
import { X, Download, FolderOpen, CheckCircle, AlertCircle, ExternalLink, Wrench } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { checkModelExists, getModelsDirectory, isWhisperAvailable } from '@/lib/tauri';

interface OfflineSetupGuideProps {
  isOpen: boolean;
  onClose: () => void;
  selectedModel: string;
}

const MODELS = [
  {
    id: 'base.en',
    name: 'Base (English)',
    size: '142 MB',
    description: 'Fast, English only. Recommended for most users.',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin',
  },
  {
    id: 'base',
    name: 'Base (Multilingual)',
    size: '142 MB',
    description: 'Fast, supports multiple languages.',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
  },
  {
    id: 'small.en',
    name: 'Small (English)',
    size: '466 MB',
    description: 'Better accuracy, English only.',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin',
  },
  {
    id: 'small',
    name: 'Small (Multilingual)',
    size: '466 MB',
    description: 'Better accuracy, supports multiple languages.',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
  },
];

export function OfflineSetupGuide({ isOpen, onClose, selectedModel }: OfflineSetupGuideProps) {
  const [modelsDir, setModelsDir] = useState('');
  const [modelStatus, setModelStatus] = useState<Record<string, boolean>>({});
  const [checking, setChecking] = useState(false);
  const [whisperEnabled, setWhisperEnabled] = useState<boolean | null>(null);

  // Load info when dialog opens
  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;

    const loadInfo = async () => {
      setChecking(true);
      try {
        // Check if whisper is compiled in
        const available = await isWhisperAvailable();
        if (isCancelled) return;
        setWhisperEnabled(available);

        const dir = await getModelsDirectory();
        if (isCancelled) return;
        setModelsDir(dir);

        // Check which models exist
        const status: Record<string, boolean> = {};
        for (const model of MODELS) {
          if (isCancelled) return;
          status[model.id] = await checkModelExists(model.id);
        }
        if (isCancelled) return;
        setModelStatus(status);
      } catch (error) {
        if (!isCancelled) {
          console.error('Failed to load model info:', error);
        }
      }
      if (!isCancelled) {
        setChecking(false);
      }
    };

    loadInfo();

    return () => {
      isCancelled = true;
    };
  }, [isOpen]);

  // Refresh function for manual reload
  const refreshModelStatus = async () => {
    setChecking(true);
    try {
      const available = await isWhisperAvailable();
      setWhisperEnabled(available);

      const dir = await getModelsDirectory();
      setModelsDir(dir);

      const status: Record<string, boolean> = {};
      for (const model of MODELS) {
        status[model.id] = await checkModelExists(model.id);
      }
      setModelStatus(status);
    } catch (error) {
      console.error('Failed to load model info:', error);
    }
    setChecking(false);
  };

  const handleDownload = (url: string) => {
    window.open(url, '_blank');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-50"
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed inset-x-4 bottom-4 top-auto max-h-[85vh] bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <h2 className="text-lg font-semibold text-dark-100">Offline Transcription Setup</h2>
              <button
                onClick={onClose}
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Whisper Status */}
              {whisperEnabled === false && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Wrench size={16} className="text-red-400" />
                    <h3 className="text-sm font-medium text-red-300">Build Required</h3>
                  </div>
                  <p className="text-xs text-red-200/80 leading-relaxed">
                    Offline transcription requires the app to be recompiled with LLVM installed.
                    This is a one-time setup for developers.
                  </p>

                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-medium text-dark-200">Steps to enable:</p>
                    <ol className="text-xs text-dark-400 space-y-1.5 list-decimal list-inside">
                      <li>Download and install LLVM from the link below</li>
                      <li>Add LLVM to your system PATH (the installer can do this)</li>
                      <li>Set environment variable: <code className="bg-dark-800 px-1 rounded">LIBCLANG_PATH=C:\Program Files\LLVM\bin</code></li>
                      <li>Rebuild the app with: <code className="bg-dark-800 px-1 rounded">npm run tauri build -- --features whisper</code></li>
                    </ol>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <a
                      href="https://github.com/llvm/llvm-project/releases"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-dark-700 hover:bg-dark-600 rounded-md text-xs text-dark-200 transition-colors"
                    >
                      <Download size={12} />
                      Download LLVM
                    </a>
                    <a
                      href="https://rust-lang.github.io/rust-bindgen/requirements.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-dark-700 hover:bg-dark-600 rounded-md text-xs text-dark-200 transition-colors"
                    >
                      <ExternalLink size={12} />
                      Setup Guide
                    </a>
                  </div>
                </div>
              )}

              {whisperEnabled === true && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={16} className="text-green-400" />
                    <span className="text-sm font-medium text-green-300">Whisper is enabled</span>
                  </div>
                  <p className="text-xs text-green-200/70 mt-1">
                    The app is compiled with offline transcription support.
                  </p>
                </div>
              )}

              {/* Introduction */}
              <div className="bg-dark-900/50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-dark-200 mb-2">How it works</h3>
                <p className="text-xs text-dark-400 leading-relaxed">
                  Offline transcription uses Whisper, an open-source speech recognition model by OpenAI.
                  You need to download a model file once, then transcription works without internet.
                </p>
              </div>

              {/* Models Directory */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-dark-200">
                  Models Directory
                </label>
                <div className="flex items-center gap-2 p-3 bg-dark-900 rounded-lg border border-dark-700">
                  <FolderOpen size={16} className="text-dark-400 flex-shrink-0" />
                  <code className="text-xs text-dark-300 break-all flex-1">
                    {modelsDir || 'Loading...'}
                  </code>
                </div>
                <p className="text-xs text-dark-500">
                  Download model files and place them in this folder.
                </p>
              </div>

              {/* Available Models */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-dark-200">
                  Available Models
                </label>

                {MODELS.map((model) => (
                  <div
                    key={model.id}
                    className={`p-3 rounded-lg border transition-colors ${
                      selectedModel === model.id
                        ? 'bg-accent-500/10 border-accent-500/50'
                        : 'bg-dark-900 border-dark-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-dark-200">{model.name}</span>
                          <span className="text-xs text-dark-500">({model.size})</span>
                          {modelStatus[model.id] && (
                            <CheckCircle size={14} className="text-green-500" />
                          )}
                        </div>
                        <p className="text-xs text-dark-400 mt-1">{model.description}</p>
                      </div>

                      <button
                        onClick={() => handleDownload(model.url)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-dark-700 hover:bg-dark-600 rounded-md text-xs text-dark-200 transition-colors"
                      >
                        <Download size={12} />
                        Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Instructions */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-dark-200">
                  Setup Instructions
                </label>

                <div className="space-y-2">
                  {[
                    'Click "Download" on your preferred model',
                    `Save the .bin file to: ${modelsDir}`,
                    'Restart the app or switch to offline mode in settings',
                    'Start recording - transcription will work offline',
                  ].map((step, index) => (
                    <div key={index} className="flex items-start gap-3 text-xs">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-dark-700 flex items-center justify-center text-dark-400">
                        {index + 1}
                      </span>
                      <span className="text-dark-300 pt-0.5">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Note */}
              <div className="flex items-start gap-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <AlertCircle size={16} className="text-yellow-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-yellow-200/80">
                  Offline mode requires the audio to be converted to WAV format. The app handles this
                  automatically, but processing may be slightly slower than online mode.
                </p>
              </div>

              {/* External Links */}
              <div className="pt-2">
                <a
                  href="https://github.com/ggerganov/whisper.cpp"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-accent-400 hover:text-accent-300"
                >
                  <ExternalLink size={12} />
                  Learn more about Whisper.cpp
                </a>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-dark-700 bg-dark-800/50">
              <button
                onClick={refreshModelStatus}
                disabled={checking}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 rounded-lg text-white font-medium transition-colors"
              >
                {checking ? 'Checking...' : 'Refresh Model Status'}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
