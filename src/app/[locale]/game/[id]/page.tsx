'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { createInitialGameState } from '@/lib/mockData';
import Board from '@/components/game/Board';
import WaitingRoom from '@/components/game/WaitingRoom';
import { useParams, useRouter } from 'next/navigation';
import { SimpleAI, AIDifficulty, getBotDisplayName } from '@/engine/ai';
import { GameActions } from '@/engine/actions';
import Link from 'next/link';
import { TIME_AI_THINKING, TURN_TIME_LIMIT } from '@/constants/config';
import { getSocketUrl } from '@/lib/socketUrl';
import { useSocket } from '@/hooks/useSocket';
import { getOrGenerateUsername } from '@/utils/username';
import { toast } from 'react-hot-toast';
import { useTranslations, useLocale } from 'next-intl';
import GameGuide from '@/components/game/GameGuide';
import GamePageActions from '@/components/game/GamePageActions';
import ChatWidget from '@/components/game/ChatWidget';

export default function GamePage() {
  const { gameState, setGameState, me, resetGame } = useGameStore();
  const t = useTranslations('Game');
  const locale = useLocale();
  const params = useParams();
  const router = useRouter();
  const roomId = params.id as string;
  const [isJoiningViaLink, setIsJoiningViaLink] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [guideKey, setGuideKey] = useState(0);

  // 检测是否为在线模式（通过 localStorage 判断）
  // 使用函数式初始化，避免在 effect 中调用 setState
  const [isOnlineMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedPlayerId = localStorage.getItem('splendor_player_id');
      const savedRoomId = localStorage.getItem('splendor_room_id');
      return !!(savedPlayerId && savedRoomId === roomId);
    }
    return false;
  });

  const socket = useSocket(getSocketUrl(), {
    autoConnect: false,
    onGameStart: () => {
      console.log('[GamePage] Game started');
    },
    onGameEnd: (winnerId) => {
      console.log('[GamePage] Game ended, winner:', winnerId);
    },
  });

  const { connect, reconnect, ...socketActions } = socket;

  // 在线模式下连接和重连，或通过链接加入房间
  useEffect(() => {
    if (!isOnlineMode) {
      // 检查是否应该通过链接加入在线房间
      if (typeof window !== 'undefined' && roomId && !me) {
        const tryJoinViaLink = async () => {
          setIsJoiningViaLink(true);

          // 确保 Socket 已连接
          if (!socketActions.isConnected) {
            connect();
            // 等待连接建立
            await new Promise((resolve) => {
              const checkConnection = setInterval(() => {
                if (socketActions.isConnected) {
                  clearInterval(checkConnection);
                  resolve(undefined);
                }
              }, 100);
              // 超时处理
              setTimeout(() => {
                clearInterval(checkConnection);
                resolve(undefined);
              }, 5000);
            });
          }

          if (!socketActions.isConnected) {
            toast.error(t('toastConnectionError'));
            setIsJoiningViaLink(false);
            return;
          }

          try {
            // 获取或生成用户名
            const username = getOrGenerateUsername();
            console.log('[GamePage] Joining room via link:', roomId, 'with username:', username);

            // 加入房间
            await socket.joinRoom(roomId, username);
            // 成功加入后，跳转会由 onRoomJoined 回调处理，或者直接显示等待室
          } catch (error) {
            console.error('Failed to join room via link:', error);
            toast.error(t('toastJoinRoomFailed') + ': ' + (error as Error).message);
            setIsJoiningViaLink(false);
            // 失败后跳转到大厅
            setTimeout(() => router.push(`/${locale}`), 2000);
          }
        };

        tryJoinViaLink();
      }
      return;
    }

    // 原有的在线模式逻辑
    // 如果 Socket 未连接，先连接
    if (!socketActions.isConnected) {
      connect();
    }

    // 只有当 roomState 为空时才需要重连（说明是刷新页面或断线重连）
    // 如果 roomState 已存在，说明是从大厅正常跳转过来的，不需要重连
    if (!socketActions.roomState) {
      console.log('[GamePage] Attempting to reconnect...');
      reconnect().catch((error) => {
        console.error('Reconnect failed:', error);
        // 如果重连失败，返回大厅
        router.push(`/${locale}`);
      });
    } else {
      console.log('[GamePage] Already in room, no need to reconnect');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnlineMode, connect, reconnect, socketActions.isConnected, socketActions.roomState, router, roomId, me]);

  // 单机模式：初始化游戏
  useEffect(() => {
    if (!isOnlineMode && !gameState && me) {
      let botDiffs: AIDifficulty[] = ['hard'];
      if (typeof window !== 'undefined') {
        try {
          const raw = sessionStorage.getItem('splendor_offline_bots');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length >= 1 && parsed.length <= 3) {
              botDiffs = parsed.map((d) => (d === 'easy' ? 'easy' : 'hard'));
            }
          }
        } catch {
          // Ignore malformed sessionStorage
        }
      }

      const usedNames = [me.name];
      const botPlayers = botDiffs.map((diff, i) => {
        const name = getBotDisplayName(diff, usedNames);
        usedNames.push(name);
        return {
          id: `bot-${diff}-${i + 1}`,
          name,
          chips: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
          cards: [],
          reservedCards: [],
          nobles: [],
          score: 0,
        };
      });

      setGameState(createInitialGameState([me, ...botPlayers]));
    }
  }, [isOnlineMode, gameState, me, setGameState]);

  // 单机模式：AI 回合处理
  useEffect(() => {
    if (!isOnlineMode && gameState && gameState.gameStatus === 'playing') {
      const activeId = gameState.pendingDiscard?.playerId ?? gameState.players[gameState.currentPlayerIndex]?.id;
      if (activeId && (activeId.startsWith('bot-') || activeId.startsWith('player-'))) {
        const difficulty: AIDifficulty = activeId.startsWith('bot-easy-') ? 'easy' : 'hard';
        // 模拟 AI 思考时间
        const timer = setTimeout(() => {
          let newState = SimpleAI.getBestAction(gameState, activeId, difficulty);
          if (newState === gameState) newState = GameActions.passTurn(gameState, activeId);
          setGameState(newState);
        }, TIME_AI_THINKING);
        return () => clearTimeout(timer);
      }
    }
  }, [isOnlineMode, gameState, setGameState]);

  // 单机模式：人类玩家回合超时自动跳过
  useEffect(() => {
    if (isOnlineMode || !gameState || gameState.gameStatus !== 'playing' || !me) return;

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (currentPlayer.id !== me.id) return;

    const elapsed = Date.now() - gameState.turnStartTime;
    const remaining = Math.max(0, TURN_TIME_LIMIT - elapsed);

    const timer = setTimeout(() => {
      const newState = GameActions.passTurn(gameState, me.id);
      setGameState(newState);
    }, remaining);

    return () => clearTimeout(timer);
  }, [isOnlineMode, gameState, me, setGameState]);

  // 在线模式：处理离开房间
  const handleBackToLobby = () => {
    if (isOnlineMode || socketActions.roomState) {
      socket.leaveRoom();
    }
    resetGame(true);
    router.push(`/${locale}`);
  };

  // 在线模式：处理开始游戏
  const handleStartGame = () => {
    socket.startGame();
  };

  // 在线模式：处理切换准备状态
  const handleToggleReady = () => {
    socket.toggleReady();
  };

  // 在线模式：处理修改用户名
  const handleChangeName = async (newName: string) => {
    await socket.changeName(newName);
  };

  // 正在通过链接加入房间
  if (isJoiningViaLink) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300">{t('joiningRoom')}</p>
        </div>
        <GameGuide key={guideKey} isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        <GamePageActions
          onOpenGuide={() => {
            setGuideKey((key) => key + 1);
            setIsGuideOpen(true);
          }}
          onBackToLobby={handleBackToLobby}
        />
      </div>
    );
  }

  // 单机模式：需要先设置玩家信息
  if (!isOnlineMode && !me && !socketActions.roomState) {
    return (
      <div className="flex min-h-screen items-center justify-center flex-col gap-4 bg-slate-100 dark:bg-slate-900">
        <p className="text-xl text-slate-500 dark:text-slate-400">{t('joinFromLobby')}</p>
        <Link href={`/${locale}`} className="text-indigo-600 hover:underline dark:text-indigo-400">
          {t('backToLobbyLink')}
        </Link>
        <GameGuide key={guideKey} isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        <GamePageActions
          onOpenGuide={() => {
            setGuideKey((key) => key + 1);
            setIsGuideOpen(true);
          }}
          onBackToLobby={handleBackToLobby}
        />
      </div>
    );
  }

  // 在线模式：等待房间状态（包括通过链接加入的情况）
  if (isOnlineMode || socket.roomState) {
    // 调试日志
    console.log('[GamePage] Online mode check:', {
      isOnlineMode,
      hasRoomState: !!socket.roomState,
      roomStatus: socket.roomState?.status,
      hasGameState: !!gameState,
      gameStatus: gameState?.gameStatus,
    });

    // 如果有房间状态
    if (socket.roomState) {
      // 显示等待室的条件：
      // 1. 房间状态为 waiting
      // 2. 房间状态为 finished 但本地游戏状态已清空（玩家点击了返回大厅）
      const shouldShowWaitingRoom =
        socket.roomState.status === 'waiting' || (socket.roomState.status === 'finished' && !gameState);

      console.log('[GamePage] Should show waiting room:', shouldShowWaitingRoom);

      if (shouldShowWaitingRoom) {
        return (
          <>
            <WaitingRoom
              roomState={socket.roomState}
              myPlayerId={socket.playerId || ''}
              onStartGame={handleStartGame}
              onLeaveRoom={handleBackToLobby}
              onToggleReady={handleToggleReady}
              onChangeName={handleChangeName}
              onAddBot={socket.addBot}
              onRemoveBot={socket.removeBot}
              activeBubbles={socket.activeBubbles}
            />
            <ChatWidget
              messages={socket.chatMessages}
              myPlayerId={socket.playerId || ''}
              onSend={socket.sendChatMessage}
            />
            <GameGuide key={guideKey} isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
            <GamePageActions
              onOpenGuide={() => {
                setGuideKey((key) => key + 1);
                setIsGuideOpen(true);
              }}
              onBackToLobby={handleBackToLobby}
            />
          </>
        );
      }

      // 游戏进行中或已结束（显示 Board，包括 Settlement 结算界面）
      if ((socket.roomState.status === 'playing' || socket.roomState.status === 'finished') && gameState) {
        return (
          <main className="min-h-screen bg-slate-50 dark:bg-slate-900 overflow-x-hidden">
            <Board isOnlineMode={true} socket={socket} />
            <ChatWidget
              messages={socket.chatMessages}
              myPlayerId={socket.playerId || ''}
              onSend={socket.sendChatMessage}
            />
            <GameGuide key={guideKey} isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
            <GamePageActions
              onOpenGuide={() => {
                setGuideKey((key) => key + 1);
                setIsGuideOpen(true);
              }}
              onBackToLobby={handleBackToLobby}
            />
          </main>
        );
      }
    }

    // 加载中（等待房间状态或连接）
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300">{t('connecting_')}</p>
        </div>
        <GameGuide isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        <GamePageActions onOpenGuide={() => setIsGuideOpen(true)} onBackToLobby={handleBackToLobby} />
      </div>
    );
  }

  // 单机模式：直接显示游戏面板
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-900 overflow-x-hidden">
      <Board isOnlineMode={false} />
      <GameGuide isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <GamePageActions onOpenGuide={() => setIsGuideOpen(true)} onBackToLobby={handleBackToLobby} />
    </main>
  );
}
