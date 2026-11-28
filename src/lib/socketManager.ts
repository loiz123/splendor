'use client';

import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents } from '@/types/socket';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * 全局 Socket 管理器 - 单例模式
 * 确保整个应用只有一个 Socket 连接实例
 */
class SocketManager {
  private static instance: SocketManager | null = null;
  private socket: TypedSocket | null = null;
  private serverUrl: string = '';
  private refCount: number = 0; // 引用计数

  private constructor() {}

  static getInstance(): SocketManager {
    if (!SocketManager.instance) {
      SocketManager.instance = new SocketManager();
    }
    return SocketManager.instance;
  }

  /**
   * 获取或创建 Socket 连接
   */
  getSocket(serverUrl: string, autoConnect: boolean = false): TypedSocket {
    // 如果 URL 变化或 socket 不存在，创建新的连接
    if (!this.socket || this.serverUrl !== serverUrl) {
      // 断开旧连接
      if (this.socket) {
        console.log('[SocketManager] Closing old socket connection');
        this.socket.disconnect();
      }

      console.log('[SocketManager] Creating new socket connection:', serverUrl);
      this.serverUrl = serverUrl;
      this.socket = io(serverUrl, {
        transports: ['websocket', 'polling'],
        autoConnect,
      });
    }

    this.refCount++;
    console.log('[SocketManager] Reference count:', this.refCount);

    return this.socket;
  }

  /**
   * 减少引用计数
   * 注意：不会自动断开连接，需要手动调用 forceDisconnect
   */
  releaseSocket(): void {
    this.refCount = Math.max(0, this.refCount - 1);
    console.log('[SocketManager] Reference count:', this.refCount);
  }

  /**
   * 强制断开连接（仅在必要时使用，如退出登录）
   */
  forceDisconnect(): void {
    if (this.socket) {
      console.log('[SocketManager] Force disconnecting socket');
      this.socket.disconnect();
      this.socket = null;
      this.serverUrl = '';
      this.refCount = 0;
    }
  }

  /**
   * 检查是否已连接
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  /**
   * 连接 Socket
   */
  connect(): void {
    if (this.socket && !this.socket.connected) {
      this.socket.connect();
    }
  }

  /**
   * 断开连接（软断开，不销毁实例）
   */
  disconnect(): void {
    if (this.socket?.connected) {
      this.socket.disconnect();
    }
  }
}

export const socketManager = SocketManager.getInstance();
