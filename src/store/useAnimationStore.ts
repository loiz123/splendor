import { create } from 'zustand';
import { AnimationEvent } from '@/types/animation';
import { DevelopmentCard, Noble } from '@/types/game';

interface AnimationStore {
  queue: AnimationEvent[];
  isPlaying: boolean;
  currentAnimation: AnimationEvent | null;

  // 视觉覆盖（例如冻结卡槽显示旧卡牌）
  frozenSlots: Record<string, DevelopmentCard | null>;
  // 冻结预留卡（key 为 card.id）
  frozenReserved: Record<string, { card: DevelopmentCard | null; playerId: string }>;
  // 冻结贵族（key 为 noble.id）
  frozenNobles: Record<string, Noble>;

  // 动作
  enqueue: (events: AnimationEvent[]) => void;
  startQueue: () => void;
  consumeOne: () => void;
  setPlaying: (playing: boolean) => void;
  clearQueue: () => void;

  setFrozenSlot: (key: string, card: DevelopmentCard | null) => void;
  removeFrozenSlot: (key: string) => void;
  setFrozenReserved: (cardId: string, card: DevelopmentCard | null, playerId: string) => void;
  removeFrozenReserved: (cardId: string) => void;
  setFrozenNoble: (nobleId: string, noble: Noble) => void;
  removeFrozenNoble: (nobleId: string) => void;
}

export const useAnimationStore = create<AnimationStore>((set, get) => ({
  queue: [],
  isPlaying: false,
  currentAnimation: null,
  frozenSlots: {},
  frozenReserved: {},
  frozenNobles: {},

  enqueue: (events) => {
    const { isPlaying, currentAnimation, queue } = get();

    // Drop stale backlog if rapid turns pile up so the board stays responsive
    if (queue.length >= 2) {
      set({ queue: events, frozenSlots: {}, frozenReserved: {}, frozenNobles: {} });
    } else {
      set((state) => ({
        queue: [...state.queue, ...events],
      }));
    }

    if (!isPlaying && !currentAnimation) {
      setTimeout(() => get().startQueue(), 0);
    }
  },

  startQueue: () => {
    const { queue, isPlaying, currentAnimation } = get();

    // 如果已经在播放或者队列为空，不做任何事
    if (isPlaying || currentAnimation) return;
    if (queue.length === 0) return;

    const [first, ...rest] = queue;
    set({
      queue: rest,
      currentAnimation: first,
      isPlaying: true,
    });
  },

  consumeOne: () => {
    const { queue } = get();

    if (queue.length === 0) {
      set({ currentAnimation: null, isPlaying: false });
      return;
    }

    const [first, ...rest] = queue;
    console.log('consumeOne', first);
    set({
      queue: rest,
      currentAnimation: first,
      isPlaying: true,
    });
  },

  setPlaying: (playing) => set({ isPlaying: playing }),

  clearQueue: () => {
    console.trace('clearQueue');
    set({
      queue: [],
      currentAnimation: null,
      isPlaying: false,
      frozenSlots: {},
      frozenReserved: {},
      frozenNobles: {},
    });
  },

  setFrozenSlot: (key, card) =>
    set((state) => ({
      frozenSlots: { ...state.frozenSlots, [key]: card },
    })),

  removeFrozenSlot: (key) =>
    set((state) => {
      const newSlots = { ...state.frozenSlots };
      delete newSlots[key];
      return { frozenSlots: newSlots };
    }),

  setFrozenReserved: (cardId, card, playerId) =>
    set((state) => ({
      frozenReserved: { ...state.frozenReserved, [cardId]: { card, playerId } },
    })),

  removeFrozenReserved: (cardId) =>
    set((state) => {
      const newReserved = { ...state.frozenReserved };
      delete newReserved[cardId];
      return { frozenReserved: newReserved };
    }),

  setFrozenNoble: (nobleId, noble) =>
    set((state) => ({
      frozenNobles: { ...state.frozenNobles, [nobleId]: noble },
    })),

  removeFrozenNoble: (nobleId) =>
    set((state) => {
      const newNobles = { ...state.frozenNobles };
      delete newNobles[nobleId];
      return { frozenNobles: newNobles };
    }),
}));
