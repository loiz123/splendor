# 动画系统设计方案

## 方案一：动画队列系统(✅)

**工作流程：**

1. `gameState` 变化时，对比差异生成 `AnimationEvent` 并入队
2. 动画播放器组件监听队列，依次消费
3. 每个动画完成后调用 `complete()`，播放器自动开始下一个
4. 可设置动画速度、跳过等选项

**优点：**

- 动画有序播放，不会叠加
- 可以快进/跳过队列
- 状态与动画完全解耦

### 文件结构

```
src/
├── store/
│   ├── useGameStore.ts          # 游戏状态（保持不变）
│   └── useAnimationStore.ts     # 动画队列状态
├── hooks/
│   └── useAnimationQueue.ts     # 动画队列逻辑
├── components/game/
│   ├── Board.tsx                # 主面板（简化，移除动画逻辑）
│   ├── AnimationLayer.tsx       # 动画渲染层（新增）
│   └── AnimationPlayer.tsx      # 动画消费者（新增）
└── utils/
    └── animationDiff.ts         # 状态差异检测
```

1. 动画存储

```tsx
// store/useAnimationStore.ts
import { create } from 'zustand';

interface AnimationStore {
  queue: AnimationEvent[];
  isPlaying: boolean;
  animationSpeed: 'normal' | 'fast' | 'instant';

  enqueue: (events: AnimationEvent[]) => void;
  consumeOne: () => AnimationEvent | undefined;
  setPlaying: (playing: boolean) => void;
  clearQueue: () => void;
}

export const useAnimationStore = create<AnimationStore>((set, get) => ({
  queue: [],
  isPlaying: false,
  animationSpeed: 'normal',

  enqueue: (events) =>
    set((state) => ({
      queue: [...state.queue, ...events],
    })),

  consumeOne: () => {
    const { queue } = get();
    if (queue.length === 0) return undefined;
    const [first, ...rest] = queue;
    set({ queue: rest });
    return first;
  },

  setPlaying: (playing) => set({ isPlaying: playing }),
  clearQueue: () => set({ queue: [] }),
}));
```

2. 状态差异检测

```tsx
// utils/animationDiff.ts
export function detectAnimationEvents(
  prevState: GameState | null,
  nextState: GameState,
  myId: string,
): AnimationEvent[] {
  if (!prevState) return [];
  if (prevState.turnCount === nextState.turnCount) return [];

  const events: AnimationEvent[] = [];
  const actingPlayer = prevState.players[prevState.currentPlayerIndex];
  const isMe = actingPlayer.id === myId;

  // 检测宝石拿取
  const chipsTaken = detectChipsTaken(prevState.bank, nextState.bank);
  if (chipsTaken.length > 0) {
    events.push({
      type: 'chip_take',
      playerId: actingPlayer.id,
      chips: chipsTaken,
      skipIfMe: isMe, // 自己操作时动画已经本地播放过了
    });
  }

  // 检测卡牌购买
  const cardBought = detectCardPurchase(prevState, nextState, actingPlayer.id);
  if (cardBought) {
    events.push({
      type: 'card_purchase',
      playerId: actingPlayer.id,
      card: cardBought.card,
      fromSlot: cardBought.slot,
      skipIfMe: isMe,
    });
  }

  // 检测贵族获取
  const nobleAcquired = detectNobleAcquire(prevState, nextState);
  if (nobleAcquired) {
    events.push({
      type: 'noble_acquire',
      playerId: nobleAcquired.playerId,
      noble: nobleAcquired.noble,
    });
  }

  return events;
}
```

3. 动画播放器

```tsx
// components/game/AnimationPlayer.tsx
export function AnimationPlayer() {
  const { queue, consumeOne, isPlaying, setPlaying } = useAnimationStore();
  const [currentAnimation, setCurrentAnimation] = useState<AnimationEvent | null>(null);

  // 队列消费循环
  useEffect(() => {
    if (isPlaying || queue.length === 0) return;

    const next = consumeOne();
    if (next) {
      // 如果是自己的操作且标记了跳过，直接消费下一个
      if (next.skipIfMe) {
        return; // 会触发下一次 effect
      }
      setPlaying(true);
      setCurrentAnimation(next);
    }
  }, [queue, isPlaying]);

  const handleAnimationComplete = useCallback(() => {
    setCurrentAnimation(null);
    setPlaying(false);
  }, []);

  if (!currentAnimation) return null;

  // 根据动画类型渲染不同的动画组件
  switch (currentAnimation.type) {
    case 'chip_take':
      return <ChipTakeAnimation {...currentAnimation} onComplete={handleAnimationComplete} />;
    case 'card_purchase':
      return <CardPurchaseAnimation {...currentAnimation} onComplete={handleAnimationComplete} />;
    case 'noble_acquire':
      return <NobleAcquireAnimation {...currentAnimation} onComplete={handleAnimationComplete} />;
    default:
      return null;
  }
}
```

4. Board.tsx 简化后

```tsx
// Board.tsx
export default function Board() {
  const { gameState, me } = useGameStore();
  const { enqueue } = useAnimationStore();
  const prevStateRef = useRef<GameState | null>(null);

  // 只负责检测变化并入队，不直接触发动画
  useEffect(() => {
    if (!gameState || !me) return;

    const events = detectAnimationEvents(prevStateRef.current, gameState, me.id);

    if (events.length > 0) {
      enqueue(events);
    }

    prevStateRef.current = gameState;
  }, [gameState, me, enqueue]);

  // ... 渲染逻辑，不包含动画状态管理
}
```

额外建议

1. 可配置的动画速度
   让用户可以选择动画速度，或者在队列过长时自动加速：

```tsx
const getAnimationDuration = (baseMs: number) => {
  const { animationSpeed, queue } = useAnimationStore.getState();
  if (animationSpeed === 'instant' || queue.length > 5) return 0;
  if (animationSpeed === 'fast') return baseMs * 0.5;
  return baseMs;
};
```

2. 取消机制
   在组件卸载或游戏结束时清理队列：

```tsx
useEffect(() => {
  return () => {
    clearQueue();
  };
}, []);
```

3. 动画与状态同步点
   考虑在某些关键动画完成后才更新 UI 状态（如冻结槽位），而不是依赖时间延迟：

```tsx
// 动画完成回调中更新状态
onComplete={() => {
  setFrozenSlots(prev => { /* ... */ });
  handleAnimationComplete();
}}
```

## 方案二：动画状态机

使用类似 XState 的状态机来管理动画生命周期：

```typescript
type AnimationState =
  | { status: 'idle' }
  | { status: 'paying'; chips: FlyingChip[]; onComplete: () => void }
  | { status: 'flying_card'; card: DevelopmentCard; target: Position }
  | { status: 'noble_acquiring'; noble: Noble; playerId: string };

// 状态转换是原子的，不会被中断
```

## 方案三：事件驱动 + 防抖缓冲

```typescript
// 使用 useRef 存储待处理的状态变化
const pendingChangesRef = useRef<GameStateChange[]>([]);
const processingRef = useRef(false);

useEffect(() => {
  // 检测变化并入队
  const changes = detectChanges(prevStateRef.current, gameState);
  pendingChangesRef.current.push(...changes);

  // 如果没有正在处理的动画，开始处理
  if (!processingRef.current) {
    processNextChange();
  }
}, [gameState]);

const processNextChange = async () => {
  if (pendingChangesRef.current.length === 0) {
    processingRef.current = false;
    return;
  }

  processingRef.current = true;
  const change = pendingChangesRef.current.shift()!;

  // 执行动画
  await playAnimation(change);

  // 处理下一个
  processNextChange();
};
```
