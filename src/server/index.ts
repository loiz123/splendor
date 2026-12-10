import { createServer } from 'http';
import { Server } from 'socket.io';
import { networkInterfaces } from 'os';
import { ClientToServerEvents, ServerToClientEvents } from '../types/socket';
import { RoomManager } from './RoomManager';
import { GameServer } from './GameServer';
import { broadcastLobbyList, LOBBY_CHANNEL } from './lobbyUtils';

const PORT = process.env.PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || '';

function getAllowedOrigins(): string[] | true {
  if (!CLIENT_URL) return true;
  return CLIENT_URL.split(',').map((u) => u.trim());
}

function getLocalIPAddress(): string[] {
  const interfaces = networkInterfaces();
  const addresses: string[] = [];

  for (const name of Object.keys(interfaces)) {
    const nets = interfaces[name];
    if (!nets) continue;

    for (const net of nets) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }

  return addresses;
}

// 简单请求处理（用于健康检查）
const httpServer = createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', timestamp: Date.now() }));
  } else {
    res.writeHead(404);
    res.end();
  }
});

const allowedOrigins = getAllowedOrigins();

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: allowedOrigins === true ? (_origin, callback) => callback(null, true) : allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

// 初始化管理器
const roomManager = new RoomManager();
const gameServer = new GameServer(roomManager, io);
const lastChatAt = new Map<string, number>();

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // ========== 房间操作 ==========

  // 创建房间
  socket.on('room:create', ({ playerName, playerCount, password, turnTimeLimit }, callback) => {
    try {
      const { room, playerId } = roomManager.createRoom(socket.id, playerName, playerCount, password, turnTimeLimit);

      // 加入 Socket.io 房间
      socket.join(room.roomId);

      callback({ success: true, roomId: room.roomId });

      // 通知自己房间已进入
      socket.emit('room:joined', {
        playerId,
        roomState: roomManager.getRoomState(room.roomId)!,
      });

      // 通知房间状态更新
      io.to(room.roomId).emit('room:updated', {
        roomState: roomManager.getRoomState(room.roomId)!,
      });

      // 通知大厅列表更新
      broadcastLobbyList(io, roomManager);

      console.log(`[Room] Created: ${room.roomId} by ${playerName} (${playerId})`);
    } catch (error) {
      console.error('[Room] Create error:', error);
      callback({ success: false, error: (error as Error).message });
    }
  });

  // 加入房间
  socket.on('room:join', ({ roomId, playerName, password }, callback) => {
    try {
      const { room, playerId } = roomManager.joinRoom(roomId, socket.id, playerName, password);

      // 加入 Socket.io 房间
      socket.join(roomId);

      callback({ success: true, playerId });

      // 通知其他玩家
      socket.to(roomId).emit('room:player_joined', {
        player: room.players.get(playerId)!,
      });

      // 通知自己房间状态
      socket.emit('room:joined', {
        playerId,
        roomState: roomManager.getRoomState(roomId)!,
      });

      if (room.chatMessages.length > 0) {
        socket.emit('chat:history', { messages: room.chatMessages });
      }

      // 通知所有人房间更新
      io.to(roomId).emit('room:updated', {
        roomState: roomManager.getRoomState(roomId)!,
      });

      // 通知大厅列表更新
      broadcastLobbyList(io, roomManager);

      console.log(`[Room] ${playerName} (${playerId}) joined room ${roomId}`);
    } catch (error) {
      console.error('[Room] Join error:', error);
      callback({ success: false, error: (error as Error).message });
    }
  });

  // 离开房间
  socket.on('room:leave', () => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (!room) return;

    const playerId = roomManager.getPlayerIdBySocket(socket.id);
    const playerName = playerId ? room.players.get(playerId)?.name : 'Unknown';

    roomManager.leaveRoom(socket.id);
    socket.leave(room.roomId);

    // 通知其他玩家
    io.to(room.roomId).emit('room:player_left', {
      playerId: playerId || '',
      playerName: playerName || 'Unknown',
    });

    // 如果房间还存在，更新状态
    const updatedRoom = roomManager.getRoom(room.roomId);
    if (updatedRoom) {
      io.to(room.roomId).emit('room:updated', {
        roomState: roomManager.getRoomState(room.roomId)!,
      });
    }

    // 通知大厅列表更新（房间可能已满员变为可加入，或已被删除）
    broadcastLobbyList(io, roomManager);

    console.log(`[Room] ${playerName} left room ${room.roomId}`);
  });

  // ========== 大厅操作 ==========

  // 订阅大厅房间列表推送
  socket.on('lobby:subscribe', () => {
    socket.join(LOBBY_CHANNEL);
    // 立即推送一次当前列表
    socket.emit('lobby:list_updated', { rooms: roomManager.getAllRooms() });
  });

  // 取消订阅大厅房间列表推送
  socket.on('lobby:unsubscribe', () => {
    socket.leave(LOBBY_CHANNEL);
  });

  // 断线重连
  socket.on('room:reconnect', ({ playerId, roomId }, callback) => {
    try {
      const success = roomManager.handleReconnect(socket.id, playerId, roomId);

      if (success) {
        const room = roomManager.getRoom(roomId);
        if (!room) throw new Error('Room not found after reconnect');

        gameServer.onPlayerReconnected(roomId, playerId);
        socket.join(roomId);

        // 发送当前房间状态
        socket.emit('room:joined', {
          playerId,
          roomState: roomManager.getRoomState(roomId)!,
        });

        if (room.chatMessages.length > 0) {
          socket.emit('chat:history', { messages: room.chatMessages });
        }

        // 如果游戏正在进行，发送游戏状态
        if (room.gameState) {
          socket.emit('game:state_update', {
            gameState: room.gameState,
          });
        }

        // 广播房间状态更新给所有人（包括重连的玩家）
        io.to(roomId).emit('room:updated', {
          roomState: roomManager.getRoomState(roomId)!,
        });

        callback({ success: true });
        console.log(`[Room] ${playerId} reconnected to room ${roomId}`);
      } else {
        callback({ success: false, error: 'Reconnect failed' });
      }
    } catch (error) {
      console.error('[Room] Reconnect error:', error);
      callback({ success: false, error: (error as Error).message });
    }
  });

  // 更改玩家名称
  socket.on('room:change_name', ({ newName }, callback) => {
    try {
      const { playerId, roomId } = roomManager.changePlayerName(socket.id, newName);

      callback({ success: true });

      // 通知房间内所有玩家名称已更改
      io.to(roomId).emit('room:player_name_changed', {
        playerId,
        newName: newName.trim(),
      });

      // 更新房间状态
      io.to(roomId).emit('room:updated', {
        roomState: roomManager.getRoomState(roomId)!,
      });

      console.log(`[Room] Player ${playerId} changed name to ${newName} in room ${roomId}`);
    } catch (error) {
      console.error('[Room] Change name error:', error);
      callback({ success: false, error: (error as Error).message });
    }
  });

  // 切换准备状态
  socket.on('room:toggle_ready', (callback) => {
    try {
      const { playerId, roomId, isReady } = roomManager.toggleReady(socket.id);

      callback({ success: true });

      // 广播房间状态更新
      io.to(roomId).emit('room:updated', {
        roomState: roomManager.getRoomState(roomId)!,
      });

      console.log(`[Room] Player ${playerId} is now ${isReady ? 'ready' : 'not ready'} in room ${roomId}`);
    } catch (error) {
      console.error('[Room] Toggle ready error:', error);
      callback({ success: false, error: (error as Error).message });
    }
  });

  // 添加 AI 玩家
  socket.on('room:add_bot', ({ difficulty }, callback) => {
    try {
      const { roomId, bot } = roomManager.addBot(socket.id, difficulty);
      callback({ success: true });
      io.to(roomId).emit('room:updated', { roomState: roomManager.getRoomState(roomId)! });
      broadcastLobbyList(io, roomManager);
      console.log(`[Room] Added bot ${bot.name} (${bot.aiDifficulty}) to room ${roomId}`);
    } catch (error) {
      callback({ success: false, error: (error as Error).message });
    }
  });

  // 移除 AI 玩家
  socket.on('room:remove_bot', ({ botId }, callback) => {
    try {
      const { roomId } = roomManager.removeBot(socket.id, botId);
      callback({ success: true });
      io.to(roomId).emit('room:updated', { roomState: roomManager.getRoomState(roomId)! });
      broadcastLobbyList(io, roomManager);
      console.log(`[Room] Removed bot ${botId} from room ${roomId}`);
    } catch (error) {
      callback({ success: false, error: (error as Error).message });
    }
  });

  // ========== 游戏操作 ==========

  // 请求开始游戏
  socket.on('game:start_request', () => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (!room) return;

    const playerId = roomManager.getPlayerIdBySocket(socket.id);
    if (!playerId || playerId !== room.hostId) {
      socket.emit('room:error', { message: 'Chỉ chủ phòng mới có thể bắt đầu trò chơi' });
      return;
    }

    if (!roomManager.areAllPlayersReady(room.roomId)) {
      socket.emit('room:error', { message: 'Vẫn còn người chơi chưa sẵn sàng' });
      return;
    }

    try {
      gameServer.startGame(room.roomId);
      console.log(`[Game] Started in room ${room.roomId}`);
    } catch (error) {
      console.error('[Game] Start error:', error);
      socket.emit('room:error', { message: (error as Error).message });
    }
  });

  // 处理游戏动作
  socket.on('game:action', (action, callback) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (!room) {
      callback({ success: false, error: 'Not in a room' });
      return;
    }

    const playerId = roomManager.getPlayerIdBySocket(socket.id);
    if (!playerId) {
      callback({ success: false, error: 'Player not found' });
      return;
    }

    try {
      gameServer.handleAction(room.roomId, playerId, action);
      callback({ success: true });
    } catch (error) {
      console.error('[Game] Action error:', error);
      const errorMessage = (error as Error).message;
      callback({ success: false, error: errorMessage });
      socket.emit('game:action_rejected', { reason: errorMessage });
    }
  });

  // ========== 聊天操作 ==========
  socket.on('chat:send', ({ type, content }, callback) => {
    const now = Date.now();
    const prev = lastChatAt.get(socket.id) || 0;
    if (now - prev < 600) {
      callback({ success: false, error: 'Bạn gửi tin nhắn quá nhanh' });
      return;
    }

    try {
      const { roomId, message } = roomManager.addChatMessage(socket.id, type, content);
      lastChatAt.set(socket.id, now);
      io.to(roomId).emit('chat:message', { message });
      callback({ success: true });
    } catch (error) {
      callback({ success: false, error: (error as Error).message });
    }
  });

  // ========== 断开连接 ==========

  socket.on('disconnect', () => {
    lastChatAt.delete(socket.id);
    console.log(`[Socket] Client disconnected: ${socket.id}`);

    const room = roomManager.getRoomBySocket(socket.id);
    if (!room) return;

    const playerId = roomManager.getPlayerIdBySocket(socket.id);

    // 标记玩家离线但不移除（等待重连）
    roomManager.markPlayerOffline(socket.id);

    // 通知其他玩家
    if (playerId) {
      gameServer.onPlayerDisconnected(room.roomId, playerId);
      io.to(room.roomId).emit('room:updated', {
        roomState: roomManager.getRoomState(room.roomId)!,
      });
    }

    // 如果房间空了，可以考虑在一段时间后清理房间
    // 这里的立即删除逻辑会导致页面跳转时房间被误删，已移除
    // 房间清理将由 RoomManager 的清理机制统一处理
  });
});

// 启动服务器（监听所有网络接口，包括局域网）
httpServer.listen(Number(PORT), '0.0.0.0', () => {
  const localIPs = getLocalIPAddress();

  console.log(`[Server] Socket.io server running on port ${PORT}`);
  console.log(`[Server] Local access: http://localhost:${PORT}`);

  if (localIPs.length > 0) {
    console.log(`[Server] LAN access:`);
    localIPs.forEach((ip) => {
      console.log(`  - http://${ip}:${PORT}`);
    });
  }

  console.log(`[Server] CORS: ${allowedOrigins === true ? 'All origins' : allowedOrigins.join(', ')}`);
});

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received, closing server...');
  httpServer.close(() => {
    console.log('[Server] Server closed');
    process.exit(0);
  });
});
