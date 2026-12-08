import { Server } from 'socket.io';
import { RoomManager } from './RoomManager';
import { GameAction, ClientToServerEvents, ServerToClientEvents } from '../types/socket';
import { GameState, Player, DevelopmentCard, GemColor } from '../types/game';
import { GameActions } from '../engine/actions';
import { createInitialGameState } from '../lib/mockData';
import { TURN_TIME_LIMIT } from '../constants/config';
import { broadcastLobbyList } from './lobbyUtils';

export class GameServer {
  private turnTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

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

    // 广播游戏开始
    this.io.to(roomId).emit('game:start', { gameState });

    // 通知大厅列表更新（房间从等待中变为进行中）
    broadcastLobbyList(this.io, this.roomManager);

    // 启动回合计时器
    this.startTurnTimer(roomId);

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
        room.status = 'finished';
        this.clearTurnTimer(roomId);
        this.roomManager.resetReadyStates(roomId);
        this.io.to(roomId).emit('game:end', {
          winnerId: newState.winnerId!,
          finalState: newState,
        });

        // 广播房间状态更新（重要！让客户端知道房间状态变为 finished）
        const roomState = this.roomManager.getRoomState(roomId);
        if (roomState) {
          this.io.to(roomId).emit('room:updated', { roomState });
        }

        // 通知大厅列表更新（游戏结束的房间不再展示在大厅列表中）
        broadcastLobbyList(this.io, this.roomManager);

        console.log(`[GameServer] Game ended in room ${roomId}, winner: ${newState.winnerId}`);
      } else if (action.type === 'update_pending_chips') {
        // 预选筹码同步：不重启回合计时器，也不推进回合（防抖期间可能连续同步）
        this.io.to(roomId).emit('game:state_update', { gameState: newState });
      } else {
        // 广播状态更新
        this.io.to(roomId).emit('game:state_update', { gameState: newState });
        // 重启回合计时器
        this.startTurnTimer(roomId);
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
}
