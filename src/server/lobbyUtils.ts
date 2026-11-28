import { Server } from 'socket.io';
import { ClientToServerEvents, ServerToClientEvents } from '../types/socket';
import { RoomManager } from './RoomManager';

// Socket.io 房间名，所有停留在大厅页面的客户端都会加入这个房间以接收房间列表推送
export const LOBBY_CHANNEL = 'lobby';

/**
 * 向所有订阅了大厅列表的客户端广播最新房间列表
 */
export function broadcastLobbyList(
  io: Server<ClientToServerEvents, ServerToClientEvents>,
  roomManager: RoomManager,
): void {
  io.to(LOBBY_CHANNEL).emit('lobby:list_updated', { rooms: roomManager.getAllRooms() });
}
