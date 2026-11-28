'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import GuideDemo from './GuideDemo';

const TOTAL_STEPS = 7;

interface GameGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GameGuide({ isOpen, onClose }: GameGuideProps) {
  const t = useTranslations('Guide');
  const [step, setStep] = useState(1);

  // Keyboard shortcut: Escape to close, arrow keys to navigate
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && step < TOTAL_STEPS) {
        setStep((s) => s + 1);
      } else if (e.key === 'ArrowLeft' && step > 1) {
        setStep((s) => s - 1);
      }
    },
    [isOpen, step, onClose],
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const titles = [
    t('step1Title'),
    t('step2Title'),
    t('step3Title'),
    t('step4Title'),
    t('step5Title'),
    t('step6Title'),
    t('step7Title'),
  ];

  const descriptions = [
    t('step1Desc'),
    t('step2Desc'),
    t('step3Desc'),
    t('step4Desc'),
    t('step5Desc'),
    t('step6Desc'),
    t('step7Desc'),
  ];

  const icons = ['🎯', '💎', '🃏', '🔄', '📋', '👑', '🏆'];

  const isLastStep = step === TOTAL_STEPS;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* Drawer - slides from right on desktop, from bottom on mobile */}
          <motion.div
            className="fixed z-100 bottom-0 right-0 md:inset-y-0 md:left-auto w-full md:w-[440px] bg-white dark:bg-slate-800 shadow-2xl border-slate-200 dark:border-slate-700 flex flex-col max-h-screen"
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700 shrink-0">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-500" />
                <span className="text-lg font-black text-slate-800 dark:text-slate-100">
                  {t('title')}
                </span>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {/* Content area */}
            <div className="flex-1 overflow-y-auto min-h-0 px-5 py-4 space-y-4">
              {/* Step indicator dots */}
              <div className="flex justify-center gap-1.5">
                {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                  <motion.button
                    key={i}
                    onClick={() => setStep(i + 1)}
                    className="rounded-full cursor-pointer"
                    style={{ width: i + 1 === step ? 28 : 8, height: 8 }}
                    animate={{
                      backgroundColor:
                        i + 1 === step
                          ? '#6366f1'
                          : i + 1 < step
                            ? '#a5b4fc'
                            : '#e2e8f0',
                      width: i + 1 === step ? 28 : 8,
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  />
                ))}
              </div>

              {/* Step counter */}
              <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {t('step', { current: step, total: TOTAL_STEPS })}
              </p>

              {/* Animated demonstration */}
              <GuideDemo step={step} />

              {/* Title + description */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  className="text-center space-y-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xl">{icons[step - 1]}</span>
                    <h2 className="text-lg font-black text-slate-800 dark:text-slate-100">
                      {titles[step - 1]}
                    </h2>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {descriptions[step - 1]}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer navigation */}
            <div className="shrink-0 px-5 py-4 border-t border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                {/* Previous button */}
                {step > 1 && (
                  <button
                    onClick={() => setStep((s) => s - 1)}
                    className="flex items-center gap-1 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {t('prev')}
                  </button>
                )}

                {/* Spacer */}
                <div className="flex-1" />

                {/* Next / Got It button */}
                {!isLastStep ? (
                  <button
                    onClick={() => setStep((s) => s + 1)}
                    className="flex items-center gap-1 px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none cursor-pointer"
                  >
                    {t('next')}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={onClose}
                    className="px-6 py-2.5 rounded-xl bg-emerald-500 text-white font-bold text-sm hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-200 dark:shadow-none cursor-pointer"
                  >
                    {t('gotIt')}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
