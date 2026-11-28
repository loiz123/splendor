# 在线联机对战架构设计

_Exported on 2026/1/8 at GMT+8 14:33:34 from Cursor (2.2.43)_

---

**User**

我想实现在线联机对战功能，这是你之前生成的一些实现思路，但是和现在的架构有些区别@README.md:109-120 ，请你结合这些信息和整体项目进行新的在线联机设计，先不执行

---

**Cursor**

我来先了解一下项目的整体架构和你提到的实现思路。

让我继续了解更多相关文件，以便全面理解当前架构：

现在我来查看一下当前的 Board 组件和动画相关的实现：

现在我已经全面了解了项目的架构。让我来整理一份新的在线联机设计方案。

---

## 🎮 Splendor 在线联机对战设计方案

### 一、当前架构分析

#### 1.1 现有实现特点

| 模块     | 当前实现                                | 说明                                     |
| -------- | --------------------------------------- | ---------------------------------------- |
| 状态管理 | `useGameStore` (Zustand)                | 纯客户端状态管理                         |
| 游戏逻辑 | `GameActions` + `GameValidator`         | **纯函数设计**，无副作用，可复用于服务端 |
| AI 对战  | `SimpleAI`                              | 本地模拟，直接操作 state                 |
| 动画系统 | `useAnimationStore` + `AnimationPlayer` | 通过 diff 检测状态变化触发动画队列       |
| 初始化   | `createInitialGameState`                | 客户端生成初始状态                       |

#### 1.2 README 设计 vs 当前实现的差异

```diff
README 设计思路 (109-120行):
- 客户端 emit('player-action', action) → 后端校验 → Redis 更新 → 广播 GameState

当前实现:
+ GameActions 直接在客户端执行，更新 Zustand
+ 状态变化通过 useLayoutEffect 检测，触发 AnimationStore
+ AI 回合在客户端 setTimeout 模拟
```

**核心问题**：当前是 "客户端权威" 模式，无法防作弊，不适合多人在线对战。

---

### 二、新架构设计

#### 2.1 架构总览

```
┌─────────────────────────────────────────────────────────────────────┐
│                            Client A                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐   │
│  │ useGameStore │◄───│ Socket Hook  │◄───│ AnimationStore/Diff  │   │
│  └──────────────┘    └──────────────┘    └──────────────────────┘   │
│         ▲                   │                                        │
│         │            emit('action')                                  │
└─────────┼───────────────────┼───────────────────────────────────────┘
          │                   ▼
    ┌─────┴───────────────────────────────────────────────────────────┐
    │                       WebSocket Server                           │
    │  ┌──────────────┐   ┌────────────────┐   ┌──────────────────┐   │
    │  │ RoomManager  │──▶│ GameValidator  │──▶│ GameActions      │   │
    │  │ (in-memory)  │   │ (复用客户端)    │   │ (复用客户端)      │   │
    │  └──────────────┘   └────────────────┘   └──────────────────┘   │
    │         │                                         │              │
    │         │◄────────────────────────────────────────┘              │
    │         │           broadcast('state-update')                    │
    │         ▼                                                        │
    │  ┌──────────────────────────────────────────────────────────┐   │
    │  │              Room State (Map<roomId, GameState>)          │   │
    │  └──────────────────────────────────────────────────────────┘   │
    └──────────────────────────────────────────────────────────────────┘
          │                   │
          ▼                   ▼
┌─────────────────┐    ┌─────────────────┐
│   Client B      │    │   Client C      │
└─────────────────┘    └─────────────────┘
```

#### 2.2 核心设计原则

1. **服务端权威**：所有游戏状态变更必须经过服务端校验
2. **逻辑复用**：`GameActions` 和 `GameValidator` 作为纯函数，客户端/服务端共用
3. **乐观更新**：客户端可先显示动画，收到服务端确认后再同步（可选）
4. **动画兼容**：保持现有 `AnimationStore` 的 diff 检测机制

---

### 三、技术实现方案

#### 3.1 服务端选型

| 方案                                     | 优点               | 缺点                       | 推荐度   |
| ---------------------------------------- | ------------------ | -------------------------- | -------- |
| **Next.js Custom Server + Socket.io**    | 无需额外部署       | 与 Vercel 不兼容，需自托管 | ⭐⭐⭐   |
| **独立 Node.js 服务**                    | 架构清晰，易扩展   | 需要额外部署               | ⭐⭐⭐⭐ |
| **Cloudflare Workers + Durable Objects** | 边缘计算，低延迟   | 需要学习新平台             | ⭐⭐⭐⭐ |
| **Supabase Realtime**                    | 托管服务，开箱即用 | 复杂游戏逻辑控制较弱       | ⭐⭐     |

