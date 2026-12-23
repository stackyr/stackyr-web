import React from 'react';
import { motion } from 'framer-motion';

/**
 * Lightweight GPU-composited scroll reveal wrapper.
 * Uses transform + opacity only with viewport={{ once: true }} for 60-120fps scrolling.
 */
export function Reveal({ children, delay = 0, y = 20, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.02, margin: '0px 0px -24px 0px' }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
