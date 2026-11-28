import { GameState, GemColor, DevelopmentCard, Noble } from '@/types/game';
import { AnimationEvent } from '@/types/animation';

// 辅助函数：检测筹码变化（银行减少 = 玩家拿取）
function detectChipsTaken(
  prevBank: Record<GemColor, number>,
  nextBank: Record<GemColor, number>,
): { color: GemColor; amount: number }[] {
  const changes: { color: GemColor; amount: number }[] = [];
  (Object.keys(prevBank) as GemColor[]).forEach((color) => {
    const prevCount = prevBank[color];
    const nextCount = nextBank[color];
    if (nextCount < prevCount) {
      changes.push({
        color,
        amount: prevCount - nextCount,
      });
    }
  });
  return changes;
}

// 辅助函数：检测筹码弃置（玩家减少 + 银行增加，非购买场景）
function detectChipsDiscarded(
  prevState: GameState,
  nextState: GameState,
  playerId: string,
): { color: GemColor; amount: number }[] | null {
  const prevPlayer = prevState.players.find((p) => p.id === playerId);
  const nextPlayer = nextState.players.find((p) => p.id === playerId);

  if (!prevPlayer || !nextPlayer) return null;

  // 检测玩家筹码减少 + 银行增加
  const changes: { color: GemColor; amount: number }[] = [];
  (Object.keys(prevPlayer.chips) as GemColor[]).forEach((color) => {
    const prevPlayerCount = prevPlayer.chips[color];
    const nextPlayerCount = nextPlayer.chips[color];
    const prevBankCount = prevState.bank[color];
    const nextBankCount = nextState.bank[color];

    // 玩家减少且银行增加
    if (nextPlayerCount < prevPlayerCount && nextBankCount > prevBankCount) {
      const playerDecrease = prevPlayerCount - nextPlayerCount;
      const bankIncrease = nextBankCount - prevBankCount;

      // 确保数量一致（是弃置而非购买）
      if (playerDecrease === bankIncrease) {
        changes.push({
          color,
          amount: playerDecrease,
        });
      }
    }
  });

  return changes.length > 0 ? changes : null;
}

// 辅助函数：检测卡牌购买
function detectCardPurchase(
  prevState: GameState,
  nextState: GameState,
  playerId: string,
): { card: DevelopmentCard; slot?: { level: number; index: number }; fromReserved?: boolean } | null {
  const prevPlayer = prevState.players.find((p) => p.id === playerId);
  const nextPlayer = nextState.players.find((p) => p.id === playerId);

  if (!prevPlayer || !nextPlayer) return null;

  // 简单的判定：卡牌数量增加了
  if (nextPlayer.cards.length > prevPlayer.cards.length) {
    const newCard = nextPlayer.cards[nextPlayer.cards.length - 1];

    // 1. 尝试在旧的 board 中找到这张卡的位置
    let slot: { level: number; index: number } | undefined;

    for (let lvl = 3; lvl >= 1; lvl--) {
      const levelKey = `level${lvl}` as keyof typeof prevState.board;
      const idx = prevState.board[levelKey].findIndex((c) => c.id === newCard.id);
      if (idx !== -1) {
        slot = { level: lvl, index: idx };
        break;
      }
    }

    if (slot) {
      return { card: newCard, slot };
    }

    // 2. 尝试在玩家的预留卡中找到这张卡
    const wasReserved = prevPlayer.reservedCards.some((c) => c.id === newCard.id);
    if (wasReserved) {
      return { card: newCard, fromReserved: true };
    }

    return { card: newCard }; // 可能无法追踪来源（异常情况）
  }
  return null;
}