**推荐方案**：独立 Node.js 服务 + Socket.io（与现有依赖一致）

#### 3.2 目录结构扩展

```text
src/
├── server/                    # 新增：服务端代码
│   ├── index.ts               # 服务入口（Socket.io 初始化）
│   ├── RoomManager.ts         # 房间管理器
│   ├── GameServer.ts          # 游戏逻辑处理器（复用 engine/*）
│   └── types.ts               # 服务端类型定义
├── engine/                    # 现有：纯函数游戏逻辑（客户端/服务端共用）
│   ├── actions.ts             # ✅ 无需修改
│   ├── validator.ts           # ✅ 无需修改
│   └── ai.ts                  # 可选：服务端 AI 托管
├── hooks/                     # 新增
│   └── useSocket.ts           # Socket.io 连接管理 Hook
├── store/
│   ├── useGameStore.ts        # 需修改：接收服务端状态
│   └── useAnimationStore.ts   # ✅ 无需修改
└── types/
    ├── game.ts                # ✅ 无需修改
    └── socket.ts              # 新增：Socket 事件类型
```

#### 3.3 Socket 事件协议设计

```typescript
// src/types/socket.ts

// ========== 客户端 → 服务端 ==========
export interface ClientToServerEvents {
  // 房间操作
  'room:create': (payload: { playerName: string; playerCount: 2 | 3 | 4 }) => void;
  'room:join': (payload: { roomId: string; playerName: string }) => void;
  'room:leave': () => void;

  // 游戏操作（与现有 GameActions 方法对应）
  'game:action': (payload: GameAction) => void;
}

// 统一的 Action 类型
export type GameAction =
  | { type: 'purchase_card'; cardId: string; isFromReserved: boolean }
  | { type: 'reserve_card'; cardId: string }
  | { type: 'take_chips'; chips: Partial<Record<GemColor, number>> }
  | { type: 'discard_chips'; chips: Partial<Record<GemColor, number>> };

// ========== 服务端 → 客户端 ==========
export interface ServerToClientEvents {
  // 房间状态
  'room:created': (payload: { roomId: string }) => void;
  'room:joined': (payload: { playerId: string; roomState: RoomState }) => void;
  'room:player_joined': (payload: { player: PlayerInfo }) => void;
  'room:player_left': (payload: { playerId: string }) => void;
  'room:error': (payload: { message: string }) => void;

  // 游戏状态同步
  'game:start': (payload: { gameState: GameState }) => void;
  'game:state_update': (payload: { gameState: GameState; action?: GameAction }) => void;
  'game:end': (payload: { winnerId: string; finalState: GameState }) => void;
  'game:action_rejected': (payload: { reason: string }) => void;
}

// 房间状态
export interface RoomState {
  roomId: string;
  hostId: string;
  players: PlayerInfo[];
  maxPlayers: 2 | 3 | 4;
  status: 'waiting' | 'playing' | 'finished';
}

export interface PlayerInfo {
  id: string;
  name: string;
  isReady: boolean;
  isOnline: boolean;
}
```

#### 3.4 服务端核心模块

```typescript
// src/server/RoomManager.ts

export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private playerToRoom: Map<string, string> = new Map();

  createRoom(hostSocketId: string, playerName: string, maxPlayers: number): Room;
  joinRoom(roomId: string, socketId: string, playerName: string): Room | null;
  leaveRoom(socketId: string): void;
  getRoom(roomId: string): Room | undefined;
  getRoomByPlayer(socketId: string): Room | undefined;

  // 断线重连
  handleReconnect(socketId: string, playerId: string): Room | null;
}

// src/server/GameServer.ts

export class GameServer {
  constructor(private roomManager: RoomManager) {}

  // 处理游戏动作（复用 GameActions + GameValidator）
  handleAction(
    roomId: string,
    playerId: string,
    action: GameAction,
  ): {
    success: boolean;
    newState?: GameState;
    error?: string;
  } {
    const room = this.roomManager.getRoom(roomId);
    if (!room || room.status !== 'playing') {
      return { success: false, error: 'Game not in progress' };
    }

    const gameState = room.gameState!;

    // 验证是否轮到该玩家
    if (gameState.players[gameState.currentPlayerIndex].id !== playerId) {
      return { success: false, error: 'Not your turn' };
    }

    // 根据 action 类型调用对应的 GameActions 方法
    let newState: GameState;
    switch (action.type) {
      case 'purchase_card':
        const card = this.findCard(gameState, action.cardId, action.isFromReserved);
        if (!card) return { success: false, error: 'Card not found' };
        newState = GameActions.purchaseCard(gameState, playerId, card, action.isFromReserved);
        break;
      // ... 其他 action 类型
    }

    // 状态有变化说明动作成功
    if (newState !== gameState) {
      room.gameState = newState;
      return { success: true, newState };
    }

    return { success: false, error: 'Invalid action' };
  }
}
```

