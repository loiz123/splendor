import { DevelopmentCard, Noble, GemColor, BaseGemColor, GameState, Player } from '@/types/game';
import { nanoid } from 'nanoid';
import { getAllDevelopmentCards, getAllNobles } from './gameData';
import { TURN_TIME_LIMIT } from '../constants/config';

const COLORS: BaseGemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];

const shuffle = <T>(array: T[]): T[] => {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const createInitialGameState = (players: Player[], turnTimeLimit?: number | null): GameState => {
  const allCards = getAllDevelopmentCards();
  const allNobles = getAllNobles();

  const level1Deck = shuffle(allCards.filter((c) => c.level === 1));
  const level2Deck = shuffle(allCards.filter((c) => c.level === 2));
  const level3Deck = shuffle(allCards.filter((c) => c.level === 3));

  const board = {
    level1: level1Deck.splice(0, 4),
    level2: level2Deck.splice(0, 4),
    level3: level3Deck.splice(0, 4),
  };

  const selectedNobles = shuffle(allNobles).slice(0, players.length + 1);

  return {
    roomId: 'mock-room',
    players,
    currentPlayerIndex: 0,
    bank: {
      diamond: 7,
      sapphire: 7,
      emerald: 7,
      ruby: 7,
      onyx: 7,
      gold: 5,
    },
    decks: {
      level1: level1Deck,
      level2: level2Deck,
      level3: level3Deck,
    },
    board,
    nobles: selectedNobles,
    turnCount: 0,
    turnStartTime: Date.now(),
    turnTimeLimit: turnTimeLimit === undefined ? TURN_TIME_LIMIT : turnTimeLimit,
    isLastRound: false,
    gameStatus: 'playing',
    winnerId: null,
    logs: ['Ván chơi bắt đầu'],
    pendingDiscard: null,
    pendingChips: null,
  };
};
