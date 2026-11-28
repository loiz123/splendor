'use client';

import { GemColor } from '@/types/game';
import { GEM_TOKEN_IMAGES } from '@/lib/gameData';
import { motion } from 'framer-motion';

interface ChipProps {
  color: GemColor;
  count: number;
  size?: 'sm' | 'md' | 'lg';
  sizeMd?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  disabled?: boolean;
}

export default function Chip({ color, count, size = 'md', sizeMd, onClick, disabled }: ChipProps) {
  const sizeClasses = {
    sm: 'w-10 h-10 text-sm',
    md: 'w-16 h-16 text-lg',
    lg: 'w-24 h-24 text-2xl',
  };

  const mdSizeClasses = sizeMd
    ? {
        sm: 'md:w-10 md:h-10 md:text-sm',
        md: 'md:w-16 md:h-16 md:text-lg',
        lg: 'md:w-24 md:h-24 md:text-2xl',
      }[sizeMd]
    : '';

  return (
    <motion.div
      whileHover={!disabled && onClick ? { scale: 1.05, y: -4 } : {}}
      whileTap={!disabled && onClick ? { scale: 0.95 } : {}}
      onClick={!disabled ? onClick : undefined}
      className={`
        relative flex items-center justify-center rounded-full cursor-pointer select-none
        ${sizeClasses[size]} ${mdSizeClasses}
        ${disabled ? 'opacity-50 cursor-not-allowed! grayscale-25' : ''}
      `}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={GEM_TOKEN_IMAGES[color]}
        alt={color}
        className="w-full h-full object-contain drop-shadow-md pointer-events-none"
        draggable={false}
      />

      {count > 0 && (
        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 md:h-6 md:w-6 items-center justify-center rounded-full bg-slate-900 text-white text-[10px] font-bold border-2 border-white shadow-sm">
          {count}
        </span>
      )}
    </motion.div>
  );
}
