'use client';

import { motion, useAnimationControls } from 'framer-motion';
import { useEffect, useState, useRef } from 'react';

interface ScoreCounterProps {
  score: number;
  className?: string;
}

export default function ScoreCounter({ score, className = '' }: ScoreCounterProps) {
  const [displayScore, setDisplayScore] = useState(score);
  const prevScoreRef = useRef(score);
  const controls = useAnimationControls();

  useEffect(() => {
    if (score === prevScoreRef.current) return;

    const start = prevScoreRef.current;
    const end = score;

    // --- 弹跳动画 ---
    controls.start({
      scale: [1, 1.8, 1.2, 1],
      y: [0, -20, -8, 0],
      filter: [
        'brightness(1) drop-shadow(0 0 0px currentColor)',
        'brightness(2.5) drop-shadow(0 0 12px currentColor)',
        'brightness(1.5) drop-shadow(0 0 6px currentColor)',
        'brightness(1) drop-shadow(0 0 0px currentColor)',
      ],
      transition: { duration: 0.6, ease: 'easeOut' },
    });

    // --- 数字递增效果 ---
    const duration = 500;
    const startTime = performance.now();

    const updateCounter = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutCubic: 先快后慢
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentScore = Math.floor(start + (end - start) * eased);

      setDisplayScore(currentScore);

      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      } else {
        prevScoreRef.current = score;
      }
    };

    requestAnimationFrame(updateCounter);
  }, [score, controls]);

  const getScoreColor = (val: number) => {
    if (val >= 12) return 'text-rose-500';
    if (val >= 9) return 'text-orange-500';
    return 'text-white';
  };

  const isRushing = score >= 12;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <motion.span
        animate={controls}
        className={`
          font-black inline-block
          ${getScoreColor(displayScore)}
          ${isRushing ? 'animate-pulse' : ''}
        `}
        style={{
          textShadow: score >= 9 ? '0 0 8px currentColor' : 'none',
        }}
      >
        {displayScore}
      </motion.span>
    </div>
  );
}
