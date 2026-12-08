import { GameState, Player, DevelopmentCard, GemColor, BaseGemColor } from '../types/game';
import { GameValidator } from './validator';
import { MAX_SCORE } from '../constants/config';

export class GameActions {
  /**
   * 购买发展卡
   */
  static purchaseCard(
    state: GameState,
    playerId: string,
    card: DevelopmentCard,
    isFromReserved: boolean = false,
  ): GameState {
    const playerIndex = state.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) return state;

    const player = state.players[playerIndex];
    if (!GameValidator.canPurchaseCard(player, card)) return state;

    const newState = {
      ...state,
      nobles: [...state.nobles],
      players: [...state.players],
      bank: { ...state.bank },
      board: { ...state.board },
      decks: { ...state.decks },
      pendingChips: null as typeof state.pendingChips,
    };
    const newPlayer = { ...player, chips: { ...player.chips }, cards: [...player.cards] };
    const bonuses = GameValidator.getPlayerBonuses(player);

    // 1. 扣费逻辑
    const colors: BaseGemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];
    for (const color of colors) {
      const cost = card.cost[color] || 0;
      const bonus = bonuses[color] || 0;
      const actualCostNeeded = Math.max(0, cost - bonus);

      if (actualCostNeeded > 0) {
        const fromChips = Math.min(newPlayer.chips[color], actualCostNeeded);
        newPlayer.chips[color] -= fromChips;
        newState.bank[color] += fromChips;

        const remainingFromGold = actualCostNeeded - fromChips;
        if (remainingFromGold > 0) {
          newPlayer.chips.gold -= remainingFromGold;
          newState.bank.gold += remainingFromGold;
        }
      }
    }

    // 2. 转移卡牌
    newPlayer.cards.push(card);
    newPlayer.score += card.score;

    if (isFromReserved) {
      newPlayer.reservedCards = newPlayer.reservedCards.filter((c) => c.id !== card.id);
    } else {
      this.removeCardFromBoard(newState, card);
    }

    // 3. 检查贵族访问
    this.checkNobleVisits(newState, newPlayer);

    newState.players[playerIndex] = newPlayer;
    newState.logs.push(`${newPlayer.name} đã mua thẻ cấp ${card.level}`);

    return this.nextTurn(newState);
  }

  /**
   * 拿取筹码
   */
  static takeChips(state: GameState, playerId: string, taking: Partial<Record<GemColor, number>>): GameState {
    const playerIndex = state.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) return state;

    // 只有当前回合玩家才能拿筹码（防止回合结束后仍可确认拿取）
    if (state.players[state.currentPlayerIndex].id !== playerId) return state;

    if (!GameValidator.canTakeChips(state.bank, taking)) return state;

    const newState = {
      ...state,
      players: [...state.players],
      bank: { ...state.bank },
      pendingDiscard: null as typeof state.pendingDiscard,
      pendingChips: null as typeof state.pendingChips,
    };
    const newPlayer = { ...state.players[playerIndex], chips: { ...state.players[playerIndex].chips } };

    for (const [color, count] of Object.entries(taking)) {
      if (count && count > 0) {
        const gemColor = color as GemColor;
        newPlayer.chips[gemColor] += count;
        newState.bank[gemColor] -= count;
      }
    }

    newState.players[playerIndex] = newPlayer;
    newState.logs.push(
      `${newPlayer.name} đã lấy đá quý: ${Object.entries(taking)
        .map(([c, v]) => `${c}x${v}`)
        .join(', ')}`,
    );

    // 检查是否超过10个筹码
    const excessChips = GameValidator.getExcessChips(newPlayer);
    if (excessChips > 0) {
      newState.pendingDiscard = {
        playerId: newPlayer.id,
        amount: excessChips,
      };
      return newState;
    }

    return this.nextTurn(newState);
  }

  /**
   * 保留卡牌
   */
  static reserveCard(state: GameState, playerId: string, card: DevelopmentCard): GameState {
    const playerIndex = state.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) return state;

    const player = state.players[playerIndex];
    if (!GameValidator.canReserveCard(player)) return state;

    const newState = {
      ...state,
      players: [...state.players],
      bank: { ...state.bank },
      board: { ...state.board },
      decks: { ...state.decks },
      pendingDiscard: null as typeof state.pendingDiscard,
      pendingChips: null as typeof state.pendingChips,
    };

    const newPlayer = { ...player, chips: { ...player.chips }, reservedCards: [...player.reservedCards] };

    // 从面板移除卡牌并尝试给一个黄金
    this.removeCardFromBoard(newState, card);
    if (newState.bank.gold > 0) {
      newPlayer.chips.gold += 1;
      newState.bank.gold -= 1;
    }

    newPlayer.reservedCards.push(card);
    newState.players[playerIndex] = newPlayer;
    newState.logs.push(`${newPlayer.name} đã giữ thẻ cấp ${card.level}`);

    // 检查是否超过10个筹码
    const excessChips = GameValidator.getExcessChips(newPlayer);
    if (excessChips > 0) {
      newState.pendingDiscard = {
        playerId: newPlayer.id,
        amount: excessChips,
      };
      return newState;
    }

    return this.nextTurn(newState);
  }

  private static removeCardFromBoard(state: GameState, card: DevelopmentCard) {
    const levelKey = `level${card.level}` as keyof typeof state.board;
    const deckKey = `level${card.level}` as keyof typeof state.decks;

    // 确保克隆对应的数组，避免直接修改原始 state
    state.board[levelKey] = [...state.board[levelKey]];
    state.decks[deckKey] = [...state.decks[deckKey]];

    const cardIndex = state.board[levelKey].findIndex((c) => c.id === card.id);

    if (cardIndex !== -1) {
      if (state.decks[deckKey].length > 0) {
        const newCard = state.decks[deckKey].pop()!;
        // 在原位置替换卡牌，确保 UI 位置不闪烁
        state.board[levelKey][cardIndex] = newCard;
      } else {
        // 如果牌堆没牌了，才从数组中移除
        state.board[levelKey].splice(cardIndex, 1);
      }
    }
  }

  private static checkNobleVisits(state: GameState, player: Player) {
    const bonuses = GameValidator.getPlayerBonuses(player);
    const availableNobles = [...state.nobles];

    for (let i = 0; i < availableNobles.length; i++) {
      const noble = availableNobles[i];
      const canVisit = (Object.keys(noble.cost) as BaseGemColor[]).every(
        (color) => bonuses[color] >= (noble.cost[color] || 0),
      );

      if (canVisit) {
        player.nobles = [...player.nobles, noble];
        player.score += noble.score;
        state.nobles = state.nobles.filter((n) => n.id !== noble.id);
        break; // 每回合只能被一个贵族访问
      }
    }
  }

  private static nextTurn(state: GameState): GameState {
    const nextIndex = (state.currentPlayerIndex + 1) % state.players.length;

    // 如果回到第一个玩家，且有人已经达到15分，标记最后一轮
    if (nextIndex === 0) {
      if (state.players.some((p) => p.score >= MAX_SCORE)) {
        state.isLastRound = true;
      }

      if (state.isLastRound) {
        state.gameStatus = 'finished';
        state.winnerId = this.calculateWinner(state.players);
        return state;
      }
    }

    state.currentPlayerIndex = nextIndex;
    state.turnCount++;
    state.turnStartTime = Date.now();
    if (state.logs.length > 50) state.logs = state.logs.slice(-50);
    return state;
  }

  private static calculateWinner(players: Player[]): string {
    return [...players].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // 这里的规则：分数相同，买卡最少的赢
      return a.cards.length - b.cards.length;
    })[0].id;
  }

  /**
   * 更新当前回合玩家的预选筹码（不推进回合，由客户端确认动作触发）
   */
  static setPendingChips(state: GameState, chips: Partial<Record<GemColor, number>> | null): GameState {
    const normalized = chips && Object.keys(chips).length > 0 ? chips : null;
    if (normalized && !GameValidator.canTakeChips(state.bank, normalized)) return state;
    if (JSON.stringify(state.pendingChips ?? null) === JSON.stringify(normalized ?? null)) return state;
    return { ...state, pendingChips: normalized };
  }

  /**
   * 跳过回合（超时自动触发）
   */
  static passTurn(state: GameState, playerId: string): GameState {
    const currentPlayer = state.players[state.currentPlayerIndex];
    if (currentPlayer.id !== playerId) return state;

    const newState: GameState = {
      ...state,
      // 保留已有待弃置（拿取筹码后未弃置的情况），新触发的待弃置在下方覆盖
      pendingDiscard: state.pendingDiscard,
      pendingChips: null,
      logs: [...state.logs],
    };

    // 待选筹码（未点确认的预选）在回合结束时自动获取，超出的部分随后自动弃置
    const pendingChips: Partial<Record<GemColor, number>> = state.pendingChips || {};

    if (Object.keys(pendingChips).length > 0 && GameValidator.canTakeChips(newState.bank, pendingChips)) {
      const playerIndex = newState.players.findIndex((p) => p.id === playerId);
      if (playerIndex !== -1) {
        const newPlayer = { ...newState.players[playerIndex], chips: { ...newState.players[playerIndex].chips } };
        for (const [color, count] of Object.entries(pendingChips)) {
          if (count && count > 0) {
            const gemColor = color as GemColor;
            newPlayer.chips[gemColor] += count;
            newState.bank[gemColor] -= count;
          }
        }
        newState.players[playerIndex] = newPlayer;
        newState.logs.push(
          `${newPlayer.name} hết giờ, tự động lấy đá quý: ${Object.entries(pendingChips)
            .map(([c, v]) => `${c}x${v}`)
            .join(', ')}`,
        );

        // 超过10个筹码时进入待弃置状态
        const excessChips = GameValidator.getExcessChips(newPlayer);
        if (excessChips > 0) {
          newState.pendingDiscard = {
            playerId: newPlayer.id,
            amount: excessChips,
          };
        }
      }
    }

    // 如果存在待弃置的筹码（超过10个），自动弃置到10个
    if (newState.pendingDiscard) {
      const playerIndex = newState.players.findIndex((p) => p.id === playerId);
      if (playerIndex === -1) return state;

      const player = newState.players[playerIndex];
      const totalChips = Object.values(player.chips).reduce((a, b) => a + b, 0);
      const excess = totalChips - 10;

      if (excess > 0) {
        const toDiscard: Partial<Record<GemColor, number>> = {};
        // 优先弃置数量最多的颜色，凑够 excess 个
        const colors: [GemColor, number][] = Object.entries(player.chips).filter(
          ([c]) => c !== 'gold',
        ) as [GemColor, number][];
        colors.sort((a, b) => b[1] - a[1]);
        let remaining = excess;
        for (const [color, count] of colors) {
          const discardCount = Math.min(count, remaining);
          if (discardCount > 0) {
            toDiscard[color] = discardCount;
            remaining -= discardCount;
          }
          if (remaining <= 0) break;
        }

        const newPlayer = { ...player, chips: { ...player.chips } };
        for (const [color, count] of Object.entries(toDiscard)) {
          if (count && count > 0) {
            newPlayer.chips[color as GemColor] -= count;
            newState.bank[color as GemColor] += count;
          }
        }
        newState.players[playerIndex] = newPlayer;
        newState.logs.push(
          `${player.name} hết giờ, tự động trả lại đá quý: ${Object.entries(toDiscard)
            .map(([c, v]) => `${c}x${v}`)
            .join(', ')}`,
        );
      }
    }

    newState.logs.push(`${currentPlayer.name} đã bỏ qua lượt`);

    return this.nextTurn(newState);
  }

  /**
   * 弃置筹码
   */
  static discardChips(state: GameState, playerId: string, discarding: Partial<Record<GemColor, number>>): GameState {
    const playerIndex = state.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) return state;

    const player = state.players[playerIndex];

    // 验证弃置操作是否合法
    if (!GameValidator.canDiscardChips(player, discarding)) return state;

    const newState = {
      ...state,
      players: [...state.players],
      bank: { ...state.bank },
      pendingDiscard: null,
      pendingChips: null,
    };
    const newPlayer = { ...player, chips: { ...player.chips } };

    // 从玩家筹码中扣除，归还到银行
    for (const [color, count] of Object.entries(discarding)) {
      if (count && count > 0) {
        const gemColor = color as GemColor;
        newPlayer.chips[gemColor] -= count;
        newState.bank[gemColor] += count;
      }
    }

    newState.players[playerIndex] = newPlayer;
    newState.logs.push(
      `${newPlayer.name} đã trả lại đá quý: ${Object.entries(discarding)
        .map(([c, v]) => `${c}x${v}`)
        .join(', ')}`,
    );

    return this.nextTurn(newState);
  }
}
