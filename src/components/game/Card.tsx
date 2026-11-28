'use client';

import { motion } from 'framer-motion';
import { DevelopmentCard, BaseGemColor } from '@/types/game';
import { LucideIcon, Diamond, Droplets, Leaf, Flame, Hexagon } from 'lucide-react';

interface CardProps {
  card: DevelopmentCard;
  onClick?: () => void;
  disabled?: boolean;
  canAfford?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const colorConfig: Record<BaseGemColor, { bg: string; icon: LucideIcon; accent: string; darkAccent: string; costDot: string }> = {
  diamond: { bg: 'bg-slate-50', icon: Diamond, accent: 'bg-slate-200', darkAccent: 'dark:bg-slate-200', costDot: 'bg-slate-200' },
  sapphire: { bg: 'bg-blue-50', icon: Droplets, accent: 'bg-blue-500', darkAccent: 'dark:bg-blue-400', costDot: 'bg-blue-500' },
  emerald: { bg: 'bg-emerald-50', icon: Leaf, accent: 'bg-emerald-500', darkAccent: 'dark:bg-emerald-400', costDot: 'bg-emerald-500' },
  ruby: { bg: 'bg-rose-50', icon: Flame, accent: 'bg-rose-500', darkAccent: 'dark:bg-rose-400', costDot: 'bg-rose-500' },
  onyx: { bg: 'bg-slate-50', icon: Hexagon, accent: 'bg-slate-800', darkAccent: 'dark:bg-slate-500', costDot: 'bg-slate-800' },
};

export default function Card({ card, onClick, disabled, canAfford = true, size = 'md', className }: CardProps) {
  const config = colorConfig[card.gemType];
  const Icon = config.icon;

  if (size === 'sm') {
    if (card.image) {
      return (
        <motion.div
          whileHover={!disabled ? { y: -4, scale: 1.05 } : {}}
          onClick={!disabled ? onClick : undefined}
          className={`
            relative w-13 h-18 md:w-15 md:h-21 rounded-md border-2 overflow-hidden cursor-pointer select-none transition-colors shadow-sm bg-slate-900
            ${
              canAfford
                ? 'border-indigo-400 hover:ring-indigo-400/50 hover:ring-2'
                : 'border-slate-300 dark:border-slate-500 hover:ring-slate-200/50 hover:ring-2'
            }
            ${disabled ? 'cursor-not-allowed opacity-50' : ''}
            ${className || ''}
          `}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.image}
            alt={`Level ${card.level} ${card.gemType} card`}
            className="w-full h-full object-cover pointer-events-none"
            draggable={false}
          />
        </motion.div>
      );
    }

    return (
      <motion.div
        whileHover={!disabled ? { y: -4, scale: 1.05 } : {}}
        onClick={!disabled ? onClick : undefined}
        className={`
          relative w-13 h-14 md:w-15 md:h-20 rounded-md border flex flex-col p-1 cursor-pointer select-none transition-colors shadow-sm
          ${config.bg} dark:bg-slate-700
          ${
            canAfford
              ? 'border-indigo-400 hover:ring-indigo-400/50 hover:ring-2'
              : 'border-slate-200 dark:border-slate-500 hover:ring-slate-200/50 hover:ring-2'
          }
          ${disabled ? 'cursor-not-allowed opacity-50' : ''}
        `}
      >
        <div className="flex justify-between items-start">
          <span className="text-[10px]/[10px] md:text-xs font-black text-slate-800 dark:text-slate-100">
            {card.score > 0 ? card.score : ''}
          </span>
          <div className={`p-0.5 rounded-sm ${config.accent} ${config.darkAccent} text-white`}>
            <Icon className="w-2 h-2 md:w-3 md:h-3" />
          </div>
        </div>
        <div className="mt-auto flex flex-wrap gap-x-1 gap-y-0.5 max-h-8 overflow-hidden">
          {(Object.entries(card.cost) as [BaseGemColor, number][]).map(([color, amount]) => {
            if (amount === 0) return null;
            return (
              <div key={color} className="flex items-center gap-0.5">
                <div
                  className={`w-1.5 h-1.5 md:w-2.5 md:h-2.5 rounded-full ${colorConfig[color].costDot} ${colorConfig[color].darkAccent} border-[0.5px] border-white/50`}
                />
                <span className="text-[8px] md:text-[10px] font-bold text-slate-600 dark:text-slate-400 leading-none">{amount}</span>
              </div>
            );
          })}
        </div>
      </motion.div>
    );
  }

