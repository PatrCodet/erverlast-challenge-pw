'use client';

import { HelpCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/stores/appStore';

export function HelpButton() {
  const { setIsHelpOpen } = useAppStore();

  return (
    <motion.button
      onClick={() => setIsHelpOpen(true)}
      aria-label="Help"
      data-tour="help-button"
      className="fixed bottom-4 right-4 z-30 w-10 h-10 rounded-full bg-dark-800 border border-dark-700 shadow-lg flex items-center justify-center text-dark-400 hover:text-accent-400 hover:border-accent-500/50 hover:bg-dark-700 transition-all"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      title="Help"
    >
      <HelpCircle size={20} />
    </motion.button>
  );
}
