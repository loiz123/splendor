import { Server } from 'socket.io';
import { RoomManager } from './RoomManager';
import { GameAction, ClientToServerEvents, ServerToClientEvents } from '../types/socket';
import { GameState, Player, DevelopmentCard, GemColor } from '../types/game';
import { GameActions } from '../engine/actions';
import { SimpleAI } from '../engine/ai';
import { createInitialGameState } from '../lib/mockData';
import { TURN_TIME_LIMIT, TIME_AI_THINKING, DISCONNECT_AI_DELAY } from '../constants/config';
import { broadcastLobbyList } from './lobbyUtils';

export class GameServer {
  private turnTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private disconnectTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private aiMoveTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

  constructor(
    private roomManager: RoomManager,
    private io: Server<ClientToServerEvents, ServerToClientEvents>,
  ) {}

  /**
   * 开始游戏
   */
  startGame(roomId: string): void {
    const room = this.roomManager.getRoom(roomId);
    if (!room) {
      throw new Error('Phòng không tồn tại');
    }

    // 允许在 waiting 或 finished 状态下开始游戏
    if (room.status === 'playing') {
      throw new Error('Ván chơi đang diễn ra');
    }

    if (room.players.size < 2) {
      throw new Error('Cần ít nhất 2 người chơi để bắt đầu');
    }

    // 将房间中的玩家信息转换为游戏玩家格式
    const players: Player[] = Array.from(room.players.values()).map((playerInfo) => ({
      id: playerInfo.id,
      name: playerInfo.name,
      chips: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
      cards: [],
      reservedCards: [],
      nobles: [],
      score: 0,
    }));

    // 创建初始游戏状态
    const turnTimeLimitMs = room.turnTimeLimit === null ? null : room.turnTimeLimit * 1000;
    const gameState = createInitialGameState(players, turnTimeLimitMs);
    gameState.roomId = roomId;

    // 更新房间状态
    room.gameState = gameState;
    room.status = 'playing';

    // 重置所有玩家的准备状态
    this.roomManager.resetReadyStates(roomId);
    for (const p of room.players.values()) {
      p.isAIControlled = !!p.isBot;
    }

    // 广播游戏开始
    this.io.to(roomId).emit('game:start', { gameState });

    // 通知大厅列表更新（房间从等待中变为进行中）
    broadcastLobbyList(this.io, this.roomManager);

    // 启动回合计时器
    this.startTurnTimer(roomId);
    this.maybeScheduleAIMove(roomId);

    console.log(`[GameServer] Game started in room ${roomId} with ${players.length} players`);
  }

  /**
   * 处理游戏动作
   */
  handleAction(roomId: string, playerId: string, action: GameAction): void {
    const room = this.roomManager.getRoom(roomId);
    if (!room) {
      throw new Error('Phòng không tồn tại');
    }

    if (room.status !== 'playing') {
      throw new Error('Ván chơi chưa bắt đầu');
    }

    if (!room.gameState) {
      throw new Error('Không tìm thấy trạng thái ván chơi');
    }

    const gameState = room.gameState;

    // 验证是否轮到该玩家
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (currentPlayer.id !== playerId) {
      throw new Error('Chưa đến lượt của bạn');
    }

    // 根据动作类型处理
    let newState: GameState;

    try {
      switch (action.type) {
        case 'purchase_card':
          newState = this.handlePurchaseCard(gameState, playerId, action.cardId, action.isFromReserved);
          break;

        case 'reserve_card':
          newState = this.handleReserveCard(gameState, playerId, action.cardId);
          break;

        case 'take_chips':
          newState = this.handleTakeChips(gameState, playerId, action.chips);
          break;

        case 'discard_chips':
          newState = this.handleDiscardChips(gameState, playerId, action.chips);
          break;

        case 'update_pending_chips': {
          // 预选筹码只允许当前回合玩家同步
          const current = gameState.players[gameState.currentPlayerIndex];
          if (current.id !== playerId) {
            throw new Error('Chưa đến lượt của bạn');
          }
          newState = GameActions.setPendingChips(gameState, action.chips);
          break;
        }

        case 'pass_turn':
          newState = GameActions.passTurn(gameState, playerId);
          if (newState === gameState) {
            throw new Error('Không thể bỏ qua lượt');
          }
          break;

        default:
          throw new Error('Thao tác không hợp lệ');
      }

      // 更新房间中的游戏状态
      room.gameState = newState;

      // 检查游戏是否结束
      if (newState.gameStatus === 'finished') {
        this.finishGame(roomId, newState);
      } else if (action.type === 'update_pending_chips') {
        // Store pendingChips server-side for timeout auto-pick without broadcasting full gameState on every chip click
      } else {
        // 广播状态更新
        this.io.to(roomId).emit('game:state_update', { gameState: newState });
        // 重启回合计时器
        this.startTurnTimer(roomId);
        this.maybeScheduleAIMove(roomId);
      }

      console.log(`[GameServer] Action ${action.type} by ${playerId} in room ${roomId}`);
    } catch (error) {
      console.error(`[GameServer] Action error:`, error);
      throw error;
    }
  }

