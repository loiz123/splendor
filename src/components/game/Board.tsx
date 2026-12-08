'use client';

import { useGameStore } from '@/store/useGameStore';
import { useAnimationStore } from '@/store/useAnimationStore';
import { useTranslations } from 'next-intl';
import CardPlaceholder from './CardPlaceholder';
import Card from './Card';
import Chip from './Chip';
import ScoreCounter from './ScoreCounter';
import ActionModal from './ActionModal';
import DiscardChipsModal from './DiscardChipsModal';
import Settlement from './Settlement';
import AnimationPlayer from './AnimationPlayer';
import { GemColor, BaseGemColor, DevelopmentCard } from '@/types/game';
import { DECK_BACK_IMAGES } from '@/lib/gameData';
import { motion, AnimatePresence } from 'framer-motion';
import { GameActions } from '@/engine/actions';
import { GameValidator } from '@/engine/validator';
import { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Check, X } from 'lucide-react';
import { GemCostText } from './GemCostText';
import TurnTimer from './TurnTimer';
import { PlayerChatBubble } from './ChatWidget';
import { detectAnimationEvents } from '@/utils/animationDiff';

interface BoardProps {
  isOnlineMode?: boolean;
  socket?: ReturnType<typeof import('@/hooks/useSocket').useSocket>;
}