#### 3.5 客户端 Socket Hook

```typescript
// src/hooks/useSocket.ts

import { io, Socket } from 'socket.io-client';
import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { ClientToServerEvents, ServerToClientEvents, GameAction } from '@/types/socket';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function useSocket(serverUrl: string) {
  const socketRef = useRef<TypedSocket | null>(null);
  const { setGameState, setMe } = useGameStore();

  useEffect(() => {
    const socket: TypedSocket = io(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
    });

    socketRef.current = socket;

    // 监听游戏状态更新
    socket.on('game:state_update', ({ gameState }) => {
      // 直接更新 Zustand，AnimationStore 会通过 diff 检测触发动画
      setGameState(gameState);
    });

    socket.on('game:start', ({ gameState }) => {
      setGameState(gameState);
    });

    socket.on('game:action_rejected', ({ reason }) => {
      toast.error(reason);
    });

    return () => {
      socket.disconnect();
    };
  }, [serverUrl, setGameState, setMe]);

  // 发送游戏动作
  const sendAction = useCallback((action: GameAction) => {
    socketRef.current?.emit('game:action', action);
  }, []);

  // 房间操作
  const createRoom = useCallback((playerName: string, playerCount: 2 | 3 | 4) => {
    socketRef.current?.emit('room:create', { playerName, playerCount });
  }, []);

  const joinRoom = useCallback((roomId: string, playerName: string) => {
    socketRef.current?.emit('room:join', { roomId, playerName });
  }, []);

  return { sendAction, createRoom, joinRoom };
}
```

#### 3.6 修改现有组件适配

```typescript
// Board.tsx 的关键修改点

// Before: 直接调用 GameActions
const handlePurchase = (card: DevelopmentCard, isFromReserved = false) => {
  const newState = GameActions.purchaseCard(gameState, me.id, card, isFromReserved);
  setGameState(newState);
};

// After: 通过 Socket 发送动作
const handlePurchase = (card: DevelopmentCard, isFromReserved = false) => {
  sendAction({
    type: 'purchase_card',
    cardId: card.id,
    isFromReserved,
  });
  // 不再直接 setGameState，等待服务端广播
};
```

---

### 四、游戏流程设计

#### 4.1 创建/加入房间流程

```
用户A (创建房间)              服务端                    用户B (加入房间)
    │                           │                           │
    │── room:create ──────────▶│                           │
    │                           │                           │
    │◀── room:created ─────────│                           │
    │    { roomId: 'abc123' }  │                           │
    │                           │                           │
    │                           │◀── room:join ────────────│
    │                           │    { roomId: 'abc123' }  │
    │                           │                           │
    │◀── room:player_joined ───│── room:joined ──────────▶│
    │                           │                           │
    │                     [等待所有玩家就绪]                  │
    │                           │                           │
    │◀── game:start ───────────│── game:start ───────────▶│
    │    { gameState }         │    { gameState }          │
```

#### 4.2 游戏回合流程

```
当前玩家 (Client A)           服务端                   其他玩家 (Client B/C)
    │                           │                           │
    │── game:action ──────────▶│                           │
    │   { type: 'take_chips' } │                           │
    │                           │                           │
    │                    [GameValidator.canTakeChips()]     │
    │                    [GameActions.takeChips()]          │
    │                           │                           │
    │◀── game:state_update ────│── game:state_update ────▶│
    │    { gameState }         │    { gameState }          │
    │                           │                           │
    │      [AnimationStore diff 检测，触发筹码飞入动画]       │
```

---

### 五、关键技术点

#### 5.1 断线重连机制

```typescript
// 服务端维护 playerId → socketId 映射
// 玩家断线时保留其 playerId，设置 isOnline = false
// 重连时通过 localStorage 中的 playerId 恢复身份

// 客户端
const playerId = localStorage.getItem('splendor_player_id') || nanoid();
localStorage.setItem('splendor_player_id', playerId);

socket.emit('room:reconnect', { playerId, roomId });
```

