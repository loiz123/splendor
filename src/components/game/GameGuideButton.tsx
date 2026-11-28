'use client';

import { useTranslations } from 'next-intl';
import { HelpCircle } from 'lucide-react';

interface GameGuideButtonProps {
  onClick: () => void;
  variant?: 'lobby' | 'game';
  className?: string;
  isFixed?: boolean;
}

export default function GameGuideButton({
  onClick,
  variant = 'lobby',
  className = '',
  isFixed = true,
}: GameGuideButtonProps) {
  const t = useTranslations('Guide');

  if (variant === 'game') {
    return (
      <button
        onClick={onClick}
        className={`${isFixed ? 'fixed bottom-6 right-6 z-30' : ''} w-12 h-12 rounded-full bg-white dark:bg-slate-700 shadow-xl border border-slate-200 dark:border-slate-600 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-600 hover:scale-105 active:scale-95 transition-all cursor-pointer ${className}`}
        aria-label={t('title')}
        title={t('title')}
      >
        <HelpCircle className="w-6 h-6 text-indigo-500" />
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={`group fixed top-6 left-6 z-30 flex items-center gap-2 px-4 py-2 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-full shadow-md border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 hover:shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer ${className}`}
      aria-label={t('title')}
      title={t('title')}
    >
      <HelpCircle className="w-5 h-5 text-indigo-500 group-hover:text-indigo-600 transition-colors" />
      <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
        {t('title')}
      </span>
    </button>
  );
}
