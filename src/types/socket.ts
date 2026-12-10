import { GameState, GemColor } from './game';

export type TurnTimeLimitOption = 60 | 90 | null;

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  type: 'text' | 'gif';
  content: string;
  timestamp: number;
}

// ========== 客户端 → 服务端事件 ==========
export interface ClientToServerEvents {
  // 房间操作
  'room:create': (
    payload: { playerName: string; playerCount: 2 | 3 | 4; password?: string; turnTimeLimit?: TurnTimeLimitOption },
    callback: (response: { success: boolean; roomId?: string; error?: string }) => void,
  ) => void;
  'room:join': (
    payload: { roomId: string; playerName: string; password?: string },
    callback: (response: { success: boolean; playerId?: string; error?: string }) => void,
  ) => void;
  'room:leave': () => void;
  'room:reconnect': (
    payload: { playerId: string; roomId: string },
    callback: (response: { success: boolean; error?: string }) => void,
  ) => void;
  'room:change_name': (
    payload: { newName: string },
    callback: (response: { success: boolean; error?: string }) => void,
  ) => void;
  'room:toggle_ready': (callback: (response: { success: boolean; error?: string }) => void) => void;
  'room:add_bot': (
    payload: { difficulty: 'easy' | 'hard' },
    callback: (response: { success: boolean; error?: string }) => void,
  ) => void;
  'room:remove_bot': (
    payload: { botId: string },
    callback: (response: { success: boolean; error?: string }) => void,
  ) => void;

  // 大厅操作
  'lobby:subscribe': () => void; // 进入大厅页面，订阅房间列表推送
  'lobby:unsubscribe': () => void; // 离开大厅页面，取消订阅

  // 游戏操作
  'game:action': (payload: GameAction, callback: (response: { success: boolean; error?: string }) => void) => void;
  'game:start_request': () => void; // 房主请求开始游戏

  // 聊天操作
  'chat:send': (
    payload: { type: 'text' | 'gif'; content: string },
    callback: (response: { success: boolean; error?: string }) => void,
  ) => void;
}

// 统一的游戏动作类型
export type GameAction =
  | { type: 'purchase_card'; cardId: string; isFromReserved: boolean }
  | { type: 'reserve_card'; cardId: string }
  | { type: 'take_chips'; chips: Partial<Record<GemColor, number>> }
  | { type: 'discard_chips'; chips: Partial<Record<GemColor, number>> }
  | { type: 'pass_turn' }
  | { type: 'update_pending_chips'; chips: Partial<Record<GemColor, number>> | null };

// ========== 服务端 → 客户端事件 ==========
export interface ServerToClientEvents {
  // 房间状态
  'room:created': (payload: { roomId: string }) => void;
  'room:joined': (payload: { playerId: string; roomState: RoomState }) => void;
  'room:updated': (payload: { roomState: RoomState }) => void;
  'room:player_joined': (payload: { player: PlayerInfo }) => void;
  'room:player_left': (payload: { playerId: string; playerName: string }) => void;
  'room:player_name_changed': (payload: { playerId: string; newName: string }) => void;
  'room:error': (payload: { message: string }) => void;

  // 大厅房间列表
  'lobby:list_updated': (payload: { rooms: LobbyRoomInfo[] }) => void;

  // 游戏状态同步
  'game:start': (payload: { gameState: GameState }) => void;
  'game:state_update': (payload: { gameState: GameState }) => void;
  'game:end': (payload: { winnerId: string; finalState: GameState }) => void;
  'game:action_rejected': (payload: { reason: string }) => void;

  // 聊天同步
  'chat:message': (payload: { message: ChatMessage }) => void;
  'chat:history': (payload: { messages: ChatMessage[] }) => void;
}

// ========== 数据模型 ==========

// 房间状态
export interface RoomState {
  roomId: string;
  hostId: string;
  players: PlayerInfo[];
  maxPlayers: 2 | 3 | 4;
  turnTimeLimit: TurnTimeLimitOption;
  status: 'waiting' | 'playing' | 'finished';
  gameState?: GameState;
  hasPassword: boolean; // 是否设置了密码（不携带密码原文）
}

// 玩家信息
export interface PlayerInfo {
  id: string;
  name: string;
  isOnline: boolean;
  isReady: boolean;
  isAIControlled?: boolean;
  isBot?: boolean;
  aiDifficulty?: 'easy' | 'hard';
  socketId: string;
}

// 房间存储结构（服务端内部使用）
export interface Room {
  roomId: string;
  hostId: string;
  players: Map<string, PlayerInfo>; // playerId -> PlayerInfo
  maxPlayers: 2 | 3 | 4;
  turnTimeLimit: TurnTimeLimitOption;
  status: 'waiting' | 'playing' | 'finished';
  gameState: GameState | null;
  createdAt: Date;
  password?: string; // 可选密码，仅服务端内部持有，不会发送给客户端
  chatMessages: ChatMessage[];
}

// 大厅房间列表条目（用于房间列表展示，不包含密码原文/完整玩家信息）
export interface LobbyRoomInfo {
  roomId: string;
  hostName: string;
  playerCount: number;
  maxPlayers: 2 | 3 | 4;
  status: 'waiting' | 'playing';
  hasPassword: boolean;
  createdAt: number;
}
