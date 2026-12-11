import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';

export function DeliveryAnimation({ label = 'Confirmed' }) {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
    >
      <motion.span
        initial={{ rotate: -20, scale: 0.7 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
      </motion.span>
      <span>{label}</span>
    </motion.div>
  );
}