  /**
   * 处理购买卡牌
   */
  private handlePurchaseCard(
    gameState: GameState,
    playerId: string,
    cardId: string,
    isFromReserved: boolean,
  ): GameState {
    const card = this.findCard(gameState, playerId, cardId, isFromReserved);
    if (!card) {
      throw new Error('Thẻ không tồn tại');
    }

    const newState = GameActions.purchaseCard(gameState, playerId, card, isFromReserved);

    // 检查状态是否真的变化了（动作是否成功）
    if (newState === gameState) {
      throw new Error('Không thể mua thẻ này');
    }

    return newState;
  }

  /**
   * 处理保留卡牌
   */
  private handleReserveCard(gameState: GameState, playerId: string, cardId: string): GameState {
    const card = this.findCardOnBoard(gameState, cardId);
    if (!card) {
      throw new Error('Thẻ không tồn tại');
    }

    const newState = GameActions.reserveCard(gameState, playerId, card);

    if (newState === gameState) {
      throw new Error('Không thể giữ thẻ này');
    }

    return newState;
  }

  /**
   * 处理拿取筹码
   */
  private handleTakeChips(gameState: GameState, playerId: string, chips: Partial<Record<GemColor, number>>): GameState {
    const newState = GameActions.takeChips(gameState, playerId, chips);

    if (newState === gameState) {
      throw new Error('Không thể lấy số đá quý này');
    }

    return newState;
  }

  /**
   * 处理弃置筹码
   */
  private handleDiscardChips(
    gameState: GameState,
    playerId: string,
    chips: Partial<Record<GemColor, number>>,
  ): GameState {
    const newState = GameActions.discardChips(gameState, playerId, chips);

    if (newState === gameState) {
      throw new Error('Không thể trả lại số đá quý này');
    }

    return newState;
  }

  /**
   * 查找卡牌
   */
  private findCard(
    gameState: GameState,
    playerId: string,
    cardId: string,
    isFromReserved: boolean,
  ): DevelopmentCard | null {
    if (isFromReserved) {
      // 从玩家保留卡中查找
      const player = gameState.players.find((p) => p.id === playerId);
      return player?.reservedCards.find((c) => c.id === cardId) || null;
    } else {
      // 从面板上查找
      return this.findCardOnBoard(gameState, cardId);
    }
  }

  /**
   * 从面板上查找卡牌
   */
  private findCardOnBoard(gameState: GameState, cardId: string): DevelopmentCard | null {
    for (const level of ['level1', 'level2', 'level3'] as const) {
      const card = gameState.board[level].find((c) => c.id === cardId);
      if (card) return card;
    }
    return null;
  }

  /**
   * 启动回合计时器（每次切换回合时调用）
   */
  private startTurnTimer(roomId: string): void {
    this.clearTurnTimer(roomId);

    const room = this.roomManager.getRoom(roomId);
    const limitMs = room?.gameState?.turnTimeLimit;
    if (limitMs === null) return; // Unlimited turn time

    const timer = setTimeout(() => {
      const currentRoom = this.roomManager.getRoom(roomId);
      if (!currentRoom?.gameState || currentRoom.gameState.gameStatus !== 'playing') return;

      const currentPlayer = currentRoom.gameState.players[currentRoom.gameState.currentPlayerIndex];
      console.log(`[GameServer] Turn timer expired for ${currentPlayer.name} in room ${roomId}`);

      try {
        this.handleAction(roomId, currentPlayer.id, { type: 'pass_turn' });
      } catch (error) {
        console.error('[GameServer] Auto pass turn failed:', error);
      }
    }, limitMs ?? TURN_TIME_LIMIT);

    this.turnTimers.set(roomId, timer);
  }

  /**
   * 清除回合计时器
   */
  private clearTurnTimer(roomId: string): void {
    const existingTimer = this.turnTimers.get(roomId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.turnTimers.delete(roomId);
    }
  }

  private clearAIMoveTimer(roomId: string): void {
    const existing = this.aiMoveTimers.get(roomId);
    if (existing) {
      clearTimeout(existing);
      this.aiMoveTimers.delete(roomId);
    }
  }

  private clearDisconnectTimersForRoom(roomId: string): void {
    const prefix = `${roomId}:`;
    for (const [key, timer] of this.disconnectTimers.entries()) {
      if (key.startsWith(prefix)) {
        clearTimeout(timer);
        this.disconnectTimers.delete(key);
      }
    }
  }

