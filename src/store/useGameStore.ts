import { create } from 'zustand';
import { GameState, Player, GemColor } from '../types/game';

interface GameStore {
  gameState: GameState | null;
  me: Player | null;
  setGameState: (state: GameState) => void;
  setPendingChips: (chips: Partial<Record<GemColor, number>> | null) => void;
  setMe: (player: Player) => void;
  resetGame: (resetMe?: boolean) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  gameState: null,
  me: null,
  setGameState: (state) => {
    console.log('[GameStore] setGameState called, status:', state?.gameStatus);
    set({ gameState: state });
  },
  // 同步预选筹码（回合结束超时自动获取用）
  // 仅当状态实际变化时才更新，避免引用变化触发重复渲染/动画检测
  setPendingChips: (chips) => {
    const state = get().gameState;
    if (!state) return;
    if (JSON.stringify(state.pendingChips ?? null) === JSON.stringify(chips ?? null)) return;
    set({ gameState: { ...state, pendingChips: chips } });
  },
  setMe: (player) => set({ me: player }),
  resetGame: (resetMe: boolean = false) => {
    console.log('[GameStore] resetGame called, resetMe:', resetMe);
    set({ gameState: null, me: resetMe ? null : get().me });
  },
}));
