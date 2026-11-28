'use client';

import { useEffect, useState } from 'react';
import { useAnimationStore } from '@/store/useAnimationStore';
import FlyingChip from './FlyingChip';
import Card from './Card';
import { motion, AnimatePresence } from 'framer-motion';
import { GemColor, BaseGemColor, DevelopmentCard, Noble } from '@/types/game';
import { delay } from '@/utils/common';

export default function AnimationPlayer() {
  const {
    currentAnimation,
    consumeOne,
    removeFrozenSlot,
    removeFrozenNoble,
    removeFrozenReserved,
    queue,
    frozenReserved,
  } = useAnimationStore();
  const [activeFlyingChips, setActiveFlyingChips] = useState<
    {
      id: string;
      color: GemColor;
      start: { x: number; y: number };
      end: { x: number; y: number };
      delay: number;
    }[]
  >([]);

  // Specific states for complex animations
  const [purchasingCardAnim, setPurchasingCardAnim] = useState<{
    card: DevelopmentCard;
    start: { x: number; y: number };
    target: { x: number; y: number };
  } | null>(null);

  const [reservingCardAnim, setReservingCardAnim] = useState<{
    card: DevelopmentCard;
    start: { x: number; y: number };
    target: { x: number; y: number };
  } | null>(null);

  const [acquiringNobleAnim, setAcquiringNobleAnim] = useState<{
    noble: Noble;
    start: { x: number; y: number };
    target: { x: number; y: number };
  } | null>(null);

  useEffect(() => {
    if (!currentAnimation) return;

    const play = async () => {
      const { type, payload } = currentAnimation;

      try {
        if (type === 'chip_take' && payload.chips) {
          await playChipTake(payload.playerId, payload.chips);
        } else if (type === 'chip_discard' && payload.chips) {
          await playChipDiscard(payload.playerId, payload.chips);
        } else if (type === 'card_purchase' && payload.card) {
          await playCardPurchase(payload.playerId, payload.card, payload.fromSlot, payload.fromReserved);
        } else if (type === 'card_reserve' && payload.card) {
          await playCardReserve(payload.playerId, payload.card, payload.fromSlot, payload.fromDeckLevel);
        } else if (type === 'noble_acquire' && payload.noble) {
          await playNobleAcquire(payload.playerId, payload.noble);
        }
      } catch (e) {
        console.error('Animation error', e);
      } finally {
        // Ensure cleanup happens even if error
        setActiveFlyingChips([]);
        setPurchasingCardAnim(null);
        setReservingCardAnim(null);
        setAcquiringNobleAnim(null);
        consumeOne(); // Done, next!
      }
    };

    console.log('currentAnimation', currentAnimation);
    console.log('queue', queue);

    play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentAnimation, consumeOne, removeFrozenSlot, removeFrozenNoble, removeFrozenReserved]);

  // --- Animation Implementations ---

  const playChipTake = async (playerId: string, chips: { color: GemColor; amount: number }[]) => {
    const newFlying: typeof activeFlyingChips = [];

    // Bank -> Player
    chips.forEach(({ color, amount }) => {
      const bankEl = document.getElementById(`bank-chip-${color}`);
      const playerEl = document.getElementById(`player-${playerId}-chip-${color}`);

      if (bankEl && playerEl) {
        const bankRect = bankEl.getBoundingClientRect();
        const playerRect = playerEl.getBoundingClientRect();

        for (let i = 0; i < amount; i++) {
          newFlying.push({
            id: `take-${color}-${Date.now()}-${i}`,
            color,
            start: { x: bankRect.left, y: bankRect.top },
            end: {
              x: playerRect.left - playerRect.width,
              y: playerRect.top - playerRect.height,
            },
            delay: i * 0.1,
          });
        }
      }
    });

    if (newFlying.length > 0) {
      setActiveFlyingChips(newFlying);
      // Wait for animation to finish (longest delay + duration)
      // duration is ~0.6s
      const maxDelay = Math.max(...newFlying.map((f) => f.delay));
      await delay((maxDelay + 0.8) * 1000);
      setActiveFlyingChips([]);
    }
  };

  const playChipDiscard = async (playerId: string, chips: { color: GemColor; amount: number }[]) => {
    const newFlying: typeof activeFlyingChips = [];

    // Player -> Bank (与 playChipTake 相反)
    chips.forEach(({ color, amount }) => {
      const playerEl = document.getElementById(`player-${playerId}-chip-${color}`);
      const bankEl = document.getElementById(`bank-chip-${color}`);

      if (playerEl && bankEl) {
        const playerRect = playerEl.getBoundingClientRect();
        const bankRect = bankEl.getBoundingClientRect();

        for (let i = 0; i < amount; i++) {
          newFlying.push({
            id: `discard-${color}-${Date.now()}-${i}`,
            color,
            start: { x: playerRect.left, y: playerRect.top },
            end: {
              x: bankRect.left,
              y: bankRect.top,
            },
            delay: i * 0.1,
          });
        }
      }
    });

    if (newFlying.length > 0) {
      setActiveFlyingChips(newFlying);
      const maxDelay = Math.max(...newFlying.map((f) => f.delay));
      await delay((maxDelay + 0.8) * 1000);
      setActiveFlyingChips([]);
    }
  };

  const playCardPurchase = async (
    playerId: string,
    card: DevelopmentCard,
    fromSlot?: { level: number; index: number },
    fromReserved?: boolean,
  ) => {
    // 1. Pay chips (Player -> Card/Bank? Usually Player -> Card Center or Bank)
    // Board implementation: Player -> Card Position
    const cardId = card.id;
    // Try to find the card element. If it's frozen, it should be there.

    console.log(frozenReserved);
    let cardEl = document.getElementById(`card-${cardId}`);

    // If from reserved, look for reserved card element
    if (fromReserved) {
      cardEl = document.getElementById(`reserved-card-${cardId}`);
    }

    // Fallback position if card not found (center screen)
    const cardRect = cardEl?.getBoundingClientRect() || {
      left: window.innerWidth / 2,
      top: window.innerHeight / 2,
      width: 0,
      height: 0,
    };

    const newFlying: typeof activeFlyingChips = [];

    (Object.entries(card.cost) as [BaseGemColor, number][]).forEach(([color, amount]) => {
      const playerChipEl = document.getElementById(`player-${playerId}-chip-${color}`);
      if (playerChipEl && (amount || 0) > 0) {
        const playerRect = playerChipEl.getBoundingClientRect();
        for (let i = 0; i < (amount || 0); i++) {
          newFlying.push({
            id: `pay-${color}-${Date.now()}-${i}`,
            color: color as GemColor,
            start: { x: playerRect.left, y: playerRect.top },
            end: {
              x: cardRect.left + 6,
              y: cardRect.top + cardRect.height / 2 + 6,
            },
            delay: i * 0.1,
          });
        }
      }
    });

    if (newFlying.length > 0) {
      setActiveFlyingChips(newFlying);
      await delay(1000); // Wait for chips to fly
      setActiveFlyingChips([]);
    }

    // 2. Card flies to player
    const targetEl = document.getElementById(`player-status-${playerId}`);
    const targetRect = targetEl?.getBoundingClientRect() || {
      left: window.innerWidth / 2,
      top: window.innerHeight,
      width: 0,
      height: 0,
    };

    // TODO: 移除或优化这个动画
    setPurchasingCardAnim({
      card,
      start: { x: cardRect.left, y: cardRect.top },
      target: {
        x: targetRect.left + targetRect.width / 2,
        y: targetRect.top + targetRect.height / 2,
      },
    });

    if (fromSlot) {
      // Hide the frozen card so we don't see double
      const slotKey = `${fromSlot.level}-${fromSlot.index}`;
      removeFrozenSlot(slotKey);
    }

    if (fromReserved) {
      removeFrozenReserved(card.id);
    }

    await delay(1500);
    setPurchasingCardAnim(null);
  };

  const playCardReserve = async (
    playerId: string,
    card: DevelopmentCard,
    fromSlot?: { level: number; index: number },
    fromDeckLevel?: number,
  ) => {
    // 1. Determine Start Position
    let startRect = {
      left: window.innerWidth / 2,
      top: window.innerHeight / 2,
      width: 0,
      height: 0,
    };

    if (fromSlot) {
      // From board slot
      const cardEl = document.getElementById(`card-${card.id}`);
      if (cardEl) startRect = cardEl.getBoundingClientRect();
    } else if (fromDeckLevel) {
      // From deck (blind reserve)
      const deckEl = document.getElementById(`deck-level${fromDeckLevel}`);
      if (deckEl) startRect = deckEl.getBoundingClientRect();
    }

    // 2. Determine Target Position (Reserved Area)
    const targetEl =
      document.getElementById(`player-${playerId}-reserved-container`) ||
      document.getElementById(`player-status-${playerId}`);

    const targetRect = targetEl?.getBoundingClientRect() || {
      left: window.innerWidth / 2,
      top: window.innerHeight,
      width: 0,
      height: 0,
    };

    const targetPos = {
      x: targetRect.left + (targetRect.width > 100 ? 50 : targetRect.width / 2), // Aim for start of container or center
      y: targetRect.top + targetRect.height / 2,
    };

    setReservingCardAnim({
      card,
      start: { x: startRect.left, y: startRect.top },
      target: targetPos,
    });

    if (fromSlot) {
      const slotKey = `${fromSlot.level}-${fromSlot.index}`;
      removeFrozenSlot(slotKey);
    }

    await delay(1200);
    setReservingCardAnim(null);
  };

  const playNobleAcquire = async (playerId: string, noble: Noble) => {
    const nobleEl = document.getElementById(`noble-${noble.id}`);
    const startRect = nobleEl?.getBoundingClientRect() || {
      left: window.innerWidth / 2,
      top: 100,
    };

    const targetEl = document.getElementById(`player-status-${playerId}`);
    const targetRect = targetEl?.getBoundingClientRect() || {
      left: window.innerWidth / 2,
      top: window.innerHeight,
      width: 0,
      height: 0,
    };

    setAcquiringNobleAnim({
      noble,
      start: { x: startRect.left, y: startRect.top },
      target: {
        x: targetRect.left + targetRect.width / 2,
        y: targetRect.top + targetRect.height / 2,
      },
    });

    // 移除冻结的贵族，让实际的 DOM 元素可以消失
    removeFrozenNoble(noble.id);

    await delay(3000);
    setAcquiringNobleAnim(null);
  };

  return (
    <>
      {/* Purchasing Card Layer */}
      <AnimatePresence>
        {purchasingCardAnim && (
          <div className="fixed top-0 left-0 w-full h-full z-100 pointer-events-none">
            {/* 正常飞行模式 */}
            <motion.div
              initial={{
                x: purchasingCardAnim.start.x,
                y: purchasingCardAnim.start.y,
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: [purchasingCardAnim.start.x, purchasingCardAnim.start.x - 12, purchasingCardAnim.target.x - 64],
                y: [purchasingCardAnim.start.y, purchasingCardAnim.start.y - 12, purchasingCardAnim.target.y - 88],
                scale: [1, 1.2, 0.1],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 1.5,
                times: [0, 0.6, 1],
                ease: 'easeOut',
              }}
              className="absolute w-24 md:w-32"
            >
              <Card card={purchasingCardAnim.card} size="md" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reserving Card Layer */}
      <AnimatePresence>
        {reservingCardAnim && (
          <div className="fixed top-0 left-0 w-full h-full z-100 pointer-events-none">
            <motion.div
              initial={{
                x: reservingCardAnim.start.x,
                y: reservingCardAnim.start.y,
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: reservingCardAnim.target.x,
                y: reservingCardAnim.target.y,
                scale: [1, 1.1, 0.5],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 1.2,
                ease: 'easeInOut',
              }}
              className="absolute w-24 md:w-32"
            >
              <Card card={reservingCardAnim.card} size="md" />
              <div className="absolute inset-0 border-4 border-yellow-400 rounded-lg animate-pulse pointer-events-none" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Noble Acquire Layer */}
      <AnimatePresence>
        {acquiringNobleAnim && (
          <div className="fixed inset-0 z-120 flex items-center justify-center pointer-events-none">
            <motion.div
              initial={{
                x: acquiringNobleAnim.start.x - (window.innerWidth / 2 - 40),
                y: acquiringNobleAnim.start.y - (window.innerHeight / 2 - 48),
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: [null, 0, acquiringNobleAnim.target.x - window.innerWidth / 2],
                y: [null, 0, acquiringNobleAnim.target.y - window.innerHeight / 2],
                scale: [1, 2.5, 0.1],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 2.5,
                times: [0, 0.2, 1],
                ease: 'easeInOut',
              }}
              className={
                acquiringNobleAnim.noble.image
                  ? 'relative w-22 h-22 rounded-lg overflow-hidden bg-slate-900 shadow-2xl border-2 border-yellow-400'
                  : 'relative w-20 h-24 rounded-lg bg-white shadow-2xl border-2 border-yellow-400 flex flex-col p-2'
              }
            >
              {acquiringNobleAnim.noble.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={acquiringNobleAnim.noble.image}
                  alt="Noble"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              ) : (
                <>
                  <span className="text-xl font-black text-slate-800 mb-1">{acquiringNobleAnim.noble.score}</span>
                  {/* Simple noble content for animation */}
                  <div className="flex flex-col gap-1">
                    {(Object.entries(acquiringNobleAnim.noble.cost) as [BaseGemColor, number][]).map(([color, amount]) => (
                      <div key={color} className="flex items-center gap-1">
                        <div
                          className="w-2.5 h-2.5 md:w-4 md:h-4 rounded shadow-sm"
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
                        />
                        <span className="text-[10px] md:text-xs font-bold text-slate-600">{amount}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Effects */}
              <motion.div
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.5, repeat: 3 }}
                className="absolute inset-0 rounded-lg border-4 border-yellow-400"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Flying Chips Layer */}
      {activeFlyingChips.map((chip) => (
        <FlyingChip
          key={chip.id}
          color={chip.color}
          startPos={chip.start}
          endPos={chip.end}
          delay={chip.delay}
          onComplete={() => {
            // Optional: remove individual chip?
            // We clear all at end of sequence anyway.
          }}
        />
      ))}
    </>
  );
}
