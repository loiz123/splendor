import { Player, DevelopmentCard, GemColor, BaseGemColor } from '../types/game';

export class GameValidator {
  /**
   * 获取玩家通过卡牌获得的永久加成
   */
  static getPlayerBonuses(player: Player): Record<BaseGemColor, number> {
    const bonuses: Record<BaseGemColor, number> = {
      diamond: 0,
      sapphire: 0,
      emerald: 0,
      ruby: 0,
      onyx: 0,
    };
    player.cards.forEach((card) => {
      bonuses[card.gemType]++;
    });
    return bonuses;
  }

  /**
   * 检查玩家是否能买得起某张卡
   */
  static canPurchaseCard(player: Player, card: DevelopmentCard): boolean {
    const bonuses = this.getPlayerBonuses(player);
    let goldNeeded = 0;

    const colors: BaseGemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];

    for (const color of colors) {
      const cost = card.cost[color] || 0;
      const bonus = bonuses[color] || 0;
      const chips = player.chips[color] || 0;

      const neededFromChips = Math.max(0, cost - bonus);
      if (chips < neededFromChips) {
        goldNeeded += neededFromChips - chips;
      }
    }

    return player.chips.gold >= goldNeeded;
  }

  /**
   * 检查拿取筹码的操作是否合法
   */
  static canTakeChips(bank: Record<GemColor, number>, taking: Partial<Record<GemColor, number>>): boolean {
    const colors = Object.entries(taking).filter(([, count]) => count! > 0) as [GemColor, number][];
    const totalCount = colors.reduce((acc, [, count]) => acc + count, 0);

    // 移除了10个筹码的限制，允许先拿后弃

    if (taking.gold) return false;

    if (totalCount === 3 && colors.length === 3) {
      return colors.every(([color]) => bank[color] > 0);
    }

    if (totalCount === 2 && colors.length === 1) {
      const [color] = colors[0];
      return bank[color] >= 4;
    }

    return false;
  }

  /**
   * 计算玩家需要弃置的筹码数量
   */
  static getExcessChips(player: Player): number {
    const totalChips = Object.values(player.chips).reduce((a, b) => a + b, 0);
    return Math.max(0, totalChips - 10);
  }

  /**
   * 检查弃置筹码的操作是否合法
   */
  static canDiscardChips(player: Player, discarding: Partial<Record<GemColor, number>>): boolean {
    const excessAmount = this.getExcessChips(player);

    // 计算弃置的总数
    const discardCount = Object.values(discarding).reduce((a, b) => a + (b || 0), 0);

    // 必须恰好弃置超出的数量
    if (discardCount !== excessAmount) return false;

    // 检查玩家是否有足够的筹码可以弃置
    for (const [color, count] of Object.entries(discarding)) {
      if (count && count > 0) {
        if (player.chips[color as GemColor] < count) return false;
      }
    }

    return true;
  }

  /**
   * 检查玩家是否能保留卡牌（最多3张）
   */
  static canReserveCard(player: Player): boolean {
    return player.reservedCards.length < 3;
  }
}
