'use client';

import { motion } from 'framer-motion';
import { GemColor } from '@/types/game';
import { GEM_TOKEN_IMAGES } from '@/lib/gameData';

interface FlyingChipProps {
  color: GemColor;
  startPos: { x: number; y: number };
  endPos: { x: number; y: number };
  onComplete: () => void;
  delay?: number;
}

export default function FlyingChip({ color, startPos, endPos, onComplete, delay = 0 }: FlyingChipProps) {
  return (
    <motion.div
      initial={{
        x: startPos.x,
        y: startPos.y,
        scale: 1,
        opacity: 1,
      }}
      animate={{
        x: endPos.x,
        y: endPos.y,
        scale: 0.4,
        opacity: [0.8, 0.8, 0.8, 0],
      }}
      transition={{
        duration: 0.6,
        delay,
        ease: [0.42, 0, 0.58, 1],
      }}
      onAnimationComplete={onComplete}
      className="fixed top-0 left-0 z-110 w-12 h-12 rounded-full flex items-center justify-center pointer-events-none"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={GEM_TOKEN_IMAGES[color]}
        alt={color}
        className="w-full h-full object-contain drop-shadow-lg"
        draggable={false}
      />
    </motion.div>
  );
}