#### 5.2 防作弊策略

1. **服务端权威**：所有状态变更只在服务端执行
2. **回合验证**：只有当前回合玩家的动作才被处理
3. **状态校验**：`GameValidator` 校验所有动作合法性
4. **时间限制**：可选实现回合计时器

#### 5.3 与现有动画系统的兼容

```typescript
// 现有的 animationDiff.ts 机制完全保留
// useLayoutEffect 检测 gameState 变化 → 生成 AnimationEvent → enqueue

// 唯一变化：gameState 来源从本地计算变为服务端推送
// 动画系统无需任何修改！
```

---

### 六、开发路线图

| 阶段                    | 任务                                     | 预估工时 |
| ----------------------- | ---------------------------------------- | -------- |
| **Phase 1: 基础设施**   |                                          |          |
| 1.1                     | 创建独立 Socket 服务器项目结构           | 2h       |
| 1.2                     | 实现 RoomManager 房间管理                | 4h       |
| 1.3                     | 实现 GameServer 游戏逻辑处理             | 4h       |
| **Phase 2: 客户端集成** |                                          |          |
| 2.1                     | 创建 useSocket Hook                      | 2h       |
| 2.2                     | 新增大厅页面（创建/加入房间）            | 4h       |
| 2.3                     | 修改 Board.tsx 使用 Socket 发送动作      | 3h       |
| **Phase 3: 完善功能**   |                                          |          |
| 3.1                     | 断线重连机制                             | 3h       |
| 3.2                     | 观战模式（可选）                         | 2h       |
| 3.3                     | AI 托管（玩家离线时 AI 代打）            | 2h       |
| **Phase 4: 部署**       |                                          |          |
| 4.1                     | Socket 服务部署（Railway/Render/自托管） | 2h       |
| 4.2                     | 客户端环境变量配置                       | 1h       |

---

### 七、技术选型建议

#### 服务端部署选项

| 平台           | 成本       | 适合场景           |
| -------------- | ---------- | ------------------ |
| **Railway**    | $5/月起    | 快速部署，自动扩容 |
| **Render**     | 免费层可用 | 小规模测试         |
| **Fly.io**     | 免费层可用 | 边缘部署，低延迟   |
| **自托管 VPS** | $5/月起    | 完全控制           |

#### 可选增强

1. **Redis 持久化**：当服务重启时恢复游戏状态
2. **数据库存储**：记录对局历史、玩家战绩
3. **匹配系统**：随机匹配陌生玩家

---

这个设计方案的核心优势是：

1. **最大化复用现有代码**：`GameActions`、`GameValidator`、`AnimationStore` 几乎无需修改
2. **渐进式迁移**：可以先保留单机模式，逐步增加在线功能
3. **架构清晰**：服务端权威 + 客户端乐观更新

需要我先从哪个部分开始实现？

```diff
README 设计思路 (109-120行):
- 客户端 emit('player-action', action) → 后端校验 → Redis 更新 → 广播 GameState

当前实现:
+ GameActions 直接在客户端执行，更新 Zustand
+ 状态变化通过 useLayoutEffect 检测，触发 AnimationStore
+ AI 回合在客户端 setTimeout 模拟
```

```plaintext
┌─────────────────────────────────────────────────────────────────────┐
│                            Client A                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐   │
│  │ useGameStore │◄───│ Socket Hook  │◄───│ AnimationStore/Diff  │   │
│  └──────────────┘    └──────────────┘    └──────────────────────┘   │
│         ▲                   │                                        │
│         │            emit('action')                                  │
└─────────┼───────────────────┼───────────────────────────────────────┘
          │                   ▼
    ┌─────┴───────────────────────────────────────────────────────────┐
    │                       WebSocket Server                           │
    │  ┌──────────────┐   ┌────────────────┐   ┌──────────────────┐   │
    │  │ RoomManager  │──▶│ GameValidator  │──▶│ GameActions      │   │
    │  │ (in-memory)  │   │ (复用客户端)    │   │ (复用客户端)      │   │
    │  └──────────────┘   └────────────────┘   └──────────────────┘   │
    │         │                                         │              │
    │         │◄────────────────────────────────────────┘              │
    │         │           broadcast('state-update')                    │
    │         ▼                                                        │
    │  ┌──────────────────────────────────────────────────────────┐   │
    │  │              Room State (Map<roomId, GameState>)          │   │
    │  └──────────────────────────────────────────────────────────┘   │
    └──────────────────────────────────────────────────────────────────┘
          │                   │
          ▼                   ▼
┌─────────────────┐    ┌─────────────────┐
│   Client B      │    │   Client C      │
└─────────────────┘    └─────────────────┘
```

