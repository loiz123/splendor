'use client';

import { useGameStore } from '@/store/useGameStore';
import { useTranslations, useLocale } from 'next-intl';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { BaseGemColor, GemColor } from '@/types/game';
import { GemCostText } from './GemCostText';

interface SettlementProps {
  isOnlineMode?: boolean;
  socket?: ReturnType<typeof import('@/hooks/useSocket').useSocket>;
}

export default function Settlement({ isOnlineMode = false, socket }: SettlementProps = {}) {
  const { gameState, me, resetGame } = useGameStore();
  const t = useTranslations('Game');
  const locale = useLocale();
  const router = useRouter();

  if (!gameState || gameState.gameStatus !== 'finished') return null;

  const sortedPlayers = [...gameState.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // 胜负判定：分数相同，购买卡牌数量少的胜出
    return a.cards.length - b.cards.length;
  });
  const isCurrentPlayerWinner = me?.id === sortedPlayers[0]?.id;

  const gemColors: BaseGemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];
  const chipColors: GemColor[] = [...gemColors, 'gold'];
  const confettiColors = ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#a78bfa', '#fb7185'];
  const confettiPieces = Array.from({ length: 48 }, (_, index) => ({
    left: `${(index * 37) % 101}%`,
    color: confettiColors[index % confettiColors.length],
    delay: (index % 12) * 0.12,
    duration: 3.2 + (index % 5) * 0.35,
    rotation: (index * 47) % 360,
    width: 6 + (index % 3) * 2,
    height: 10 + (index % 4) * 3,
  }));

  const getGemBgColor = (color: GemColor) => {
    switch (color) {
      case 'diamond':
        return '#e2e8f0';
      case 'sapphire':
        return '#3b82f6';
      case 'emerald':
        return '#10b981';
      case 'ruby':
        return '#f43f5e';
      case 'onyx':
        return '#1e293b';
      case 'gold':
        return '#f59e0b';
      default:
        return '#cbd5e1';
    }
  };

  const handleRestart = () => {
    console.log('[Settlement] handleRestart called, isOnlineMode:', isOnlineMode);
    if (isOnlineMode) {
      // 在线模式：只在本地清空游戏状态，返回等待室
      // 不影响其他玩家，他们可以继续查看结算
      console.log('[Settlement] Resetting game state for online mode');
      resetGame(false);
    } else {
      // 单机模式：重置游戏
      console.log('[Settlement] Resetting game state for offline mode');
      resetGame(false);
    }
  };

  const handleBackToHome = () => {
    if (isOnlineMode && socket) {
      socket.leaveRoom();
    }
    router.push(`/${locale}`);
    resetGame(true);
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4">
      {isCurrentPlayerWinner && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {confettiPieces.map((piece, index) => (
            <motion.span
              key={index}
              initial={{ y: '-12vh', x: 0, rotate: piece.rotation, opacity: 0 }}
              animate={{
                y: '112vh',
                x: index % 2 === 0 ? [0, 18, -14, 8, 0] : [0, -16, 12, -8, 0],
                rotate: piece.rotation + 540,
                opacity: [0, 1, 1, 1, 0],
              }}
              transition={{
                delay: piece.delay,
                duration: piece.duration,
                repeat: Infinity,
                repeatDelay: 1.2,
                ease: 'linear',
              }}
              className="absolute top-0 rounded-sm"
              style={{
                left: piece.left,
                width: piece.width,
                height: piece.height,
                backgroundColor: piece.color,
              }}
            />
          ))}
        </div>
      )}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-4xl shadow-2xl w-full max-w-xl overflow-hidden"
      >
        <div className="bg-linear-to-br from-indigo-600 via-indigo-700 to-purple-800 md:p-10 p-6 text-center text-white relative overflow-hidden">
          {/* 装饰性背景 */}
          <div className="absolute top-0 left-0 w-full h-full opacity-10">
            <div className="absolute -top-24 -left-24 w-64 h-64 bg-white rounded-full blur-3xl" />
            <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-indigo-400 rounded-full blur-3xl" />
          </div>

          <motion.div
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="relative z-10"
          >
            <h2 className="md:text-5xl text-2xl font-black mb-3 tracking-tight">{t('gameOver')}</h2>
            <div className="inline-block bg-white/20 backdrop-blur-sm md:px-6 px-3 md:py-2 py-1 rounded-full border border-white/30">
              <p className="text-indigo-50 text-base md:text-lg">
                {t('winner')}:{' '}
                <span className="font-bold text-white text-base md:text-2xl ml-2">{sortedPlayers[0].name}</span>
              </p>
            </div>
          </motion.div>
        </div>

        <div className="px-8 py-6 md:p-10">
          <div className="space-y-4 overflow-y-auto max-h-[calc(100vh-340px)] min-h-[410px]">
            {sortedPlayers.map((player, index) => {
              const isWinner = index === 0;
              return (
                <motion.div
                  key={player.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className={`
                    p-5 rounded-2xl border-2 transition-all
                    ${
                      isWinner
                        ? 'bg-amber-50 border-amber-200 shadow-md ring-1 ring-amber-200'
                        : 'bg-slate-50 border-slate-100 hover:border-slate-200'
                    }
                  `}
                >
                  <div className="flex items-center justify-between md:mb-4 mb-2">
                    <div className="flex items-center gap-5">
                      <div
                        className={`
                        w-10 h-10 md:w-12 md:h-12 md:rounded-2xl rounded-xl flex items-center justify-center font-black text-2xl shadow-sm
                        ${
                          isWinner
                            ? 'bg-linear-to-br from-amber-400 to-orange-500 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }
                      `}
                      >
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-base md:text-xl flex items-center gap-2">
                          {player.name}
                          {isWinner && <span className="text-xl md:text-2xl">👑</span>}
                        </h3>
                        <div className="text-xs md:text-sm font-medium text-slate-500">
                          {t('score')}: <span className="text-slate-800 font-bold">{player.score}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-2xl md:text-4xl font-black ${isWinner ? 'text-amber-600' : 'text-slate-800'}`}
                      >
                        #{index + 1}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-4 pt-4 border-t border-slate-200/50">
                    {/* 宝石与资产 */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          {t('settlement.cardCount')}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {gemColors.map((color) => {
                            const count = player.cards.filter((c) => c.gemType === color).length;
                            return (
                              <div
                                key={color}
                                className="w-4 h-4 rounded-sm flex justify-center items-center"
                                style={{
                                  backgroundColor: getGemBgColor(color),
                                }}
                              >
                                <GemCostText color={color} count={count} />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                          {t('remaining')}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {chipColors.map((color: GemColor) => {
                            const count = player.chips[color] || 0;
                            return (
                              <div
                                className="w-4 h-4 rounded-full flex justify-center items-center"
                                key={color}
                                style={{
                                  backgroundColor: getGemBgColor(color),
                                }}
                              >
                                <GemCostText color={color} count={count} />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 贵族 */}
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        {t('nobles')}
                      </p>
                      {player.nobles.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {player.nobles.map((noble) => (
                            <div
                              key={noble.id}
                              className="w-10 h-12 bg-white rounded border border-slate-200 shadow-sm flex flex-col items-center justify-center p-1"
                              title={Object.entries(noble.cost)
                                .map(([c, v]) => `${c}: ${v}`)
                                .join(', ')}
                            >
                              <span className="text-[10px] font-black text-indigo-600 leading-none">{noble.score}</span>
                              <div className="flex flex-wrap gap-0.5 justify-center mt-1">
                                {(Object.entries(noble.cost) as [BaseGemColor, number][]).map(([c, nobleGemCost]) => (
                                  <div
                                    key={c}
                                    className="w-3 h-3 flex justify-center items-center rounded-full"
                                    style={{
                                      backgroundColor: getGemBgColor(c),
                                    }}
                                  >
                                    <GemCostText color={c} count={nobleGemCost} />
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic mt-2">{t('settlement.noNobles')}</div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="md:mt-8 mt-4 grid grid-cols-2 gap-4">
            <button
              onClick={handleRestart}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base md:text-lg py-3 md:py-4 rounded-2xl transition-all shadow-lg shadow-indigo-100 active:scale-[0.98] "
            >
              {isOnlineMode ? t('settlement.backToLobby') : t('settlement.restart')}
            </button>
            <button
              onClick={handleBackToHome}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-base md:text-lg py-3 md:py-4 rounded-2xl transition-all active:scale-[0.98] "
            >
              {t('backToHome')}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