export default function Board({ isOnlineMode = false, socket }: BoardProps = {}) {
  const { gameState, me, setGameState, setPendingChips } = useGameStore();
  const {
    enqueue,
    clearQueue,
    setFrozenSlot,
    frozenSlots,
    setFrozenNoble,
    frozenNobles,
    setFrozenReserved,
    frozenReserved,
  } = useAnimationStore();
  const t = useTranslations('Game');

  // 临时存储当前选中的筹码
  const [selectedChips, setSelectedChips] = useState<Partial<Record<GemColor, number>>>({});

  // 当前点击选中的卡牌（准备购买或保留）
  const [activeCard, setActiveCard] = useState<DevelopmentCard | null>(null);
  // Tapped player card overlay
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);
  // Tapped holding (reserved) card overlay
  const [previewCard, setPreviewCard] = useState<{
    card: DevelopmentCard;
    ownerId: string;
    ownerName: string;
    isReserved: boolean;
  } | null>(null);

  // 记录上一个状态用于对比差异触发动画
  const prevStateRef = useRef(gameState);

  // 预选筹码同步到状态的防抖引用
  const syncPendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 追踪回合变化，用于显示提示 - 放在条件返回前以遵守 hooks 规则
  const prevTurnRef = useRef({ index: 0, count: 0 });

  // 预选筹码是否非空（用于依赖项，避免在 effect 中读取并同步 setState）
  const hasSelection = Object.keys(selectedChips).length > 0;

  // 当回合切换到当前玩家时，弹出醒目提示
  useEffect(() => {
    if (!gameState || !me) return;
    const isMyTurn = gameState.players[gameState.currentPlayerIndex].id === me.id;

    const prev = prevTurnRef.current;
    const turnChanged = prev.index !== gameState.currentPlayerIndex || prev.count !== gameState.turnCount;
    if (turnChanged) {
      prevTurnRef.current = { index: gameState.currentPlayerIndex, count: gameState.turnCount };
      // 回合切换时清空预选筹码（未确认的筹码由服务端在回合结束时自动获取/作废）
      // 同时取消待发送的预选同步（服务端在任何回合结束动作里都已清空 pendingChips）
      if (hasSelection) {
        // 延迟到下一帧，避免在 effect 中同步 setState 触发级联渲染
        queueMicrotask(() => setSelectedChips({}));
      }
      if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
    }
    if (turnChanged && isMyTurn) {
      toast(t('yourTurn'), {
        icon: '🎯',
        duration: 4000,
        style: {
          background: '#4f46e5',
          color: '#fff',
          fontSize: '16px',
          fontWeight: 700,
          borderRadius: '12px',
          padding: '12px 24px',
        },
      });
    }
  }, [gameState, me, gameState?.currentPlayerIndex, gameState?.turnCount, hasSelection, t]);

  // 预选筹码同步到游戏状态（离线模式走本地 store；在线模式发送到服务端）
  // 防抖 150ms；若服务端已持有相同预选则跳过，避免回声重发循环
  useEffect(() => {
    if (!gameState || !me) return;
    if (!isOnlineMode) {
      const isMyTurn = gameState.players[gameState.currentPlayerIndex].id === me.id;
      setPendingChips(isMyTurn && Object.keys(selectedChips).length > 0 ? selectedChips : null);
      return;
    }
    if (!socket) return;
    if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
    syncPendingTimerRef.current = setTimeout(() => {
      const isMyTurn = gameState.players[gameState.currentPlayerIndex].id === me.id;
      const effectiveChips = isMyTurn && Object.keys(selectedChips).length > 0 ? selectedChips : null;
      if (JSON.stringify(effectiveChips) === JSON.stringify(gameState.pendingChips ?? null)) return;
      socket.sendAction({ type: 'update_pending_chips', chips: effectiveChips }).catch(() => {});
    }, 150);
    return () => {
      if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
    };
  }, [selectedChips, gameState, me, gameState?.currentPlayerIndex, isOnlineMode, socket, setPendingChips]);

  // 使用 useLayoutEffect 在绘制前检测变化并设置冻结槽位，防止闪烁
  useLayoutEffect(() => {
    if (!gameState || !me) return;

    // 如果是第一次加载（或者页面刷新），不触发动画，只同步 ref
    if (!prevStateRef.current) {
      prevStateRef.current = gameState;
      return;
    }

    // 如果状态实际上没有变化（只是引用变化），跳过
    if (prevStateRef.current === gameState) return;

    const events = detectAnimationEvents(prevStateRef.current, gameState, me.id);

    if (events.length > 0) {
      // 预处理：为卡牌购买/保留事件设置冻结槽位
      events.forEach((event) => {
        if (
          (event.type === 'card_purchase' || event.type === 'card_reserve') &&
          event.payload.fromSlot &&
          event.payload.card
        ) {
          const slotKey = `${event.payload.fromSlot.level}-${event.payload.fromSlot.index}`;
          // 冻结该位置显示被购买的卡牌（旧卡牌）
          // 注意：detectAnimationEvents 返回的是被购买的卡牌（在 nextState 中已经是玩家的手牌）
          // 我们需要把它放在 Board 上展示，直到动画把它"拿走"
          setFrozenSlot(slotKey, event.payload.card);
        }

        // 预处理：为预留卡购买事件设置冻结
        if (event.type === 'card_purchase' && event.payload.fromReserved && event.payload.card) {
          setFrozenReserved(event.payload.card.id, event.payload.card, event.payload.playerId);
        }

        // 预处理：为贵族获取事件设置冻结
        if (event.type === 'noble_acquire' && event.payload.noble) {
          // 冻结该贵族，让它在动画开始前不消失
          setFrozenNoble(event.payload.noble.id, event.payload.noble);
        }
      });

      enqueue(events);
    }

    prevStateRef.current = gameState;
  }, [gameState, me, enqueue, setFrozenSlot, setFrozenNoble, setFrozenReserved, clearQueue]);

  if (!gameState || !me) return null;

  const isMyTurn = gameState.players[gameState.currentPlayerIndex].id === me.id;

  const handlePurchase = async (card: DevelopmentCard, isFromReserved = false) => {
    if (!isMyTurn || !gameState || !me) return;

    if (isOnlineMode && socket) {
      // 在线模式：通过 Socket 发送动作
      try {
        await socket.sendAction({
          type: 'purchase_card',
          cardId: card.id,
          isFromReserved,
        });
        setSelectedChips({});
        if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
        setActiveCard(null);
      } catch (error) {
        console.error('Purchase card failed:', error);
        toast.error((error as Error).message);
      }
    } else {
      // 单机模式：直接更新状态
      const newState = GameActions.purchaseCard(gameState, me.id, card, isFromReserved);
      setGameState(newState);
      setSelectedChips({});
      if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
      setActiveCard(null);
    }
  };

  const handleReserve = async (card: DevelopmentCard) => {
    if (!isMyTurn || !GameValidator.canReserveCard(gameState.players[gameState.currentPlayerIndex])) return;

    if (isOnlineMode && socket) {
      // 在线模式：通过 Socket 发送动作
      try {
        await socket.sendAction({
          type: 'reserve_card',
          cardId: card.id,
        });
        setSelectedChips({});
        if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
        setActiveCard(null);
      } catch (error) {
        console.error('Reserve card failed:', error);
        toast.error((error as Error).message);
      }
    } else {
      // 单机模式：直接更新状态
      const newState = GameActions.reserveCard(gameState, me.id, card);
      setGameState(newState);
      setSelectedChips({});
      if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
      setActiveCard(null);
    }
  };

  const toggleChipSelection = (color: GemColor) => {
    if (!isMyTurn) {
      return;
    }

    if (color === 'gold') {
      toast(t('pickFromDevelopmentCard'), { icon: '🃏', duration: 1500 });
      return;
    }

    setSelectedChips((prev) => {
      const currentCount = prev[color] || 0;
      const newSelection = { ...prev };

      // 简单的循环选择逻辑：0 -> 1 -> 2 (如果允许) -> 0
      if (currentCount === 0) {
        newSelection[color] = 1;
      } else if (currentCount === 1) {
        // 检查是否可以拿2个（同色库存 >= 4）
        if (gameState.bank[color] >= 4 && Object.keys(prev).filter((k) => prev[k as GemColor]! > 0).length === 1) {
          newSelection[color] = 2;
        } else {
          delete newSelection[color];
        }
      } else {
        delete newSelection[color];
      }
      return newSelection;
    });
  };

  // 取消确认时清空预选
  const handleConfirmChips = async (canConfirm: boolean) => {
    if (!canConfirm) {
      setSelectedChips({});
      return;
    }
    if (!GameValidator.canTakeChips(gameState.bank, selectedChips)) return;

    if (isOnlineMode && socket) {
      // 在线模式：通过 Socket 发送动作
      try {
        await socket.sendAction({
          type: 'take_chips',
          chips: selectedChips,
        });
        setSelectedChips({});
        if (syncPendingTimerRef.current) clearTimeout(syncPendingTimerRef.current);
      } catch (error) {
        console.error('Take chips failed:', error);
        toast.error((error as Error).message);
      }
    } else {
      // 单机模式：直接更新状态
      const newState = GameActions.takeChips(gameState, me.id, selectedChips);
      setGameState(newState);
      setSelectedChips({});
    }
  };

  const handleDiscardChips = async (discarding: Partial<Record<GemColor, number>>) => {
    if (!gameState || !me) return;

    if (isOnlineMode && socket) {
      // 在线模式：通过 Socket 发送动作
      try {
        await socket.sendAction({
          type: 'discard_chips',
          chips: discarding,
        });
      } catch (error) {
        console.error('Discard chips failed:', error);
        toast.error((error as Error).message);
      }
    } else {
      // 单机模式：直接更新状态
      const newState = GameActions.discardChips(gameState, me.id, discarding);
      setGameState(newState);
    }
  };

  const canConfirm = GameValidator.canTakeChips(gameState.bank, selectedChips);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const inspectedPlayer = inspectedPlayerId ? gameState.players.find((p) => p.id === inspectedPlayerId) ?? null : null;

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto gap-3 md:gap-8 p-2 md:p-4 h-full min-h-screen relative">
      <AnimationPlayer />

      {gameState.isLastRound && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-60 bg-rose-500 text-white px-6 py-2 rounded-full font-black shadow-xl border-2 border-white flex items-center gap-2"
        >
          <span className="animate-pulse">⚠️</span>
          {t('lastRound')}
        </motion.div>
      )}
      {/* 顶部栏：贵族和游戏状态 */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div className="flex flex-col gap-2">
          <h3 className="text-[10px] md:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-2">
            {t('nobles')}
          </h3>
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide bg-white/80 dark:bg-slate-800/80 p-2 rounded-2xl border border-white/60 dark:border-slate-700/60 shadow-sm">
            {(() => {
              // 合并实际贵族和冻结贵族，冻结的优先显示
              const displayNobles = gameState.nobles.map((noble) => {
                // 如果这个贵族有冻结版本，显示冻结版本
                return Object.prototype.hasOwnProperty.call(frozenNobles, noble.id) ? frozenNobles[noble.id] : noble;
              });

              // 添加那些在冻结列表中但不在实际列表中的贵族（已被获取但还在动画中）
              Object.values(frozenNobles).forEach((frozenNoble) => {
                if (!gameState.nobles.find((n) => n.id === frozenNoble.id)) {
                  displayNobles.push(frozenNoble);
                }
              });

              return (
                <>
                  {displayNobles.map((noble) => (
                    <motion.div
                      key={noble.id}
                      id={`noble-${noble.id}`}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={
                        noble.image
                          ? 'shrink-0 w-16 h-16 md:w-22 md:h-22 rounded-lg overflow-hidden bg-slate-900 shadow-md border-2 border-amber-300/80 dark:border-amber-500/60'
                          : 'shrink-0 w-14 h-18 md:w-20 md:h-24 rounded-lg bg-white dark:bg-slate-800 shadow-md border-2 border-slate-200 dark:border-slate-700 flex flex-col p-1 md:p-2'
                      }
                    >
                      {noble.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={noble.image}
                          alt="Noble"
                          className="w-full h-full object-cover pointer-events-none"
                          draggable={false}
                        />
                      ) : (
                        <>
                          <span className="text-base md:text-xl font-black text-slate-800 dark:text-slate-100 mb-0.5 leading-none">
                            {noble.score}
                          </span>
                          <div className="flex flex-col md:gap-1 gap-1/2">
                            {(Object.entries(noble.cost) as [BaseGemColor, number][]).map(([color, amount]) => (
                              <div key={color} className="flex items-center gap-1">
                                <div
                                  className={`w-2.5 h-2.5 md:w-4 md:h-4 rounded shadow-sm ${
                                    color === 'diamond'
                                      ? 'bg-slate-200 dark:bg-slate-200'
                                      : color === 'sapphire'
                                        ? 'bg-blue-500 dark:bg-blue-400'
                                        : color === 'emerald'
                                          ? 'bg-emerald-500 dark:bg-emerald-400'
                                          : color === 'ruby'
                                            ? 'bg-rose-500 dark:bg-rose-400'
                                            : 'bg-slate-800 dark:bg-slate-500'
                                  }`}
                                />
                                <span className="text-[10px] md:text-xs font-bold text-slate-600 dark:text-slate-300">{amount}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))}
                  {Array.from({
                    length: Math.max(0, 3 - displayNobles.length),
                  }).map((_, i) => (
                    <CardPlaceholder key={`noble-placeholder-${i}`} type="noble" />
                  ))}
                </>
              );
            })()}
          </div>
        </div>

        <div className="fixed top-2 right-14 z-40 md:static md:z-auto">
          <TurnTimer
            turnStartTime={gameState.turnStartTime}
            turnTimeLimit={gameState.turnTimeLimit}
            isMyTurn={isMyTurn}
          />
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3 md:gap-8 grow">
        {/* 卡牌面板 (3层) */}
        <div className="grow flex flex-col gap-2">
          <h3 className="text-[10px] md:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-2">
            {t('board')}
          </h3>
          <div className="flex flex-col gap-2 md:gap-6 p-1.5 md:p-6 rounded-2xl border bg-white/80 dark:bg-slate-800/80 border-white/60 dark:border-slate-700/60 shadow-sm">
            {[3, 2, 1].map((level) => (
              <div key={level} className="flex gap-1 md:gap-4 items-center">
                <div
                  id={`deck-level${level}`}
                  className="relative flex-[0.2] md:flex-none md:w-24 aspect-[3/4.2] md:aspect-auto md:h-36 rounded-xl overflow-hidden bg-slate-900 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center shadow-md"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={DECK_BACK_IMAGES[level as 1 | 2 | 3]}
                    alt={`Tier ${level} deck`}
                    className="w-full h-full object-cover opacity-90 pointer-events-none"
                    draggable={false}
                  />
                  <span className="absolute bottom-1.5 px-1.5 py-0.5 rounded-full bg-slate-900/85 text-white font-black text-[9px] md:text-xs border border-white/30 shadow">
                    {gameState.decks[`level${level}` as keyof typeof gameState.decks].length}
                  </span>
                </div>
                <div className="flex-1 min-w-0 grid grid-cols-4 gap-1 md:gap-4">
                  <AnimatePresence mode="popLayout">
                    {gameState.board[`level${level}` as keyof typeof gameState.board].map((actualCard, index) => {
                      const slotKey = `${level}-${index}`;

                      const isFrozen = Object.prototype.hasOwnProperty.call(frozenSlots, slotKey);
                      const displayCard = isFrozen ? frozenSlots[slotKey] : actualCard;

                      if (!displayCard) {
                        return <div key={`empty-${level}-${index}`} className="min-w-0" />;
                      }

                      return (
                        <motion.div
                          key={displayCard.id}
                          id={`card-${displayCard.id}`}
                          className="min-w-0"
                          initial={{
                            x: -(index * 120 + 100),
                            y: 0,
                            opacity: 0,
                            scale: 0.8,
                          }}
                          animate={{ x: 0, opacity: 1, scale: 1 }}
                          exit={{
                            opacity: 0,
                            scale: 0.5,
                            transition: { duration: 0.2 },
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 260,
                            damping: 26,
                            delay: 0.04 * index,
                          }}
                        >
                          <Card
                            card={displayCard}
                            disabled={!isMyTurn}
                            canAfford={GameValidator.canPurchaseCard(
                              gameState.players[gameState.currentPlayerIndex],
                              displayCard,
                            )}
                            onClick={() => !isFrozen && setActiveCard(displayCard)}
                          />
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 预留/购买动作选择弹窗 */}
        <ActionModal
          activeCard={activeCard}
          onClose={() => setActiveCard(null)}
          onPurchase={handlePurchase}
          onReserve={handleReserve}
          currentPlayer={currentPlayer}
        />

        {/* 弃置筹码弹窗 */}
        <DiscardChipsModal
          isOpen={!!gameState.pendingDiscard && gameState.pendingDiscard.playerId === me.id}
          player={currentPlayer}
          discardAmount={gameState.pendingDiscard?.amount || 0}
          onConfirm={handleDiscardChips}
        />

        {/* 右侧：筹码库 */}
        <div className="flex flex-row md:flex-col md:w-[150px] gap-1 md:gap-4 p-1.5 md:p-6 rounded-2xl md:rounded-3xl border bg-white/80 dark:bg-slate-800/80 border-white/60 dark:border-slate-700/60 shadow-sm relative overflow-x-auto md:overflow-visible items-center">
          <h3 className="hidden md:block text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            {t('bank')}
          </h3>
          {(['diamond', 'sapphire', 'emerald', 'ruby', 'onyx', 'gold'] as GemColor[]).map((color) => {
            const isSelected = !!selectedChips[color];
            const selectCount = selectedChips[color] || 0;

            return (
              <div key={color} id={`bank-chip-${color}`} className="relative shrink-0 flex items-center gap-2 md:gap-4">
                <Chip
                  color={color}
                  count={gameState.bank[color]}
                  size="sm"
                  sizeMd="md"
                  disabled={
                    !isMyTurn ||
                    (color === 'gold' &&
                      !GameValidator.canReserveCard(gameState.players[gameState.currentPlayerIndex])) ||
                    gameState.bank[color] <= 0
                  }
                  onClick={() => toggleChipSelection(color)}
                />
                {isSelected && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-2 -right-2 bg-indigo-600 text-white w-5 h-5 md:w-6 md:h-6 rounded-full flex items-center justify-center text-[10px] md:text-xs font-bold border-2 border-white shadow-md z-20"
                  >
                    +{selectCount}
                  </motion.div>
                )}
              </div>
            );
          })}

          <AnimatePresence>
            {Object.keys(selectedChips).length > 0 && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => handleConfirmChips(canConfirm)}
                className={`
                  ml-4 md:ml-0 md:mt-4 px-2 md:px-4 py-2 md:py-3 rounded-full font-bold transition-all shadow-lg whitespace-nowrap cursor-pointer
                  ${canConfirm ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-300 text-slate-500'}
                `}
              >
                {canConfirm ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 底部：玩家状态栏 */}
      <div className="mt-auto grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4 pb-4 md:pb-8">
        {gameState.players.map((player) => {
          const isCurrent = gameState.players[gameState.currentPlayerIndex].id === player.id;
          const isMe = player.id === me.id;
          const isAIControlled = socket?.roomState?.players.find((p) => p.id === player.id)?.isAIControlled;

          return (
            <motion.div
              key={player.id}
              id={`player-status-${player.id}`}
              animate={isCurrent ? { y: -5 } : { y: 0 }}
              onClick={() => setInspectedPlayerId(player.id)}
              className={`
                relative py-1 px-2.5 md:p-4 rounded-xl md:rounded-2xl border-2 transition-all cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-500
                ${isCurrent ? 'bg-white dark:bg-slate-800 border-indigo-400 shadow-lg' : 'bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 shadow-sm'}
              `}
            >
              <PlayerChatBubble message={socket?.activeBubbles?.[player.id]} />
              <div className="flex justify-between items-center gap-1 mb-1.5 md:mb-3">
                <div className="flex min-w-0 items-center gap-1">
                  <span
                    className={`text-xs md:text-base font-bold truncate ${isMe ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-300'}`}
                  >
                    {player.name} {isMe && t('youTag')}
                  </span>
                  {isAIControlled && (
                    <span className="shrink-0 rounded-full px-1.5 py-0.5 text-[8px] md:text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      🤖 AI
                    </span>
                  )}
                  {isCurrent && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] md:px-2 md:text-[10px] font-bold ${
                        isMe
                          ? 'bg-indigo-600 text-white'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300'
                      }`}
                    >
                      {isMe ? t('yourTurn') : t('currentTurn')}
                    </motion.span>
                  )}
                </div>
                <div className="bg-slate-800 px-1.5 md:px-2 py-0.5 rounded text-[10px] md:text-sm min-w-[24px] md:min-w-[32px] flex justify-center">
                  <ScoreCounter score={player.score} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {/* 永久宝石 (来自已购卡牌) */}
                <div className="flex flex-wrap gap-1 md:gap-2">
                  {(['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'] as const).map((color) => {
                    const count = player.cards.filter((c) => c.gemType === color).length;
                    return (
                      <div key={color} className="flex items-center gap-0.5">
                        <div
                          className="w-3.5 h-3.5 md:w-4 md:h-4 rounded-sm shadow-sm flex justify-center items-center"
                          style={{
                            backgroundColor:
                              color === 'diamond'
                                ? '#e2e8f0'
                                : color === 'sapphire'
                                  ? '#3b82f6'
                                  : color === 'emerald'
                                    ? '#10b981'
                                    : color === 'ruby'
                                      ? '#f43f5e'
                                      : '#1e293b',
                          }}
                        >
                          <GemCostText color={color} count={count} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 临时筹码 */}
                <div className="flex justify-between items-center">
                  <div className="flex flex-wrap gap-1 md:gap-2">
                    {(['diamond', 'sapphire', 'emerald', 'ruby', 'onyx', 'gold'] as const).map((color) => {
                      const count = player.chips[color] || 0;
                      return (
                        <div
                          key={color}
                          id={`player-${player.id}-chip-${color}`}
                          className="flex items-center gap-0.5 md:gap-1"
                        >
                          <motion.div
                            // 移除了这里的动画逻辑，由 AnimationPlayer 统一处理
                            className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-full shadow-inner flex justify-center items-center ${
                              color === 'diamond'
                                ? 'bg-slate-200 dark:bg-slate-200'
                                : color === 'sapphire'
                                  ? 'bg-blue-500 dark:bg-blue-400'
                                  : color === 'emerald'
                                    ? 'bg-emerald-500 dark:bg-emerald-400'
                                    : color === 'ruby'
                                      ? 'bg-rose-500 dark:bg-rose-400'
                                      : color === 'onyx'
                                        ? 'bg-slate-800 dark:bg-slate-500'
                                        : 'bg-amber-400 dark:bg-amber-300'
                            }`}
                          >
                            <GemCostText color={color} count={count} />
                          </motion.div>
                        </div>
                      );
                    })}
                  </div>
                  {/* 所有宝石不超过10个 */}
                  <span className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
                    {Object.values(player.chips).reduce((acc, curr) => acc + curr, 0)}
                    /10
                  </span>
                </div>
              </div>

              {/* 保留卡牌展示 (仅显示给本人或当前回合玩家) */}
              <div
                id={`player-${player.id}-reserved-container`}
                className="pt-1.5 border-slate-100 dark:border-slate-700 flex flex-wrap gap-1 min-h-[64px] w-full justify-center"
              >
                {(() => {
                  // 合并实际预留卡和冻结预留卡
                  const displayCards = player.reservedCards.map((c) => ({
                    ...c,
                    isFrozen: false,
                  }));

                  // 如果是自己或者当前回合玩家，才显示冻结的预留卡
                  Object.values(frozenReserved).forEach((frozenCard) => {
                    if (
                      frozenCard &&
                      !displayCards.find((c) => c.id === frozenCard.card?.id) &&
                      frozenCard.playerId === player.id
                    ) {
                      displayCards.push({
                        ...(frozenCard.card as DevelopmentCard),
                        isFrozen: true,
                      });
                    }
                  });

                  return (
                    <>
                      {displayCards.map((card) => {
                        const isFrozen = (card as DevelopmentCard & { isFrozen?: boolean }).isFrozen;
                        return (
                          <div
                            key={card.id}
                            id={`reserved-card-${card.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isFrozen) {
                                setPreviewCard({ card, ownerId: player.id, ownerName: player.name, isReserved: true });
                              }
                            }}
                          >
                            <Card
                              card={card}
                              size="sm"
                              disabled={!!isFrozen}
                              canAfford={!isFrozen && isMe && isCurrent && GameValidator.canPurchaseCard(player, card)}
                            />
                          </div>
                        );
                      })}
                      {Array.from({
                        length: Math.max(0, 3 - displayCards.length),
                      }).map((_, i) => (
                        <CardPlaceholder key={`reserved-placeholder-${i}`} type="reserved" />
                      ))}
                    </>
                  );
                })()}
              </div>
            </motion.div>
          );
        })}
      </div>
      {/* Player detail overlay — tap outside to close */}
      <AnimatePresence>
        {inspectedPlayer && (() => {
          const isInspectedMe = inspectedPlayer.id === me.id;
          const isInspectedCurrent = gameState.players[gameState.currentPlayerIndex].id === inspectedPlayer.id;
          const isInspectedAI = socket?.roomState?.players.find((p) => p.id === inspectedPlayer.id)?.isAIControlled;
          const totalChips = Object.values(inspectedPlayer.chips).reduce((acc, curr) => acc + curr, 0);

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setInspectedPlayerId(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65"
            >
              <motion.div
                initial={{ scale: 0.92, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.94, opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-800 border-2 border-indigo-400/70 shadow-2xl p-4 md:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-lg md:text-xl font-black truncate text-slate-800 dark:text-slate-100">
                      {inspectedPlayer.name} {isInspectedMe && t('youTag')}
                    </h3>
                    {isInspectedAI && (
                      <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                        🤖 AI
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="bg-slate-800 px-2.5 py-1 rounded-lg text-sm flex justify-center">
                      <ScoreCounter score={inspectedPlayer.score} />
                    </div>
                    <button
                      onClick={() => setInspectedPlayerId(null)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                      aria-label="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Bonuses & Chips */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="flex flex-wrap gap-2">
                    {(['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'] as const).map((color) => {
                      const bonus = inspectedPlayer.cards.filter((c) => c.gemType === color).length;
                      const chip = inspectedPlayer.chips[color] || 0;
                      return (
                        <div key={color} className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                          <div
                            className="w-4 h-4 rounded-sm flex items-center justify-center"
                            style={{
                              backgroundColor:
                                color === 'diamond'
                                  ? '#e2e8f0'
                                  : color === 'sapphire'
                                    ? '#3b82f6'
                                    : color === 'emerald'
                                      ? '#10b981'
                                      : color === 'ruby'
                                        ? '#f43f5e'
                                        : '#1e293b',
                            }}
                          >
                            <GemCostText color={color} count={bonus} />
                          </div>
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">+{chip}</span>
                        </div>
                      );
                    })}
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                      <div className="w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
                        <GemCostText color="gold" count={inspectedPlayer.chips.gold || 0} />
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{totalChips}/10</span>
                </div>

                {/* Reserved Cards */}
                {inspectedPlayer.reservedCards.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t('reserved')} ({inspectedPlayer.reservedCards.length}/3)
                    </h4>
                    <div className="flex flex-wrap gap-3 justify-center">
                      {inspectedPlayer.reservedCards.map((card) => (
                        <div
                          key={card.id}
                          className="w-24 md:w-32"
                          onClick={() => {
                            setInspectedPlayerId(null);
                            setPreviewCard({
                              card,
                              ownerId: inspectedPlayer.id,
                              ownerName: inspectedPlayer.name,
                              isReserved: true,
                            });
                          }}
                        >
                          <Card
                            card={card}
                            size="md"
                            canAfford={isInspectedMe && isInspectedCurrent && GameValidator.canPurchaseCard(inspectedPlayer, card)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Owned Nobles */}
                {inspectedPlayer.nobles.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t('nobles')} ({inspectedPlayer.nobles.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {inspectedPlayer.nobles.map((noble) => (
                        <div
                          key={noble.id}
                          className="w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden bg-slate-900 border-2 border-amber-300/80 shadow"
                        >
                          {noble.image ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={noble.image} alt="Noble" className="w-full h-full object-cover" draggable={false} />
                          ) : (
                            <span className="p-2 font-black text-white">{noble.score}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Purchased Cards */}
                {inspectedPlayer.cards.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t('developmentCards')} ({inspectedPlayer.cards.length})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {inspectedPlayer.cards.map((card) => (
                        <Card key={card.id} card={card} size="sm" disabled canAfford={false} />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Holding card detail overlay — tap outside to close */}
      <AnimatePresence>
        {previewCard && (() => {
          const { card, ownerId, ownerName, isReserved } = previewCard;
          const canBuyNow =
            isReserved && isMyTurn && ownerId === me.id && GameValidator.canPurchaseCard(currentPlayer, card);
          const colorSwatch: Record<BaseGemColor, string> = {
            diamond: '#e2e8f0',
            sapphire: '#3b82f6',
            emerald: '#10b981',
            ruby: '#f43f5e',
            onyx: '#1e293b',
          };

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setPreviewCard(null)}
              className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/75"
            >
              <motion.div
                initial={{ scale: 0.88, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.92, opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xs rounded-2xl bg-white dark:bg-slate-800 border-2 border-indigo-400/70 shadow-2xl p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
                    {ownerName} • {t('level', { level: card.level })}
                  </span>
                  <button
                    onClick={() => setPreviewCard(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Enlarged card scan */}
                <div className="flex justify-center">
                  <div className="w-52 aspect-[3/4.2] rounded-xl overflow-hidden shadow-xl border-2 border-slate-200 dark:border-slate-600 bg-slate-900">
                    {card.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={card.image}
                        alt={`Level ${card.level} ${card.gemType} card`}
                        className="w-full h-full object-cover"
                        draggable={false}
                      />
                    ) : (
                      <Card card={card} size="md" />
                    )}
                  </div>
                </div>

                {/* Card info summary (bonus, points, cost) */}
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                      <span
                        className="w-3.5 h-3.5 rounded-sm inline-block border border-slate-300 dark:border-slate-600"
                        style={{ backgroundColor: colorSwatch[card.gemType] }}
                      />
                      {t(`gem.${card.gemType}`)}
                    </span>
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {t('score')}: {card.score}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.entries(card.cost) as [BaseGemColor, number][]).map(([color, amount]) => {
                      if (!amount) return null;
                      return (
                        <div
                          key={color}
                          className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                        >
                          <span
                            className="w-3 h-3 rounded-full inline-block border border-slate-300 dark:border-slate-600"
                            style={{ backgroundColor: colorSwatch[color] }}
                          />
                          <span>{amount}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {isReserved && isMyTurn && ownerId === me.id && (
                  <button
                    onClick={() => {
                      setPreviewCard(null);
                      setActiveCard(card);
                    }}
                    disabled={!canBuyNow}
                    className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                      canBuyNow
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {t('purchaseCard')}
                  </button>
                )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <Settlement isOnlineMode={isOnlineMode} socket={socket} />
    </div>
  );
}