```plaintext
src/
├── server/                    # 新增：服务端代码
│   ├── index.ts               # 服务入口（Socket.io 初始化）
│   ├── RoomManager.ts         # 房间管理器
│   ├── GameServer.ts          # 游戏逻辑处理器（复用 engine/*）
│   └── types.ts               # 服务端类型定义
├── engine/                    # 现有：纯函数游戏逻辑（客户端/服务端共用）
│   ├── actions.ts             # ✅ 无需修改
│   ├── validator.ts           # ✅ 无需修改
│   └── ai.ts                  # 可选：服务端 AI 托管
├── hooks/                     # 新增
│   └── useSocket.ts           # Socket.io 连接管理 Hook
├── store/
│   ├── useGameStore.ts        # 需修改：接收服务端状态
│   └── useAnimationStore.ts   # ✅ 无需修改
└── types/
    ├── game.ts                # ✅ 无需修改
    └── socket.ts              # 新增：Socket 事件类型
```

```typescript
// src/types/socket.ts

// ========== 客户端 → 服务端 ==========
export interface ClientToServerEvents {
  // 房间操作
  'room:create': (payload: { playerName: string; playerCount: 2 | 3 | 4 }) => void;
  'room:join': (payload: { roomId: string; playerName: string }) => void;
  'room:leave': () => void;

  // 游戏操作（与现有 GameActions 方法对应）
  'game:action': (payload: GameAction) => void;
}

// 统一的 Action 类型
export type GameAction =
  | { type: 'purchase_card'; cardId: string; isFromReserved: boolean }
  | { type: 'reserve_card'; cardId: string }
  | { type: 'take_chips'; chips: Partial<Record<GemColor, number>> }
  | { type: 'discard_chips'; chips: Partial<Record<GemColor, number>> };

// ========== 服务端 → 客户端 ==========
export interface ServerToClientEvents {
  // 房间状态
  'room:created': (payload: { roomId: string }) => void;
  'room:joined': (payload: { playerId: string; roomState: RoomState }) => void;
  'room:player_joined': (payload: { player: PlayerInfo }) => void;
  'room:player_left': (payload: { playerId: string }) => void;
  'room:error': (payload: { message: string }) => void;

  // 游戏状态同步
  'game:start': (payload: { gameState: GameState }) => void;
  'game:state_update': (payload: { gameState: GameState; action?: GameAction }) => void;
  'game:end': (payload: { winnerId: string; finalState: GameState }) => void;
  'game:action_rejected': (payload: { reason: string }) => void;
}

// 房间状态
export interface RoomState {
  roomId: string;
  hostId: string;
  players: PlayerInfo[];
  maxPlayers: 2 | 3 | 4;
  status: 'waiting' | 'playing' | 'finished';
}

export interface PlayerInfo {
  id: string;
  name: string;
  isReady: boolean;
  isOnline: boolean;
}
```

```typescript
// src/server/RoomManager.ts

export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private playerToRoom: Map<string, string> = new Map();

  createRoom(hostSocketId: string, playerName: string, maxPlayers: number): Room;
  joinRoom(roomId: string, socketId: string, playerName: string): Room | null;
  leaveRoom(socketId: string): void;
  getRoom(roomId: string): Room | undefined;
  getRoomByPlayer(socketId: string): Room | undefined;

  // 断线重连
  handleReconnect(socketId: string, playerId: string): Room | null;
}

// src/server/GameServer.ts

export class GameServer {
  constructor(private roomManager: RoomManager) {}

  // 处理游戏动作（复用 GameActions + GameValidator）
  handleAction(
    roomId: string,
    playerId: string,
    action: GameAction,
  ): {
    success: boolean;
    newState?: GameState;
    error?: string;
  } {
    const room = this.roomManager.getRoom(roomId);
    if (!room || room.status !== 'playing') {
      return { success: false, error: 'Game not in progress' };
    }

    const gameState = room.gameState!;

    // 验证是否轮到该玩家
    if (gameState.players[gameState.currentPlayerIndex].id !== playerId) {
      return { success: false, error: 'Not your turn' };
    }

    // 根据 action 类型调用对应的 GameActions 方法
    let newState: GameState;
    switch (action.type) {
      case 'purchase_card':
        const card = this.findCard(gameState, action.cardId, action.isFromReserved);
        if (!card) return { success: false, error: 'Card not found' };
        newState = GameActions.purchaseCard(gameState, playerId, card, action.isFromReserved);
        break;
      // ... 其他 action 类型
    }

    // 状态有变化说明动作成功
    if (newState !== gameState) {
      room.gameState = newState;
      return { success: true, newState };
    }

    return { success: false, error: 'Invalid action' };
  }
}
```

