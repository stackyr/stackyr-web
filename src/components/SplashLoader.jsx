import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export function SplashLoader({ siteName = 'STACKYR Web' }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 780);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.2, 0.8, 0.2, 1] } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0a0908] text-[#fff3e6]"
          aria-label="Loading"
        >
          <div className="relative w-20 h-20 flex items-center justify-center mb-6">
            <div className="anim-spin-cw absolute inset-0 rounded-full border border-[#2b241e] border-t-[#ff5a00]" />
            <div className="anim-spin-ccw absolute inset-2.5 rounded-full border border-[#2b241e] border-b-[#ff8a3d]" />
            <svg viewBox="0 0 32 32" className="w-8 h-8">
              <rect width="32" height="32" rx="9" fill="#ff5a00" />
              <path
                d="M8.5 12.2 16 8l7.5 4.2L16 16.4 8.5 12.2Zm0 6L16 22.4l7.5-4.2"
                fill="none"
                stroke="#140800"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <p
            className="text-[22px] font-extrabold tracking-[-0.03em] uppercase text-[#fff3e6]"
            style={{ fontVariationSettings: '"wdth" 75' }}
          >
            {siteName}
          </p>
          <div className="mt-4 w-36 h-[2px] rounded-full bg-[#2b241e] overflow-hidden">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: 0.72, ease: [0.2, 0.8, 0.2, 1] }}
              className="h-full w-full bg-gradient-to-r from-[#ff5a00] to-[#ff8a3d]"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