  private finishGame(roomId: string, finalState: GameState): void {
    const room = this.roomManager.getRoom(roomId);
    if (!room) return;
    room.status = 'finished';
    this.clearTurnTimer(roomId);
    this.clearAIMoveTimer(roomId);
    this.clearDisconnectTimersForRoom(roomId);
    for (const p of room.players.values()) {
      p.isAIControlled = !!p.isBot;
    }
    this.roomManager.resetReadyStates(roomId);
    this.io.to(roomId).emit('game:end', {
      winnerId: finalState.winnerId!,
      finalState,
    });
    const roomState = this.roomManager.getRoomState(roomId);
    if (roomState) {
      this.io.to(roomId).emit('room:updated', { roomState });
    }
    broadcastLobbyList(this.io, this.roomManager);
    console.log(`[GameServer] Game ended in room ${roomId}, winner: ${finalState.winnerId}`);
  }

  /**
   * Start 30s grace timer when a player disconnects mid-game; AI takes over until they reconnect.
   */
  onPlayerDisconnected(roomId: string, playerId: string, delayMs: number = DISCONNECT_AI_DELAY): void {
    const room = this.roomManager.getRoom(roomId);
    if (!room || room.status !== 'playing') return;

    const key = `${roomId}:${playerId}`;
    const existing = this.disconnectTimers.get(key);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      this.disconnectTimers.delete(key);
      const currentRoom = this.roomManager.getRoom(roomId);
      if (!currentRoom || currentRoom.status !== 'playing') return;

      const player = currentRoom.players.get(playerId);
      if (!player || player.isOnline) return;

      player.isAIControlled = true;
      const roomState = this.roomManager.getRoomState(roomId);
      if (roomState) {
        this.io.to(roomId).emit('room:updated', { roomState });
      }
      console.log(`[GameServer] AI took over for offline player ${player.name} in room ${roomId}`);
      this.maybeScheduleAIMove(roomId);
    }, delayMs);

    this.disconnectTimers.set(key, timer);
  }

  /**
   * Cancel disconnect grace timer and return control from AI back to the reconnected player.
   */
  onPlayerReconnected(roomId: string, playerId: string): void {
    const key = `${roomId}:${playerId}`;
    const existing = this.disconnectTimers.get(key);
    if (existing) {
      clearTimeout(existing);
      this.disconnectTimers.delete(key);
    }

    const room = this.roomManager.getRoom(roomId);
    if (!room) return;

    const player = room.players.get(playerId);
    if (player) {
      player.isAIControlled = false;
    }

    // If this player is currently up, cancel any pending AI move so they play their own turn
    const currentTurnPlayer = room.gameState?.players[room.gameState.currentPlayerIndex];
    if (currentTurnPlayer?.id === playerId) {
      this.clearAIMoveTimer(roomId);
    } else if (room.status === 'playing') {
      // If room had paused because everyone was offline, resume AI for whoever is currently up
      this.maybeScheduleAIMove(roomId);
    }
  }

  private maybeScheduleAIMove(roomId: string, delayMs: number = TIME_AI_THINKING): void {
    this.clearAIMoveTimer(roomId);

    const room = this.roomManager.getRoom(roomId);
    if (!room || room.status !== 'playing' || !room.gameState) return;

    // Pause AI if no human player is currently online to avoid wasting server CPU
    if (!Array.from(room.players.values()).some((p) => !p.isBot && p.isOnline)) return;

    const activePlayerId =
      room.gameState.pendingDiscard?.playerId ?? room.gameState.players[room.gameState.currentPlayerIndex]?.id;
    if (!activePlayerId) return;

    const playerInfo = room.players.get(activePlayerId);
    if (!playerInfo?.isAIControlled) return;

    const timer = setTimeout(() => {
      this.aiMoveTimers.delete(roomId);
      const currentRoom = this.roomManager.getRoom(roomId);
      if (!currentRoom || currentRoom.status !== 'playing' || !currentRoom.gameState) return;

      const currentPlayerId =
        currentRoom.gameState.pendingDiscard?.playerId ??
        currentRoom.gameState.players[currentRoom.gameState.currentPlayerIndex]?.id;
      const currentInfo = currentPlayerId ? currentRoom.players.get(currentPlayerId) : undefined;
      if (!currentPlayerId || !currentInfo?.isAIControlled) return;

      let nextState = SimpleAI.getBestAction(
        currentRoom.gameState,
        currentPlayerId,
        currentInfo.aiDifficulty ?? 'hard',
      );
      if (nextState === currentRoom.gameState) {
        nextState = GameActions.passTurn(currentRoom.gameState, currentPlayerId);
      }

      currentRoom.gameState = nextState;
      if (nextState.gameStatus === 'finished') {
        this.finishGame(roomId, nextState);
      } else {
        this.io.to(roomId).emit('game:state_update', { gameState: nextState });
        this.startTurnTimer(roomId);
        this.maybeScheduleAIMove(roomId);
      }
    }, delayMs);

    this.aiMoveTimers.set(roomId, timer);
  }
}
