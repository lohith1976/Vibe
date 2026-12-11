import React from 'react';
import { motion } from 'framer-motion';

export function Visualizer({ isPlaying = true, barCount = 4, className = '' }) {
  // Pure monochrome bar heights and animation cycles
  const barVariants = {
    playing: (i) => ({
      scaleY: [0.25, 1.0, 0.4, 0.85, 0.3],
      transition: {
        duration: 0.8 + (i % 3) * 0.2,
        repeat: Infinity,
        repeatType: 'reverse',
        ease: 'easeInOut',
        delay: i * 0.12,
      },
    }),
    paused: {
      scaleY: 0.25,
      transition: {
        duration: 0.3,
      },
    },
  };

  return (
    <div className={`flex items-end justify-center gap-[2.5px] h-4 ${className}`}>
      {Array.from({ length: barCount }).map((_, idx) => (
        <motion.span
          key={idx}
          custom={idx}
          variants={barVariants}
          animate={isPlaying ? 'playing' : 'paused'}
          className="w-[2px] h-full origin-bottom rounded-full bg-white/70"
        />
      ))}
    </div>
  );
}
