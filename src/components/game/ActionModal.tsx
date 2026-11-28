'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Wallet, Gem } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Card from './Card';
import { GemColor, BaseGemColor, DevelopmentCard, Player } from '@/types/game';
import { GameValidator } from '@/engine/validator';

interface ActionModalProps {
  activeCard: DevelopmentCard | null;
  onClose: () => void;
  onPurchase: (card: DevelopmentCard, isFromReserved: boolean) => void;
  onReserve: (card: DevelopmentCard) => void;
  currentPlayer: Player;
}

const gemColors: Record<GemColor, string> = {
  diamond: '#e2e8f0',
  sapphire: '#3b82f6',
  emerald: '#10b981',
  ruby: '#f43f5e',
  onyx: '#1e293b',
  gold: '#f59e0b',
};

export default function ActionModal({ activeCard, onClose, onPurchase, onReserve, currentPlayer }: ActionModalProps) {
  const t = useTranslations('Game');
  const commonT = useTranslations('Common');

  const getPurchaseBreakdown = (player: Player, card: DevelopmentCard) => {
    const bonuses = GameValidator.getPlayerBonuses(player);
    const spending: Partial<Record<GemColor, number>> = {};
    const remaining: Record<GemColor, number> = { ...player.chips };

    let goldNeeded = 0;
    const colors: BaseGemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];

    for (const color of colors) {
      const cost = card.cost[color] || 0;
      const bonus = bonuses[color] || 0;
      const actualCostNeeded = Math.max(0, cost - bonus);

      if (actualCostNeeded > 0) {
        const fromChips = Math.min(player.chips[color], actualCostNeeded);
        if (fromChips > 0) spending[color] = fromChips;
        remaining[color] -= fromChips;

        const fromGold = actualCostNeeded - fromChips;
        if (fromGold > 0) {
          goldNeeded += fromGold;
        }
      }
    }

    if (goldNeeded > 0) {
      spending.gold = goldNeeded;
      remaining.gold -= goldNeeded;
    }

    return { spending, remaining };
  };

  const breakdown = activeCard ? getPurchaseBreakdown(currentPlayer, activeCard) : null;

  return (
    <AnimatePresence>
      {activeCard && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{
              type: 'spring',
              duration: 0.5,
              bounce: 0,
            }}
            className="bg-white rounded-3xl shadow-2xl overflow-hidden w-full max-w-[400px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 顶部插画区域 */}
            <div className="relative h-48 md:h-56 bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center overflow-visible">
              <div className="absolute inset-0 opacity-20 overflow-hidden rounded-t-3xl">
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                    backgroundSize: '20px 20px',
                  }}
                />
              </div>
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="z-10 scale-110 md:scale-125 w-[80px]"
              >
                <Card card={activeCard} size="md" className="w-[80px]" />
              </motion.div>

              {/* 悬浮徽章 */}
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-white px-6 py-2 rounded-2xl shadow-xl border-4 border-indigo-50 flex items-center gap-2 z-20 whitespace-nowrap">
                <Gem className="text-indigo-600" size={20} />
                <span className="text-lg md:text-xl font-black text-slate-800">{t('level', { level: activeCard.level })}</span>
              </div>
            </div>

            {/* 内容区域 */}
            <div className="pt-10 pb-6 px-6 text-center space-y-6">
              <div className="space-y-1">
                <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{t('purchaseCard')}</h2>
                <p className="text-slate-500 text-sm font-medium">{t('confirmTransaction')}</p>
              </div>

              {/* 花费与剩余宝石 - 针对购买 */}
              {breakdown && (
                <div className="bg-slate-50 rounded-2xl p-4 space-y-4 border border-slate-100 text-left">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <span className="flex items-center gap-1">
                        <ShoppingCart size={12} /> {t('spending')}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(breakdown.spending).map(([color, amount]) => (
                        <div
                          key={color}
                          className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-sm"
                        >
                          <div
                            className="w-3 h-3 rounded-full shadow-inner"
                            style={{
                              backgroundColor: gemColors[color as GemColor],
                            }}
                          />
                          <span className="text-xs font-black text-slate-700">{amount}</span>
                        </div>
                      ))}
                      {Object.keys(breakdown.spending).length === 0 && (
                        <span className="text-xs text-emerald-500 font-bold italic">{t('freeWithBonuses')}</span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/50 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <span className="flex items-center gap-1">
                        <Wallet size={12} /> {t('remaining')}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {(Object.entries(breakdown.remaining) as [GemColor, number][]).map(([color, amount]) => (
                        <div key={color} className="flex items-center gap-1.5">
                          <div
                            className="w-2 h-2 rounded-full shadow-inner"
                            style={{ backgroundColor: gemColors[color] }}
                          />
                          <span className={`text-xs font-bold ${amount < 0 ? 'text-red-500' : 'text-slate-500'}`}>
                            {amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 底部按钮 */}
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-3.5 bg-slate-100 text-slate-600 rounded-xl font-black text-sm hover:bg-slate-200 transition-colors shadow-sm cursor-pointer"
                >
                  {commonT('cancel')}
                </button>
                <button
                  onClick={() => {
                    const isFromReserved = currentPlayer.reservedCards.some((c) => c.id === activeCard.id);
                    onPurchase(activeCard, isFromReserved);
                  }}
                  disabled={!GameValidator.canPurchaseCard(currentPlayer, activeCard)}
                  className={`
                        flex-[1.5] py-3.5 rounded-xl font-black text-sm transition-all shadow-lg cursor-pointer
                        ${
                          GameValidator.canPurchaseCard(currentPlayer, activeCard)
                            ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-emerald-100'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                        }
                      `}
                >
                  {t('purchaseCard')}
                </button>
              </div>

              {/* 预留奖励提示 (仅当用户点击的是非预留卡时显示) */}
              {!currentPlayer.reservedCards.some((c) => c.id === activeCard.id) && (
                <div className="flex items-center justify-center gap-2 py-2 px-4 bg-amber-50 rounded-xl border border-amber-100 text-amber-700">
                  <Gem size={14} className="fill-amber-500" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">{t('reserveBonus')}</span>
                </div>
              )}
              {/* 如果是非保留卡，提供保留选项 */}
              {!currentPlayer.reservedCards.some((c) => c.id === activeCard.id) && (
                <button
                  onClick={() => onReserve(activeCard)}
                  disabled={!GameValidator.canReserveCard(currentPlayer)}
                  className="w-full py-1 text-indigo-600 text-sm font-black hover:underline disabled:text-slate-300 transition-all cursor-pointer uppercase tracking-wider"
                >
                  {t('reserveCard')}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