  if (card.image) {
    return (
      <motion.div
        whileHover={
          !disabled
            ? {
                y: -8,
                scale: 1.02,
                boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.2)',
              }
            : {}
        }
        onClick={!disabled ? onClick : undefined}
        className={`
          relative w-full aspect-[3/4.2] md:w-32 md:h-44 rounded-lg md:rounded-xl border-2 overflow-hidden cursor-pointer select-none transition-all bg-slate-900 shadow-md
          ${!canAfford && !disabled ? 'opacity-80 border-slate-200 dark:border-slate-600' : ''}
          ${disabled ? 'cursor-not-allowed opacity-60' : ''}
          ${
            canAfford && !disabled
              ? 'border-indigo-400 ring-1 ring-indigo-400/40 hover:ring-indigo-400/70 hover:ring-2'
              : 'border-slate-200 dark:border-slate-600 hover:ring-slate-200/50 hover:ring-2'
          }
          ${className || ''}
        `}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.image}
          alt={`Level ${card.level} ${card.gemType} card`}
          className="w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={
        !disabled
          ? {
              y: -8,
              scale: 1.02,
              boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
            }
          : {}
      }
      onClick={!disabled ? onClick : undefined}
      className={`
        relative w-full aspect-[3/4.2] md:w-32 md:h-44 rounded-lg md:rounded-xl border-2 flex flex-col p-1 md:p-2 cursor-pointer select-none transition-all
        ${config.bg} dark:bg-slate-700
        ${!canAfford && !disabled ? 'opacity-70 border-slate-100 dark:border-slate-600' : ''}
        ${disabled ? 'cursor-not-allowed opacity-50' : ''}
        ${
          canAfford && !disabled
            ? 'border-indigo-400 hover:ring-indigo-400/50 hover:ring-2'
            : 'border-slate-200 dark:border-slate-600 hover:ring-slate-200/50 hover:ring-2'
        }
        ${className}
      `}
    >
      {/* 顶部：分数和卡牌奖励类型 */}
      <div className="flex justify-between items-start mb-0.5 md:mb-2">
        <div className="text-[1rem]/[1rem] md:text-2xl font-black text-slate-800 dark:text-slate-100">
          {card.score > 0 ? card.score : ''}
        </div>
        <div className={`p-0.5 md:p-1.5 rounded-md md:rounded-lg ${config.accent} ${config.darkAccent} text-white`}>
          <Icon className="w-3.5 h-3.5 md:w-5 md:h-5" />
        </div>
      </div>

      {/* 中间：插图区域（暂时用渐变替代，预留现代简约风格） */}
      <div className="flex grow relative">
        <div
          className={`w-full grow rounded md:rounded-lg mb-1 md:mb-2 opacity-20 bg-linear-to-br from-slate-400 to-transparent`}
        />
        {/* 成本 */}
        <div className="mt-auto flex flex-col gap-0.5 md:gap-2 z-10 absolute top-1 left-1">
          {(Object.entries(card.cost) as [BaseGemColor, number][]).map(([color, amount]) => {
            if (amount === 0) return null;
            const costConfig = colorConfig[color];
            return (
              <div key={color} className="flex items-center space-x-0.5 md:space-x-1">
                <div
                  className={`w-[12px] h-[12px] md:w-4 md:h-4 rounded-full ${costConfig.costDot} ${costConfig.darkAccent} border border-white/50`}
                />
                <span className="text-[10px]/[10px] md:text-xs font-bold text-slate-700 dark:text-slate-300">{amount}</span>
              </div>
            );
          })}
        </div>
      </div>
      {/* 炉石风格的卡牌层级装饰 */}
      <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex space-x-0.5">
        {[...Array(card.level)].map((_, i) => (
          <div key={i} className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-500" />
        ))}
      </div>
    </motion.div>
  );
}