// 辅助函数：检测卡牌保留
function detectCardReserve(
  prevState: GameState,
  nextState: GameState,
  playerId: string,
): { card: DevelopmentCard; slot?: { level: number; index: number }; deckLevel?: number } | null {
  const prevPlayer = prevState.players.find((p) => p.id === playerId);
  const nextPlayer = nextState.players.find((p) => p.id === playerId);

  if (!prevPlayer || !nextPlayer) return null;

  if (nextPlayer.reservedCards.length > prevPlayer.reservedCards.length) {
    // 假设最新保留的是最后一个（通常是这样，除非逻辑改变）
    // 为了更稳健，可以对比差异，但这里先取最后一个
    const newCard = nextPlayer.reservedCards[nextPlayer.reservedCards.length - 1];

    // 尝试在旧的 board 中找到这张卡
    let slot: { level: number; index: number } | undefined;
    for (let lvl = 3; lvl >= 1; lvl--) {
      const levelKey = `level${lvl}` as keyof typeof prevState.board;
      const idx = prevState.board[levelKey].findIndex((c) => c.id === newCard.id);
      if (idx !== -1) {
        slot = { level: lvl, index: idx };
        break;
      }
    }

    if (slot) {
      return { card: newCard, slot };
    } else {
      // 如果不在牌面上，那肯定是从牌堆顶拿的
      return { card: newCard, deckLevel: newCard.level };
    }
  }
  return null;
}

// 辅助函数：检测贵族获取
function detectNobleAcquire(prevState: GameState, nextState: GameState): { playerId: string; noble: Noble } | null {
  for (const nextPlayer of nextState.players) {
    const prevPlayer = prevState.players.find((p) => p.id === nextPlayer.id);
    if (!prevPlayer) continue;

    if (nextPlayer.nobles.length > prevPlayer.nobles.length) {
      // 找到了获取贵族的玩家
      const newNoble = nextPlayer.nobles.find((n) => !prevPlayer.nobles.some((pn) => pn.id === n.id));

      if (newNoble) {
        return { playerId: nextPlayer.id, noble: newNoble };
      }
    }
  }
  return null;
}

export function detectAnimationEvents(
  prevState: GameState | null,
  nextState: GameState,
  _myId: string, // 保留参数以便将来可能的扩展
): AnimationEvent[] {
  if (!prevState) return [];

  const events: AnimationEvent[] = [];

  // 确定行动玩家（通常是 prevState 的 currentPlayer）
  // 注意：如果是从 actions.ts 过来的状态，currentPlayerIndex 可能已经变了（nextTurn），
  // 所以行动的其实是 上一个状态的 currentPlayerIndex
  const activePlayerIndex = prevState.currentPlayerIndex;
  const activePlayer = prevState.players[activePlayerIndex];

  if (!activePlayer) return [];

  // 1. 检测筹码拿取 (Bank 减少)
  const chipsTaken = detectChipsTaken(prevState.bank, nextState.bank);
  if (chipsTaken.length > 0) {
    events.push({
      id: `anim-chips-${Date.now()}`,
      type: 'chip_take',
      timestamp: Date.now(),
      payload: {
        playerId: activePlayer.id,
        chips: chipsTaken,
      },
    });
  }

  // 2. 检测卡牌购买
  const cardPurchase = detectCardPurchase(prevState, nextState, activePlayer.id);
  if (cardPurchase) {
    events.push({
      id: `anim-card-buy-${Date.now()}`,
      type: 'card_purchase',
      timestamp: Date.now(),
      payload: {
        playerId: activePlayer.id,
        card: cardPurchase.card,
        fromSlot: cardPurchase.slot,
        fromReserved: cardPurchase.fromReserved,
      },
    });
  }

  // 3. 检测卡牌保留
  const cardReserve = detectCardReserve(prevState, nextState, activePlayer.id);
  if (cardReserve) {
    events.push({
      id: `anim-card-reserve-${Date.now()}`,
      type: 'card_reserve',
      timestamp: Date.now(),
      payload: {
        playerId: activePlayer.id,
        card: cardReserve.card,
        fromSlot: cardReserve.slot,
        fromDeckLevel: cardReserve.deckLevel,
      },
    });
  }

  // 4. 检测贵族获取
  const nobleAcquired = detectNobleAcquire(prevState, nextState);
  if (nobleAcquired) {
    events.push({
      id: `anim-noble-${Date.now()}`,
      type: 'noble_acquire',
      timestamp: Date.now(),
      payload: {
        playerId: nobleAcquired.playerId,
        noble: nobleAcquired.noble,
      },
    });
  }

  // 5. 检测筹码弃置
  const chipsDiscarded = detectChipsDiscarded(prevState, nextState, activePlayer.id);
  if (chipsDiscarded) {
    events.push({
      id: `anim-chips-discard-${Date.now()}`,
      type: 'chip_discard',
      timestamp: Date.now(),
      payload: {
        playerId: activePlayer.id,
        chips: chipsDiscarded,
      },
    });
  }

  return events;
}