```typescript
// src/hooks/useSocket.ts

import { io, Socket } from 'socket.io-client';
import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { ClientToServerEvents, ServerToClientEvents, GameAction } from '@/types/socket';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function useSocket(serverUrl: string) {
  const socketRef = useRef<TypedSocket | null>(null);
  const { setGameState, setMe } = useGameStore();

  useEffect(() => {
    const socket: TypedSocket = io(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
    });

    socketRef.current = socket;

    // 监听游戏状态更新
    socket.on('game:state_update', ({ gameState }) => {
      // 直接更新 Zustand，AnimationStore 会通过 diff 检测触发动画
      setGameState(gameState);
    });

    socket.on('game:start', ({ gameState }) => {
      setGameState(gameState);
    });

    socket.on('game:action_rejected', ({ reason }) => {
      toast.error(reason);
    });

    return () => {
      socket.disconnect();
    };
  }, [serverUrl, setGameState, setMe]);

  // 发送游戏动作
  const sendAction = useCallback((action: GameAction) => {
    socketRef.current?.emit('game:action', action);
  }, []);

  // 房间操作
  const createRoom = useCallback((playerName: string, playerCount: 2 | 3 | 4) => {
    socketRef.current?.emit('room:create', { playerName, playerCount });
  }, []);

  const joinRoom = useCallback((roomId: string, playerName: string) => {
    socketRef.current?.emit('room:join', { roomId, playerName });
  }, []);

  return { sendAction, createRoom, joinRoom };
}
```

```typescript
// Board.tsx 的关键修改点

// Before: 直接调用 GameActions
const handlePurchase = (card: DevelopmentCard, isFromReserved = false) => {
  const newState = GameActions.purchaseCard(gameState, me.id, card, isFromReserved);
  setGameState(newState);
};

// After: 通过 Socket 发送动作
const handlePurchase = (card: DevelopmentCard, isFromReserved = false) => {
  sendAction({
    type: 'purchase_card',
    cardId: card.id,
    isFromReserved,
  });
  // 不再直接 setGameState，等待服务端广播
};
```

```plaintext
用户A (创建房间)              服务端                    用户B (加入房间)
    │                           │                           │
    │── room:create ──────────▶│                           │
    │                           │                           │
    │◀── room:created ─────────│                           │
    │    { roomId: 'abc123' }  │                           │
    │                           │                           │
    │                           │◀── room:join ────────────│
    │                           │    { roomId: 'abc123' }  │
    │                           │                           │
    │◀── room:player_joined ───│── room:joined ──────────▶│
    │                           │                           │
    │                     [等待所有玩家就绪]                  │
    │                           │                           │
    │◀── game:start ───────────│── game:start ───────────▶│
    │    { gameState }         │    { gameState }          │
```

```plaintext
当前玩家 (Client A)           服务端                   其他玩家 (Client B/C)
    │                           │                           │
    │── game:action ──────────▶│                           │
    │   { type: 'take_chips' } │                           │
    │                           │                           │
    │                    [GameValidator.canTakeChips()]     │
    │                    [GameActions.takeChips()]          │
    │                           │                           │
    │◀── game:state_update ────│── game:state_update ────▶│
    │    { gameState }         │    { gameState }          │
    │                           │                           │
    │      [AnimationStore diff 检测，触发筹码飞入动画]       │
```

```typescript
// 服务端维护 playerId → socketId 映射
// 玩家断线时保留其 playerId，设置 isOnline = false
// 重连时通过 localStorage 中的 playerId 恢复身份

// 客户端
const playerId = localStorage.getItem('splendor_player_id') || nanoid();
localStorage.setItem('splendor_player_id', playerId);

socket.emit('room:reconnect', { playerId, roomId });
```

```typescript
// 现有的 animationDiff.ts 机制完全保留
// useLayoutEffect 检测 gameState 变化 → 生成 AnimationEvent → enqueue

// 唯一变化：gameState 来源从本地计算变为服务端推送
// 动画系统无需任何修改！
```
