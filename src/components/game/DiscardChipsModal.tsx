'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { GemColor, Player } from '@/types/game';
import { GEM_TOKEN_IMAGES } from '@/lib/gameData';
import { useState } from 'react';

interface DiscardChipsModalProps {
  isOpen: boolean;
  player: Player;
  discardAmount: number;
  onConfirm: (discarding: Partial<Record<GemColor, number>>) => void;
}

export default function DiscardChipsModal({ isOpen, player, discardAmount, onConfirm }: DiscardChipsModalProps) {
  const t = useTranslations('Game');
  const commonT = useTranslations('Common');

  const [selectedDiscard, setSelectedDiscard] = useState<Partial<Record<GemColor, number>>>({});

  const totalSelected = Object.values(selectedDiscard).reduce((acc, curr) => acc + (curr || 0), 0);

  const canConfirm = totalSelected === discardAmount;

  const handleChipClick = (color: GemColor) => {
    setSelectedDiscard((prev) => {
      const currentCount = prev[color] || 0;
      const maxCount = player.chips[color];
      const newSelection = { ...prev };

      if (currentCount < maxCount && totalSelected < discardAmount) {
        // 增加弃置数量
        newSelection[color] = currentCount + 1;
      } else if (currentCount > 0) {
        // 减少弃置数量（循环回0）
        if (currentCount === 1) {
          delete newSelection[color];
        } else {
          newSelection[color] = currentCount - 1;
        }
      }

      return newSelection;
    });
  };

  const handleConfirm = () => {
    if (canConfirm) {
      onConfirm(selectedDiscard);
      setSelectedDiscard({});
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{
              type: 'spring',
              duration: 0.5,
              bounce: 0.2,
            }}
            className="bg-white rounded-3xl shadow-2xl overflow-hidden w-full max-w-[500px]"
          >
            {/* 顶部警告区域 */}
            <div className="relative h-32 bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
              <div className="absolute inset-0 opacity-20">
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                    backgroundSize: '20px 20px',
                  }}
                />
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="z-10 bg-white p-4 rounded-full shadow-xl"
              >
                <AlertTriangle className="text-orange-600" size={48} />
              </motion.div>
            </div>

            {/* 内容区域 */}
            <div className="pt-6 pb-6 px-6 space-y-6">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-black text-slate-800">{t('discardTitle')}</h2>
                <p className="text-slate-600 text-sm">
                  {t('discardDescription', { amount: discardAmount })}
                </p>
              </div>

              {/* 筹码选择区域 */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{t('selectDiscard')}</span>
                  <span className={`text-sm font-black ${canConfirm ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {totalSelected} / {discardAmount}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {(['diamond', 'sapphire', 'emerald', 'ruby', 'onyx', 'gold'] as GemColor[]).map((color) => {
                    const available = player.chips[color];
                    const selected = selectedDiscard[color] || 0;
                    const isDisabled = available === 0;

                    return (
                      <button
                        key={color}
                        onClick={() => !isDisabled && handleChipClick(color)}
                        disabled={isDisabled}
                        className={`
                          relative p-4 rounded-xl border-2 transition-all
                          ${
                            isDisabled
                              ? 'border-slate-200 bg-slate-100 opacity-40 cursor-not-allowed'
                              : selected > 0
                                ? 'border-orange-500 bg-orange-50 shadow-md'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm cursor-pointer'
                          }
                        `}
                      >
                        <div className="flex flex-col items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={GEM_TOKEN_IMAGES[color]}
                            alt={color}
                            className="w-10 h-10 object-contain drop-shadow-sm"
                            draggable={false}
                          />
                          <span className="text-xs font-bold text-slate-600">{t('gem.' + color)}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-slate-500">{t('own')} {available}</span>
                          </div>
                        </div>

                        {selected > 0 && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-2 -right-2 bg-orange-600 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold border-2 border-white shadow-md"
                          >
                            -{selected}
                          </motion.div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 确认按钮 */}
              <button
                onClick={handleConfirm}
                disabled={!canConfirm}
                className={`
                  w-full py-4 rounded-xl font-black text-base transition-all shadow-lg flex items-center justify-center gap-2
                  ${
                    canConfirm
                      ? 'bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }
                `}
              >
                <Check size={20} />
                {canConfirm ? t('confirmDiscard') : t('selectDiscardHint')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
