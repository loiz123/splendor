import { GameState, Player, GemColor, BaseGemColor, DevelopmentCard } from '../types/game';
import { GameValidator } from './validator';
import { GameActions } from './actions';
import { MAX_SCORE } from '../constants/config';

const BASE_COLORS: BaseGemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];

export type AIDifficulty = 'easy' | 'hard';

export function getBotDisplayName(difficulty: AIDifficulty, existingNames: string[]): string {
  const base = difficulty === 'easy' ? 'ipad kid (ez)' : 'thua thì nín (skibidi)';
  if (!existingNames.includes(base)) return base;
  let n = 2;
  while (existingNames.includes(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

interface TargetEval {
  card: DevelopmentCard;
  isReserved: boolean;
  deficit: number;
  effectiveCost: number;
  goldUsed: number;
  score: number;
}

export class SimpleAI {
  static getBestAction(state: GameState, playerId: string, difficulty: AIDifficulty = 'hard'): GameState {
    if (difficulty === 'easy') {
      return this.getEasyAction(state, playerId);
    }

    const player = state.players.find((p) => p.id === playerId);
    if (!player) return state;

    const colorWeights = this.getColorWeights(state, player);
    const targets = this.evaluateAllTargets(state, player, colorWeights);

    // 0. Handle mandatory chip discard (>10 chips) by dropping chips least needed for top targets
    if (state.pendingDiscard && state.pendingDiscard.playerId === playerId) {
      const discarding = this.chooseChipsToDiscard(player, state.pendingDiscard.amount, targets);
      const afterDiscard = GameActions.discardChips(state, playerId, discarding);
      return afterDiscard === state ? GameActions.passTurn(state, playerId) : afterDiscard;
    }

    let bestScore = -Infinity;
    let bestAction: (() => GameState) | null = null;

    const consider = (score: number, fn: () => GameState) => {
      if (score > bestScore) {
        bestScore = score;
        bestAction = fn;
      }
    };

    const bonuses = GameValidator.getPlayerBonuses(player);
    const totalChips = Object.values(player.chips).reduce((a, b) => a + b, 0);
    const lateGame = player.score >= 8 || state.isLastRound;

    // 1. Evaluate purchasing any affordable card (board or reserved)
    for (const t of targets) {
      if (t.deficit > 0) continue;
      if (!GameValidator.canPurchaseCard(player, t.card)) continue;

      const noblePoints = this.wouldTriggerNoble(state, bonuses, t.card.gemType) ? 3 : 0;
      const newScore = player.score + t.card.score + noblePoints;
      let val = t.score + 24;

      if (newScore >= MAX_SCORE) {
        // Immediate win / last-round trigger: prioritize highest final score, fewest cards
        val += 1000 + newScore * 20;
      } else if (noblePoints > 0) {
        val += 36;
      }

      // Slight bonus for clearing a reserved slot; bonus for spending chips when near the 10-chip cap
      if (t.isReserved) val += 5;
      if (totalChips >= 8) val += 14;
      if (t.goldUsed > 0 && t.card.score < 2 && noblePoints === 0) {
        val -= t.goldUsed * 4;
      }

      consider(val, () => GameActions.purchaseCard(state, playerId, t.card, t.isReserved));
    }

    // 2. Evaluate chip-taking combinations against top unbought targets
    const unboughtTargets = targets.filter((t) => t.deficit > 0).slice(0, 4);
    const chipCandidates = this.generateChipCandidates(state.bank);

    for (const taking of chipCandidates) {
      const takeCount = Object.values(taking).reduce((a, b) => a + (b || 0), 0);
      if (takeCount === 0) continue;

      const val = this.scoreChipTake(taking, takeCount, totalChips, player, unboughtTargets, colorWeights, lateGame);
      consider(val, () => GameActions.takeChips(state, playerId, taking));
    }

    // 3. Evaluate reserving a card (offensive high-value target or defensive block against leading opponent)
    if (GameValidator.canReserveCard(player)) {
      const boardCards = [...state.board.level3, ...state.board.level2, ...state.board.level1];
      const opponents = state.players.filter((p) => p.id !== playerId);

      for (const card of boardCards) {
        const t = targets.find((x) => !x.isReserved && x.card.id === card.id);
        let val = -10;

        // Offensive reserve: lock in a strong target we are close to buying, especially with a gold chip available
        if (t && t.deficit > 0 && t.deficit <= 3 && (card.score >= 2 || t.score >= 22)) {
          val = t.score * 0.55 + (state.bank.gold > 0 ? 12 : 2) - t.deficit * 4;
          if (totalChips >= 10 && state.bank.gold > 0) val -= 8; // Avoid forced discard waste
        }

        // Defensive block: deny a high-point card an opponent can buy right now (especially if close to winning)
        for (const opp of opponents) {
          if (!GameValidator.canPurchaseCard(opp, card)) continue;
          const oppBonuses = GameValidator.getPlayerBonuses(opp);
          const oppNoble = this.wouldTriggerNoble(state, oppBonuses, card.gemType) ? 3 : 0;
          const oppNewScore = opp.score + card.score + oppNoble;

          if (oppNewScore >= MAX_SCORE) {
            val = Math.max(val, 450 + oppNewScore * 10);
          } else if (opp.score >= 9 && card.score + oppNoble >= 3) {
            val = Math.max(val, 32 + (card.score + oppNoble) * 6 + (state.bank.gold > 0 ? 6 : 0));
          }
        }

        if (val > 0) {
          consider(val, () => GameActions.reserveCard(state, playerId, card));
        }
      }
    }

    if (bestAction) {
      const next = (bestAction as () => GameState)();
      if (next !== state) return next;
    }

    // Fallback: take any legal chip or reserve if board is nearly exhausted
    if (chipCandidates.length > 0) {
      const next = GameActions.takeChips(state, playerId, chipCandidates[0]);
      if (next !== state) return next;
    }
    for (const level of ['level3', 'level2', 'level1'] as const) {
      if (state.board[level].length > 0 && GameValidator.canReserveCard(player)) {
        const next = GameActions.reserveCard(state, playerId, state.board[level][0]);
        if (next !== state) return next;
      }
    }

    return state;
  }

  /**
   * Compute synergy weight for each gem color based on remaining nobles and high-value board/reserved targets.
   */
  private static getColorWeights(state: GameState, player: Player): Record<BaseGemColor, number> {
    const bonuses = GameValidator.getPlayerBonuses(player);
    const weights: Record<BaseGemColor, number> = {
      diamond: 1,
      sapphire: 1,
      emerald: 1,
      ruby: 1,
      onyx: 1,
    };

    // 1. Noble synergy: heavily favor colors needed for the closest nobles
    for (const noble of state.nobles) {
      let totalMissing = 0;
      const missingByColor: Partial<Record<BaseGemColor, number>> = {};

      for (const color of BASE_COLORS) {
        const req = noble.cost[color] || 0;
        const miss = Math.max(0, req - bonuses[color]);
        if (miss > 0) {
          missingByColor[color] = miss;
          totalMissing += miss;
        }
      }

      if (totalMissing > 0 && totalMissing <= 7) {
        const proximity = 12 / (totalMissing + 1);
        for (const [color, miss] of Object.entries(missingByColor) as [BaseGemColor, number][]) {
          weights[color] += proximity * (1 + miss * 0.25);
        }
      }
    }

    // 2. Card-chain synergy: favor colors heavily required by visible Tier 2/3 cards and own reserved cards
    const highTargets = [...state.board.level3, ...state.board.level2, ...player.reservedCards];
    for (const card of highTargets) {
      const valueFactor = (card.score + 1) / Math.max(3, this.totalCardCost(card));
      for (const color of BASE_COLORS) {
        const req = card.cost[color] || 0;
        const stillNeeded = Math.max(0, req - bonuses[color]);
        if (stillNeeded > 0) {
          weights[color] += stillNeeded * valueFactor * 1.4;
        }
      }
    }

    // 3. Diminishing returns once AI already owns 4+ discounts in a color
    for (const color of BASE_COLORS) {
      if (bonuses[color] >= 4) {
        weights[color] *= 0.55;
      }
    }

    return weights;
  }

  private static evaluateAllTargets(
    state: GameState,
    player: Player,
    colorWeights: Record<BaseGemColor, number>,
  ): TargetEval[] {
    const bonuses = GameValidator.getPlayerBonuses(player);
    const lateGame = player.score >= 8 || state.isLastRound;
    const all: { card: DevelopmentCard; isReserved: boolean }[] = [
      ...player.reservedCards.map((card) => ({ card, isReserved: true })),
      ...state.board.level3.map((card) => ({ card, isReserved: false })),
      ...state.board.level2.map((card) => ({ card, isReserved: false })),
      ...state.board.level1.map((card) => ({ card, isReserved: false })),
    ];

    const evals: TargetEval[] = all.map(({ card, isReserved }) => {
      let effectiveCost = 0;
      let rawShortfall = 0;

      for (const color of BASE_COLORS) {
        const needed = Math.max(0, (card.cost[color] || 0) - bonuses[color]);
        effectiveCost += needed;
        if (needed > player.chips[color]) {
          rawShortfall += needed - player.chips[color];
        }
      }

      const goldUsed = Math.min(player.chips.gold, rawShortfall);
      const deficit = Math.max(0, rawShortfall - player.chips.gold);

      const pointsWeight = lateGame ? 14 : 9.5;
      const synergyWeight = lateGame ? 1.5 : 3.2;
      const nobleBonus = this.wouldTriggerNoble(state, bonuses, card.gemType) ? 18 : 0;

      const score =
        card.score * pointsWeight +
        colorWeights[card.gemType] * synergyWeight +
        nobleBonus -
        effectiveCost * 1.5 -
        deficit * 3.4 +
        (isReserved ? 3 : 0);

      return { card, isReserved, deficit, effectiveCost, goldUsed, score };
    });

    return evals.sort((a, b) => b.score - a.score);
  }

  private static scoreChipTake(
    taking: Partial<Record<GemColor, number>>,
    takeCount: number,
    totalChips: number,
    player: Player,
    topTargets: TargetEval[],
    colorWeights: Record<BaseGemColor, number>,
    lateGame: boolean,
  ): number {
    const bonuses = GameValidator.getPlayerBonuses(player);
    let score = takeCount * 3.5;

    // Measure how much these chips shrink the deficit of our top target cards
    topTargets.forEach((target, idx) => {
      const priority = idx === 0 ? 1.0 : idx === 1 ? 0.5 : 0.25;
      let reduced = 0;

      for (const [c, amt] of Object.entries(taking) as [BaseGemColor, number][]) {
        if (!amt) continue;
        const needed = Math.max(0, (target.card.cost[c] || 0) - bonuses[c]);
        const currentMissing = Math.max(0, needed - player.chips[c]);
        reduced += Math.min(currentMissing, amt);
      }

      if (reduced > 0) {
        score += reduced * (11 + target.card.score * 2.5) * priority;
        // Big tempo bonus if taking these chips makes the target affordable NEXT turn
        if (reduced >= target.deficit) {
          score += (lateGame ? 18 : 12) * priority + target.card.score * 3 * priority;
        }
      }
    });

    // Tie-breaker: prefer colors with higher general synergy
    for (const [c, amt] of Object.entries(taking) as [BaseGemColor, number][]) {
      if (amt) score += colorWeights[c] * amt * 0.4;
    }

    // Penalize exceeding 10 chips; at 10 chips, taking chips without shrinking target deficit causes loops
    const overflow = Math.max(0, totalChips + takeCount - 10);
    if (overflow > 0) {
      score -= overflow * 18;
      if (totalChips >= 10) score -= 25;
    }

    return score;
  }

  private static generateChipCandidates(bank: Record<GemColor, number>): Partial<Record<GemColor, number>>[] {
    const available = BASE_COLORS.filter((c) => bank[c] > 0);
    const results: Partial<Record<GemColor, number>>[] = [];

    // 3 different colors
    if (available.length >= 3) {
      for (let i = 0; i < available.length; i++) {
        for (let j = i + 1; j < available.length; j++) {
          for (let k = j + 1; k < available.length; k++) {
            results.push({ [available[i]]: 1, [available[j]]: 1, [available[k]]: 1 });
          }
        }
      }
    } else if (available.length === 2) {
      results.push({ [available[0]]: 1, [available[1]]: 1 });
    } else if (available.length === 1) {
      results.push({ [available[0]]: 1 });
    }

    // 2 of the same color (requires >= 4 in bank)
    for (const c of available) {
      if (bank[c] >= 4) {
        results.push({ [c]: 2 });
      }
    }

    return results.filter((t) => GameValidator.canTakeChips(bank, t));
  }

  private static wouldTriggerNoble(
    state: GameState,
    bonuses: Record<BaseGemColor, number>,
    gainedColor: BaseGemColor,
  ): boolean {
    return state.nobles.some((noble) =>
      BASE_COLORS.every((color) => {
        const after = bonuses[color] + (color === gainedColor ? 1 : 0);
        return after >= (noble.cost[color] || 0);
      }),
    );
  }

  private static totalCardCost(card: DevelopmentCard): number {
    return BASE_COLORS.reduce((sum, c) => sum + (card.cost[c] || 0), 0);
  }

  /**
   * Discard chips least needed for AI's top 2 targets (keeping gold as last resort).
   */
  private static chooseChipsToDiscard(
    player: Player,
    amount: number,
    targets: TargetEval[],
  ): Partial<Record<GemColor, number>> {
    const bonuses = GameValidator.getPlayerBonuses(player);
    const keepNeed: Record<BaseGemColor, number> = {
      diamond: 0,
      sapphire: 0,
      emerald: 0,
      ruby: 0,
      onyx: 0,
    };

    for (const target of targets.slice(0, 2)) {
      for (const c of BASE_COLORS) {
        const needed = Math.max(0, (target.card.cost[c] || 0) - bonuses[c]);
        keepNeed[c] = Math.max(keepNeed[c], needed);
      }
    }

    // Sort colors by surplus above what top targets need (most expendable first)
    const orderedColors: GemColor[] = [
      ...BASE_COLORS.slice().sort((a, b) => player.chips[b] - keepNeed[b] - (player.chips[a] - keepNeed[a])),
      'gold',
    ];

    const discarding: Partial<Record<GemColor, number>> = {};
    let remaining = amount;
    for (const color of orderedColors) {
      if (remaining <= 0) break;
      const discardCount = Math.min(player.chips[color], remaining);
      if (discardCount > 0) {
        discarding[color] = discardCount;
        remaining -= discardCount;
      }
    }
    return discarding;
  }

  /**
   * Easy ("ipad kid (ez)") bot: simple greedy logic without synergy or blocking.
   */
  private static getEasyAction(state: GameState, playerId: string): GameState {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return state;

    if (state.pendingDiscard && state.pendingDiscard.playerId === playerId) {
      const ordered: GemColor[] = [
        ...BASE_COLORS.slice().sort((a, b) => player.chips[b] - player.chips[a]),
        'gold',
      ];
      const disc: Partial<Record<GemColor, number>> = {};
      let rem = state.pendingDiscard.amount;
      for (const c of ordered) {
        if (rem <= 0) break;
        const d = Math.min(player.chips[c], rem);
        if (d > 0) {
          disc[c] = d;
          rem -= d;
        }
      }
      const next = GameActions.discardChips(state, playerId, disc);
      return next === state ? GameActions.passTurn(state, playerId) : next;
    }

    const affordable: { card: DevelopmentCard; isReserved: boolean }[] = [];
    for (const lvl of ['level1', 'level2', 'level3'] as const) {
      for (const card of state.board[lvl]) {
        if (GameValidator.canPurchaseCard(player, card)) affordable.push({ card, isReserved: false });
      }
    }
    for (const card of player.reservedCards) {
      if (GameValidator.canPurchaseCard(player, card)) affordable.push({ card, isReserved: true });
    }
    if (affordable.length > 0) {
      affordable.sort((a, b) => b.card.score - a.card.score);
      return GameActions.purchaseCard(state, playerId, affordable[0].card, affordable[0].isReserved);
    }

    const totalChips = Object.values(player.chips).reduce((a, b) => a + b, 0);
    const available = BASE_COLORS.filter((c) => state.bank[c] > 0);
    if (totalChips <= 7 && available.length >= 3) {
      const taking = { [available[0]]: 1, [available[1]]: 1, [available[2]]: 1 };
      if (GameValidator.canTakeChips(state.bank, taking)) return GameActions.takeChips(state, playerId, taking);
    }
    if (totalChips <= 8) {
      for (const c of available) {
        if (state.bank[c] >= 4) {
          const taking = { [c]: 2 };
          if (GameValidator.canTakeChips(state.bank, taking)) return GameActions.takeChips(state, playerId, taking);
        }
      }
    }
    for (const lvl of ['level3', 'level2', 'level1'] as const) {
      if (state.board[lvl].length > 0 && GameValidator.canReserveCard(player)) {
        return GameActions.reserveCard(state, playerId, state.board[lvl][0]);
      }
    }
    return state;
  }
}
