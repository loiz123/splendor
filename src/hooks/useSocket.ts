'use client';

import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { Socket } from 'socket.io-client';
import { toast } from 'react-hot-toast';
import { useGameStore } from '@/store/useGameStore';
import { ClientToServerEvents, ServerToClientEvents, GameAction, RoomState, LobbyRoomInfo, TurnTimeLimitOption, ChatMessage } from '@/types/socket';
import { GameState } from '@/types/game';
import { socketManager } from '@/lib/socketManager';
import { useTranslations } from 'next-intl';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

interface UseSocketOptions {
  autoConnect?: boolean;
  onRoomJoined?: (playerId: string, roomState: RoomState) => void;
  onRoomUpdated?: (roomState: RoomState) => void;
  onGameStart?: () => void;
  onGameEnd?: (winnerId: string) => void;
}

export function useSocket(serverUrl: string, options: UseSocketOptions = {}) {
  const socketRef = useRef<TypedSocket | null>(null);
  const optionsRef = useRef(options);
  const { setGameState, setMe } = useGameStore();
  const [isConnected, setIsConnected] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [lobbyRooms, setLobbyRooms] = useState<LobbyRoomInfo[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [activeBubbles, setActiveBubbles] = useState<Record<string, ChatMessage>>({});
  const bubbleTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const isReconnectingRef = useRef(false);
  const eventHandlersRegisteredRef = useRef(false);
  const t = useTranslations('Game');
  const tRef = useRef(t);
  useEffect(() => { tRef.current = t; }, [t]);

  // 更新 options 引用
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  // 初始化 Socket 连接（使用全局单例）
  useEffect(() => {
    // 从全局管理器获取 Socket 实例
    const socket: TypedSocket = socketManager.getSocket(serverUrl, options.autoConnect ?? false);
    socketRef.current = socket;

    // 更新连接状态
    setIsConnected(socket.connected);

    // 避免重复注册事件监听器
    if (!eventHandlersRegisteredRef.current) {
      eventHandlersRegisteredRef.current = true;

      // 连接事件
      const onConnect = () => {
        console.log('[Socket] Connected:', socket.id);
        setIsConnected(true);
        toast.success(tRef.current('toastConnected'));
      };

      const onDisconnect = () => {
        console.log('[Socket] Disconnected');
        setIsConnected(false);
        toast.error(tRef.current('toastDisconnected'));
      };

      const onConnectError = (error: Error) => {
        console.error('[Socket] Connection error:', error);
        toast.error(tRef.current('toastConnectionError'));
      };

      // 房间事件
      const onRoomCreated = ({ roomId }: { roomId: string }) => {
        console.log('[Socket] Room created:', roomId);
        setRoomId(roomId);
      };

      const onRoomJoined = ({ playerId, roomState }: { playerId: string; roomState: RoomState }) => {
        console.log('[Socket] Joined room:', roomState.roomId);
        setPlayerId(playerId);
        setRoomId(roomState.roomId);
        setRoomState(roomState);

        // 保存 playerId 到 localStorage 用于断线重连
        if (typeof window !== 'undefined') {
          localStorage.setItem('splendor_player_id', playerId);
          localStorage.setItem('splendor_room_id', roomState.roomId);
        }

        optionsRef.current.onRoomJoined?.(playerId, roomState);
      };

      const onRoomUpdated = ({ roomState }: { roomState: RoomState }) => {
        console.log('[Socket] Room updated:', roomState);
        setRoomState(roomState);
        optionsRef.current.onRoomUpdated?.(roomState);
      };

      const onPlayerJoined = ({ player }: { player: { name: string } }) => {
        toast.success(tRef.current('toastPlayerJoined', { name: player.name }));
      };

      const onPlayerLeft = ({ playerName }: { playerName: string }) => {
        toast(tRef.current('toastPlayerLeft', { name: playerName }), { icon: '👋' });
      };

      const onPlayerNameChanged = ({ playerId, newName }: { playerId: string; newName: string }) => {
        console.log('[Socket] Player name changed:', playerId, newName);
        // 如果是自己的名字被改变，更新 localStorage
        if (playerId === playerId) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('splendor_username', newName);
          }
        }
      };

      const onRoomError = ({ message }: { message: string }) => {
        toast.error(message);
      };

      // 大厅房间列表事件
      const onLobbyListUpdated = ({ rooms }: { rooms: LobbyRoomInfo[] }) => {
        setLobbyRooms(rooms);
      };

      // 游戏事件
      const onGameStart = ({ gameState }: { gameState: GameState }) => {
        console.log('[Socket] Game started');
        setGameState(gameState);
        // 更新房间状态为 playing
        setRoomState((prev) => (prev ? { ...prev, status: 'playing', gameState } : null));

        // 设置当前玩家信息
        const currentPlayerId = playerId || localStorage.getItem('splendor_player_id');
        if (currentPlayerId) {
          const myPlayer = gameState.players.find((p) => p.id === currentPlayerId);
          if (myPlayer) {
            setMe(myPlayer);
            console.log('[Socket] Set me:', myPlayer);
          }
        }

        toast.success(tRef.current('toastGameStarted'));
        optionsRef.current.onGameStart?.();
      };

      const onGameStateUpdate = ({ gameState }: { gameState: GameState }) => {
        console.log('[Socket] Game state updated');
        setGameState(gameState);

        // 更新当前玩家信息
        const currentPlayerId = playerId || localStorage.getItem('splendor_player_id');
        if (currentPlayerId) {
          const myPlayer = gameState.players.find((p) => p.id === currentPlayerId);
          if (myPlayer) {
            setMe(myPlayer);
          }
        }
      };

      const onGameEnd = ({ winnerId, finalState }: { winnerId: string; finalState: GameState }) => {
        console.log('[Socket] Game ended, winner:', winnerId);
        setGameState(finalState);

        // 更新当前玩家信息（显示最终状态）
        const currentPlayerId = playerId || localStorage.getItem('splendor_player_id');
        if (currentPlayerId) {
          const myPlayer = finalState.players.find((p) => p.id === currentPlayerId);
          if (myPlayer) {
            setMe(myPlayer);
          }
        }

        toast.success(tRef.current('toastGameEnded'));
        optionsRef.current.onGameEnd?.(winnerId);
      };

      const onActionRejected = ({ reason }: { reason: string }) => {
        toast.error(reason);
      };

      const onChatMessage = ({ message }: { message: ChatMessage }) => {
        setChatMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message].slice(-50);
        });
        setActiveBubbles((prev) => ({ ...prev, [message.playerId]: message }));
        const existing = bubbleTimersRef.current[message.playerId];
        if (existing) clearTimeout(existing);
        bubbleTimersRef.current[message.playerId] = setTimeout(() => {
          setActiveBubbles((prev) => {
            if (prev[message.playerId]?.id !== message.id) return prev;
            const next = { ...prev };
            delete next[message.playerId];
            return next;
          });
          delete bubbleTimersRef.current[message.playerId];
        }, 5000);
      };

      const onChatHistory = ({ messages }: { messages: ChatMessage[] }) => {
        setChatMessages(messages.slice(-50));
      };

      // 注册所有事件监听器
      socket.on('connect', onConnect);
      socket.on('disconnect', onDisconnect);
      socket.on('connect_error', onConnectError);
      socket.on('room:created', onRoomCreated);
      socket.on('room:joined', onRoomJoined);
      socket.on('room:updated', onRoomUpdated);
      socket.on('room:player_joined', onPlayerJoined);
      socket.on('room:player_left', onPlayerLeft);
      socket.on('room:player_name_changed', onPlayerNameChanged);
      socket.on('room:error', onRoomError);
      socket.on('lobby:list_updated', onLobbyListUpdated);
      socket.on('game:start', onGameStart);
      socket.on('game:state_update', onGameStateUpdate);
      socket.on('game:end', onGameEnd);
      socket.on('game:action_rejected', onActionRejected);
      socket.on('chat:message', onChatMessage);
      socket.on('chat:history', onChatHistory);

      // Cleanup: 移除事件监听器并释放 Socket 引用
      return () => {
        socket.off('connect', onConnect);
        socket.off('disconnect', onDisconnect);
        socket.off('connect_error', onConnectError);
        socket.off('room:created', onRoomCreated);
        socket.off('room:joined', onRoomJoined);
        socket.off('room:updated', onRoomUpdated);
        socket.off('room:player_joined', onPlayerJoined);
        socket.off('room:player_left', onPlayerLeft);
        socket.off('room:player_name_changed', onPlayerNameChanged);
        socket.off('room:error', onRoomError);
        socket.off('lobby:list_updated', onLobbyListUpdated);
        socket.off('game:start', onGameStart);
        socket.off('game:state_update', onGameStateUpdate);
        socket.off('game:end', onGameEnd);
        socket.off('game:action_rejected', onActionRejected);
        socket.off('chat:message', onChatMessage);
        socket.off('chat:history', onChatHistory);
        Object.values(bubbleTimersRef.current).forEach(clearTimeout);
        bubbleTimersRef.current = {};

        eventHandlersRegisteredRef.current = false;
        socketManager.releaseSocket();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverUrl, setGameState, setMe]);

  // 连接/断开连接
  const connect = useCallback(() => {
    socketManager.connect();
  }, []);

  const disconnect = useCallback(() => {
    // 使用软断开，不销毁实例
    socketManager.disconnect();
  }, []);

  // 创建房间
  const createRoom = useCallback(
    (playerName: string, playerCount: 2 | 3 | 4, password?: string, turnTimeLimit: TurnTimeLimitOption = 60) => {
      return new Promise<string>((resolve, reject) => {
        socketRef.current?.emit('room:create', { playerName, playerCount, password, turnTimeLimit }, (response) => {
          if (response.success && response.roomId) {
            resolve(response.roomId);
          } else {
            reject(new Error(response.error || tRef.current('toastCreateRoomFailed')));
          }
        });
      });
    },
    [],
  );

  // 加入房间
  const joinRoom = useCallback((roomId: string, playerName: string, password?: string) => {
    return new Promise<string>((resolve, reject) => {
      socketRef.current?.emit('room:join', { roomId, playerName, password }, (response) => {
        if (response.success && response.playerId) {
          resolve(response.playerId);
        } else {
          reject(new Error(response.error || tRef.current('toastJoinRoomFailed')));
        }
      });
    });
  }, []);

  // 订阅大厅房间列表推送
  const subscribeLobby = useCallback(() => {
    socketRef.current?.emit('lobby:subscribe');
  }, []);

  // 取消订阅大厅房间列表推送
  const unsubscribeLobby = useCallback(() => {
    socketRef.current?.emit('lobby:unsubscribe');
  }, []);

  // 离开房间
  const leaveRoom = useCallback(() => {
    socketRef.current?.emit('room:leave');
    setRoomState(null);
    setPlayerId(null);
    setRoomId(null);
    setChatMessages([]);
    setActiveBubbles({});
    Object.values(bubbleTimersRef.current).forEach(clearTimeout);
    bubbleTimersRef.current = {};

    if (typeof window !== 'undefined') {
      localStorage.removeItem('splendor_player_id');
      localStorage.removeItem('splendor_room_id');
    }
  }, []);

  // 断线重连
  const reconnect = useCallback(() => {
    if (typeof window === 'undefined') return Promise.reject(new Error('Not in browser'));
    if (isReconnectingRef.current) return Promise.resolve(); // 正在重连中，直接返回

    const savedPlayerId = localStorage.getItem('splendor_player_id');
    const savedRoomId = localStorage.getItem('splendor_room_id');

    if (!savedPlayerId || !savedRoomId) {
      return Promise.reject(new Error(tRef.current('toastNoSavedConnection')));
    }

    isReconnectingRef.current = true;

    return new Promise<void>((resolve, reject) => {
      // 确保 Socket 已连接再发送重连请求，或者利用 Socket.io 的自动缓冲
      const doReconnect = () => {
        socketRef.current?.emit('room:reconnect', { playerId: savedPlayerId, roomId: savedRoomId }, (response) => {
          isReconnectingRef.current = false;
          if (response.success) {
            toast.success(tRef.current('toastReconnectSuccess'));
            resolve();
          } else {
            reject(new Error(response.error || tRef.current('toastReconnectFailed')));
          }
        });
      };

      if (socketRef.current?.connected) {
        doReconnect();
      } else {
        const onConnect = () => {
          clearTimeout(timeoutId);
          doReconnect();
        };

        // 设置超时，防止无限等待
        const timeoutId = setTimeout(() => {
          socketRef.current?.off('connect', onConnect);
          isReconnectingRef.current = false;
          reject(new Error(tRef.current('toastConnectionTimeout')));
        }, 5000);

        socketRef.current?.once('connect', onConnect);
      }
    });
  }, []);

  // 开始游戏
  const startGame = useCallback(() => {
    socketRef.current?.emit('game:start_request');
  }, []);

  // 发送游戏动作
  const sendAction = useCallback((action: GameAction) => {
    return new Promise<void>((resolve, reject) => {
      socketRef.current?.emit('game:action', action, (response) => {
        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.error || tRef.current('toastSendActionFailed')));
        }
      });
    });
  }, []);

  // 切换准备状态
  const toggleReady = useCallback(() => {
    return new Promise<void>((resolve, reject) => {
      socketRef.current?.emit('room:toggle_ready', (response) => {
        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.error || tRef.current('toastToggleReadyFailed')));
        }
      });
    });
  }, []);

  // 修改用户名
  const changeName = useCallback((newName: string) => {
    return new Promise<void>((resolve, reject) => {
      socketRef.current?.emit('room:change_name', { newName }, (response) => {
        if (response.success) {
          // 保存到 localStorage
          if (typeof window !== 'undefined') {
            localStorage.setItem('splendor_username', newName);
          }
          resolve();
        } else {
          reject(new Error(response.error || tRef.current('toastChangeNameFailed')));
        }
      });
    });
  }, []);

  const sendChatMessage = useCallback((type: 'text' | 'gif', content: string) => {
    return new Promise<void>((resolve, reject) => {
      socketRef.current?.emit('chat:send', { type, content }, (response) => {
        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.error || tRef.current('toastSendActionFailed')));
        }
      });
    });
  }, []);

  const addBot = useCallback((difficulty: 'easy' | 'hard') => {
    return new Promise<void>((resolve, reject) => {
      socketRef.current?.emit('room:add_bot', { difficulty }, (response) => {
        if (response.success) resolve();
        else reject(new Error(response.error || tRef.current('toastSendActionFailed')));
      });
    });
  }, []);

  const removeBot = useCallback((botId: string) => {
    return new Promise<void>((resolve, reject) => {
      socketRef.current?.emit('room:remove_bot', { botId }, (response) => {
        if (response.success) resolve();
        else reject(new Error(response.error || tRef.current('toastSendActionFailed')));
      });
    });
  }, []);

  // 使用 useMemo 包装返回的对象，确保引用稳定
  return useMemo(
    () => ({
      socket: socketRef.current,
      isConnected,
      roomState,
      playerId,
      roomId,
      lobbyRooms,
      chatMessages,
      activeBubbles,
      connect,
      disconnect,
      createRoom,
      joinRoom,
      leaveRoom,
      reconnect,
      startGame,
      sendAction,
      toggleReady,
      changeName,
      subscribeLobby,
      unsubscribeLobby,
      sendChatMessage,
      addBot,
      removeBot,
    }),
    [
      isConnected,
      roomState,
      playerId,
      roomId,
      lobbyRooms,
      chatMessages,
      activeBubbles,
      connect,
      disconnect,
      createRoom,
      joinRoom,
      leaveRoom,
      reconnect,
      startGame,
      sendAction,
      toggleReady,
      changeName,
      subscribeLobby,
      unsubscribeLobby,
      sendChatMessage,
      addBot,
      removeBot,
    ],
  );
}
