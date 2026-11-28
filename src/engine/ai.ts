import { GameState, Player, GemColor, BaseGemColor, DevelopmentCard } from '../types/game';
import { GameValidator } from './validator';
import { GameActions } from './actions';

export class SimpleAI {
  static getBestAction(state: GameState, playerId: string): GameState {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return state;

    // 0. 如果拿取/保留筹码后超过10个，必须先弃置，否则回合无法推进
    if (state.pendingDiscard && state.pendingDiscard.playerId === playerId) {
      const discarding = this.chooseChipsToDiscard(player, state.pendingDiscard.amount);
      return GameActions.discardChips(state, playerId, discarding);
    }

    // 1. 尝试购买卡牌 (优先购买能买得起的最高分卡牌)
    const affordableCards: { card: DevelopmentCard; isReserved: boolean }[] = [];

    // 检查面板上的卡
    for (const level of ['level1', 'level2', 'level3'] as const) {
      for (const card of state.board[level]) {
        if (GameValidator.canPurchaseCard(player, card)) {
          affordableCards.push({ card, isReserved: false });
        }
      }
    }

    // 检查保留的卡
    for (const card of player.reservedCards) {
      if (GameValidator.canPurchaseCard(player, card)) {
        affordableCards.push({ card, isReserved: true });
      }
    }

    if (affordableCards.length > 0) {
      const bestCard = affordableCards.sort((a, b) => b.card.score - a.card.score)[0];
      return GameActions.purchaseCard(state, playerId, bestCard.card, bestCard.isReserved);
    }

    // 2. 尝试拿筹码
    const currentChips = Object.values(player.chips).reduce((a, b) => a + b, 0);
    const colors = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'] as BaseGemColor[];
    const availableColors = colors.filter((c) => state.bank[c] > 0);

    // 优先尝试拿3个不同色
    if (currentChips <= 7 && availableColors.length >= 3) {
      const taking = {
        [availableColors[0]]: 1,
        [availableColors[1]]: 1,
        [availableColors[2]]: 1,
      };
      if (GameValidator.canTakeChips(state.bank, taking)) {
        return GameActions.takeChips(state, playerId, taking);
      }
    }

    // 尝试拿2个同色
    if (currentChips <= 8) {
      for (const color of availableColors) {
        if (state.bank[color] >= 4) {
          const taking = { [color]: 2 };
          if (GameValidator.canTakeChips(state.bank, taking)) {
            return GameActions.takeChips(state, playerId, taking);
          }
        }
      }
    }

    // 3. 如果都做不了，尝试保留一张卡
    for (const level of ['level3', 'level2', 'level1'] as const) {
      if (state.board[level].length > 0 && GameValidator.canReserveCard(player)) {
        return GameActions.reserveCard(state, playerId, state.board[level][0]);
      }
    }

    // 4. 实在不行，跳过（理论上不会发生）
    return state;
  }

  /**
   * 选择需要弃置的筹码：优先弃置数量最多的颜色（保留黄金），凑够需要弃置的数量
   */
  private static chooseChipsToDiscard(player: Player, amount: number): Partial<Record<GemColor, number>> {
    const colors = (['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'] as BaseGemColor[])
      .map((color) => [color, player.chips[color]] as [BaseGemColor, number])
      .sort((a, b) => b[1] - a[1]);

    const discarding: Partial<Record<GemColor, number>> = {};
    let remaining = amount;
    for (const [color, count] of colors) {
      if (remaining <= 0) break;
      const discardCount = Math.min(count, remaining);
      if (discardCount > 0) {
        discarding[color] = discardCount;
        remaining -= discardCount;
      }
    }
    return discarding;
  }
}
