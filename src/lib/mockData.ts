import { DevelopmentCard, Noble, GemColor, BaseGemColor, GameState, Player } from '@/types/game';
import { nanoid } from 'nanoid';
import { getAllDevelopmentCards, getAllNobles } from './gameData';

const COLORS: BaseGemColor[] = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];

const shuffle = <T>(array: T[]): T[] => {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const createInitialGameState = (players: Player[]): GameState => {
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

  const selectedNobles = shuffle(allNobles).slice(0, Math.min(allNobles.length, players.length + 1));

  // Scale gem bank by player count (official 2-4p + extended 5-6p house rules)
  const gemCountByPlayers: Record<number, number> = { 2: 4, 3: 5, 4: 7, 5: 9, 6: 11 };
  const goldCountByPlayers: Record<number, number> = { 2: 5, 3: 5, 4: 5, 5: 7, 6: 8 };
  const gemCount = gemCountByPlayers[players.length] ?? 7;
  const goldCount = goldCountByPlayers[players.length] ?? 5;

  return {
    roomId: 'mock-room',
    players,
    currentPlayerIndex: 0,
    bank: {
      diamond: gemCount,
      sapphire: gemCount,
      emerald: gemCount,
      ruby: gemCount,
      onyx: gemCount,
      gold: goldCount,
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
    isLastRound: false,
    gameStatus: 'playing',
    winnerId: null,
    logs: ['Ván chơi bắt đầu'],
    pendingDiscard: null,
    pendingChips: null,
  };
};
