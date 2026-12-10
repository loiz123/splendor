import { nanoid, customAlphabet } from 'nanoid';
import { Room, PlayerInfo, RoomState, LobbyRoomInfo, TurnTimeLimitOption, ChatMessage } from '../types/socket';
import { AIDifficulty, getBotDisplayName } from '../engine/ai';

// 自定义房间号字符集: a-z (除了l) + 0-9，全部小写
const generateRoomId = customAlphabet('abcdefghijkmnopqrstuvwxyz0123456789', 8);

export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private socketToPlayer: Map<string, string> = new Map(); // socketId -> playerId
  private socketToRoom: Map<string, string> = new Map(); // socketId -> roomId

  /**
   * 创建新房间
   */
  createRoom(
    socketId: string,
    playerName: string,
    maxPlayers: 2 | 3 | 4,
    password?: string,
    turnTimeLimit: TurnTimeLimitOption = 60,
  ): { room: Room; playerId: string } {
    const validTurnTimeLimit: TurnTimeLimitOption =
      turnTimeLimit === 60 || turnTimeLimit === 90 || turnTimeLimit === null ? turnTimeLimit : 60;
    const roomId = generateRoomId();
    const playerId = nanoid();
    const trimmedPassword = password?.trim();

    const player: PlayerInfo = {
      id: playerId,
      name: playerName,
      isOnline: true,
      isReady: false,
      socketId,
    };

    const room: Room = {
      roomId,
      hostId: playerId,
      players: new Map([[playerId, player]]),
      maxPlayers,
      turnTimeLimit: validTurnTimeLimit,
      status: 'waiting',
      gameState: null,
      createdAt: new Date(),
      password: trimmedPassword || undefined,
      chatMessages: [],
    };

    this.rooms.set(roomId, room);
    this.socketToPlayer.set(socketId, playerId);
    this.socketToRoom.set(socketId, roomId);

    return { room, playerId };
  }

  /**
   * 加入房间
   */
  joinRoom(
    roomId: string,
    socketId: string,
    playerName: string,
    password?: string,
  ): { room: Room; playerId: string } {
    const room = this.rooms.get(roomId);

    if (!room) {
      throw new Error('Phòng không tồn tại');
    }

    if (room.status !== 'waiting') {
      throw new Error('Ván chơi đã bắt đầu, không thể tham gia');
    }

    if (room.players.size >= room.maxPlayers) {
      throw new Error('Phòng đã đầy');
    }

    if (room.password && room.password !== password?.trim()) {
      throw new Error('Mật khẩu phòng không đúng');
    }

    const playerId = nanoid();

    const player: PlayerInfo = {
      id: playerId,
      name: playerName,
      isOnline: true,
      isReady: false,
      socketId,
    };

    room.players.set(playerId, player);
    this.socketToPlayer.set(socketId, playerId);
    this.socketToRoom.set(socketId, roomId);

    return { room, playerId };
  }

  /**
   * 离开房间
   */
  leaveRoom(socketId: string): void {
    const roomId = this.socketToRoom.get(socketId);
    const playerId = this.socketToPlayer.get(socketId);

    if (!roomId || !playerId) return;

    const room = this.rooms.get(roomId);
    if (!room) return;

    // 移除玩家
    room.players.delete(playerId);

    const remainingHumans = Array.from(room.players.values()).filter((p) => !p.isBot);
    if (remainingHumans.length === 0) {
      // No human players left — delete room so bot-only rooms don't leak
      this.rooms.delete(roomId);
    } else if (room.hostId === playerId) {
      const newHost = remainingHumans.find((p) => p.isOnline) || remainingHumans[0];
      room.hostId = newHost.id;
    }

    // 清理映射
    this.socketToPlayer.delete(socketId);
    this.socketToRoom.delete(socketId);
  }

  /**
   * 标记玩家离线（断线但不移除）
   */
  markPlayerOffline(socketId: string): void {
    const roomId = this.socketToRoom.get(socketId);
    const playerId = this.socketToPlayer.get(socketId);

    if (!roomId || !playerId) return;

    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.get(playerId);
    if (player) {
      player.isOnline = false;
    }
  }

  /**
   * 断线重连
   */
  handleReconnect(socketId: string, playerId: string, roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const player = room.players.get(playerId);
    if (!player) return false;

    // 更新玩家状态
    player.isOnline = true;
    player.socketId = socketId;

    // 更新映射
    this.socketToPlayer.set(socketId, playerId);
    this.socketToRoom.set(socketId, roomId);

    return true;
  }

  /**
   * 更改玩家名称
   */
  changePlayerName(socketId: string, newName: string): { playerId: string; roomId: string } {
    const roomId = this.socketToRoom.get(socketId);
    const playerId = this.socketToPlayer.get(socketId);

    if (!roomId || !playerId) {
      throw new Error('Người chơi không ở trong phòng nào');
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error('Phòng không tồn tại');
    }

    const player = room.players.get(playerId);
    if (!player) {
      throw new Error('Không tìm thấy người chơi');
    }

    // 验证名称
    if (!newName || newName.trim().length === 0) {
      throw new Error('Tên không được để trống');
    }

    if (newName.trim().length > 20) {
      throw new Error('Tên quá dài (tối đa 20 ký tự)');
    }

    // 更新玩家名称
    player.name = newName.trim();

    return { playerId, roomId };
  }

  /**
   * 切换玩家准备状态
   */
  toggleReady(socketId: string): { playerId: string; roomId: string; isReady: boolean } {
    const roomId = this.socketToRoom.get(socketId);
    const playerId = this.socketToPlayer.get(socketId);

    if (!roomId || !playerId) {
      throw new Error('Người chơi không ở trong phòng nào');
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error('Phòng không tồn tại');
    }

    if (room.status !== 'waiting' && room.status !== 'finished') {
      throw new Error('Không thể đổi trạng thái sẵn sàng lúc này');
    }

    const player = room.players.get(playerId);
    if (!player) {
      throw new Error('Không tìm thấy người chơi');
    }

    player.isReady = !player.isReady;

    return { playerId, roomId, isReady: player.isReady };
  }

  /**
   * 重置房间内所有玩家的准备状态
   */
  resetReadyStates(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    for (const player of room.players.values()) {
      player.isReady = !!player.isBot;
    }
  }

  addBot(socketId: string, difficulty: AIDifficulty): { roomId: string; bot: PlayerInfo } {
    const roomId = this.socketToRoom.get(socketId);
    const playerId = this.socketToPlayer.get(socketId);
    if (!roomId || !playerId) throw new Error('Người chơi không ở trong phòng nào');

    const room = this.rooms.get(roomId);
    if (!room) throw new Error('Phòng không tồn tại');
    if (room.hostId !== playerId) throw new Error('Chỉ chủ phòng mới có thể thêm AI');
    if (room.status !== 'waiting' && room.status !== 'finished') throw new Error('Không thể thêm AI khi đang chơi');
    if (room.players.size >= room.maxPlayers) throw new Error('Phòng đã đầy');

    const validDifficulty: AIDifficulty = difficulty === 'easy' ? 'easy' : 'hard';
    const existingNames = Array.from(room.players.values()).map((p) => p.name);
    const bot: PlayerInfo = {
      id: `bot-${nanoid(6)}`,
      name: getBotDisplayName(validDifficulty, existingNames),
      isOnline: true,
      isReady: true,
      isAIControlled: true,
      isBot: true,
      aiDifficulty: validDifficulty,
      socketId: '',
    };

    room.players.set(bot.id, bot);
    return { roomId, bot };
  }

  removeBot(socketId: string, botId: string): { roomId: string } {
    const roomId = this.socketToRoom.get(socketId);
    const playerId = this.socketToPlayer.get(socketId);
    if (!roomId || !playerId) throw new Error('Người chơi không ở trong phòng nào');

    const room = this.rooms.get(roomId);
    if (!room) throw new Error('Phòng không tồn tại');
    if (room.hostId !== playerId) throw new Error('Chỉ chủ phòng mới có thể xóa AI');
    if (room.status !== 'waiting' && room.status !== 'finished') throw new Error('Không thể xóa AI khi đang chơi');

    const target = room.players.get(botId);
    if (!target || !target.isBot) throw new Error('Không tìm thấy AI');

    room.players.delete(botId);
    return { roomId };
  }

  /**
   * 检查除房主外的所有玩家是否已准备
   */
  areAllPlayersReady(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    for (const player of room.players.values()) {
      if (player.id !== room.hostId && !player.isReady) {
        return false;
      }
    }
    return true;
  }

  /**
   * 获取房间
   */
  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Validate and append a chat message to the room (keeps last 50 messages)
   */
  addChatMessage(socketId: string, type: 'text' | 'gif', rawContent: string): { roomId: string; message: ChatMessage } {
    const roomId = this.socketToRoom.get(socketId);
    const playerId = this.socketToPlayer.get(socketId);
    if (!roomId || !playerId) throw new Error('Người chơi không ở trong phòng nào');

    const room = this.rooms.get(roomId);
    if (!room) throw new Error('Phòng không tồn tại');

    const player = room.players.get(playerId);
    if (!player) throw new Error('Không tìm thấy người chơi');

    const content = typeof rawContent === 'string' ? rawContent.trim() : '';
    if (!content) throw new Error('Tin nhắn không được để trống');

    if (type === 'text') {
      if (content.length > 300) throw new Error('Tin nhắn quá dài (tối đa 300 ký tự)');
    } else if (type === 'gif') {
      if (content.length > 500) throw new Error('Đường dẫn GIF quá dài');
      let parsed: URL;
      try {
        parsed = new URL(content);
      } catch {
        throw new Error('Đường dẫn GIF không hợp lệ');
      }
      if (parsed.protocol !== 'https:') {
        throw new Error('Chỉ hỗ trợ đường dẫn GIF https://');
      }
    } else {
      throw new Error('Loại tin nhắn không hợp lệ');
    }

    const message: ChatMessage = {
      id: nanoid(),
      playerId,
      playerName: player.name,
      type,
      content,
      timestamp: Date.now(),
    };

    room.chatMessages.push(message);
    if (room.chatMessages.length > 50) {
      room.chatMessages.splice(0, room.chatMessages.length - 50);
    }

    return { roomId, message };
  }

  /**
   * 通过 socketId 获取房间
   */
  getRoomBySocket(socketId: string): Room | undefined {
    const roomId = this.socketToRoom.get(socketId);
    return roomId ? this.rooms.get(roomId) : undefined;
  }

  /**
   * 通过 socketId 获取 playerId
   */
  getPlayerIdBySocket(socketId: string): string | undefined {
    return this.socketToPlayer.get(socketId);
  }

  /**
   * 删除房间
   */
  deleteRoom(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    // 清理所有相关映射
    for (const player of room.players.values()) {
      this.socketToPlayer.delete(player.socketId);
      this.socketToRoom.delete(player.socketId);
    }

    this.rooms.delete(roomId);
  }

  /**
   * 获取房间状态（用于客户端展示）
   */
  getRoomState(roomId: string): RoomState | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    return {
      roomId: room.roomId,
      hostId: room.hostId,
      players: Array.from(room.players.values()),
      maxPlayers: room.maxPlayers,
      turnTimeLimit: room.turnTimeLimit,
      status: room.status,
      gameState: room.gameState || undefined,
      hasPassword: !!room.password,
    };
  }

  /**
   * 获取所有房间（用于大厅列表）
   * 包含等待中与进行中的房间（进行中的房间供未来观战功能使用），已结束/清理的房间不返回
   */
  getAllRooms(): LobbyRoomInfo[] {
    return Array.from(this.rooms.values())
      .filter((room) => room.status === 'waiting' || room.status === 'playing')
      .map((room) => ({
        roomId: room.roomId,
        hostName: room.players.get(room.hostId)?.name || '',
        playerCount: room.players.size,
        maxPlayers: room.maxPlayers,
        status: room.status as 'waiting' | 'playing',
        hasPassword: !!room.password,
        createdAt: room.createdAt.getTime(),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  /**
   * 清理超时的房间（可选功能）
   */
  cleanupStaleRooms(timeoutMs: number = 3600000): void {
    const now = Date.now();

    for (const [roomId, room] of this.rooms.entries()) {
      // 清理超过1小时的等待中房间
      if (room.status === 'waiting' && now - room.createdAt.getTime() > timeoutMs) {
        this.deleteRoom(roomId);
        console.log(`[RoomManager] Cleaned up stale room: ${roomId}`);
      }

      // 清理所有玩家都离线的房间
      const allOffline = Array.from(room.players.values()).every((p) => !p.isOnline);
      if (allOffline && now - room.createdAt.getTime() > 600000) {
        // 10分钟
        this.deleteRoom(roomId);
        console.log(`[RoomManager] Cleaned up offline room: ${roomId}`);
      }
    }
  }
}
