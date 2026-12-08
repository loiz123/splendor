export type GemColor = 'diamond' | 'sapphire' | 'emerald' | 'ruby' | 'onyx' | 'gold';

export type BaseGemColor = Exclude<GemColor, 'gold'>;

export interface DevelopmentCard {
  id: string;
  level: 1 | 2 | 3;
  score: number;
  gemType: BaseGemColor;
  cost: Partial<Record<BaseGemColor, number>>;
  image?: string;
}

export interface Noble {
  id: string;
  score: number;
  cost: Partial<Record<BaseGemColor, number>>;
  image?: string;
}

export interface Player {
  id: string;
  name: string;
  chips: Record<GemColor, number>;
  cards: DevelopmentCard[];
  reservedCards: DevelopmentCard[];
  nobles: Noble[];
  score: number;
}

export interface GameState {
  roomId: string;
  players: Player[];
  currentPlayerIndex: number;
  bank: Record<GemColor, number>;
  decks: {
    level1: DevelopmentCard[];
    level2: DevelopmentCard[];
    level3: DevelopmentCard[];
  };
  board: {
    level1: DevelopmentCard[];
    level2: DevelopmentCard[];
    level3: DevelopmentCard[];
  };
  nobles: Noble[];
  turnCount: number;
  turnStartTime: number;
  turnTimeLimit?: number | null;
  isLastRound: boolean;
  gameStatus: 'waiting' | 'playing' | 'finished';
  winnerId: string | null;
  logs: string[];
  pendingDiscard: {
    playerId: string;
    amount: number;
  } | null;
  // 当前回合玩家预选的筹码（未点确认），回合结束超时自动获取
  pendingChips: Partial<Record<GemColor, number>> | null;
}
