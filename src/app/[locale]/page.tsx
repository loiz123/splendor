'use client';

import { useTranslations, useLocale } from 'next-intl';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { nanoid } from 'nanoid';
import { useGameStore } from '@/store/useGameStore';
import { useSocket } from '@/hooks/useSocket';
import { RoomState, TurnTimeLimitOption } from '@/types/socket';
import { AIDifficulty } from '@/engine/ai';
import { toast } from 'react-hot-toast';
import { getOrGenerateUsername, saveUsername } from '@/utils/username';
import { getSocketUrl } from '@/lib/socketUrl';
import SettingsPanel from '@/components/SettingsPanel';
import GameGuide from '@/components/game/GameGuide';
import GameGuideButton from '@/components/game/GameGuideButton';
import GitHubButton from '@/components/GitHubButton';
import LobbyRoomList from '@/components/game/LobbyRoomList';

type GameMode = 'online' | 'offline';

export default function LobbyPage() {
  const t = useTranslations('Lobby');
  const commonT = useTranslations('Common');
  const locale = useLocale();
  // 初始化用户名 - 在 hydrate 完成后才设置
  const [nickname, setNickname] = useState(() => {
    try {
      return getOrGenerateUsername();
    } catch {
      return '';
    }
  });
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [createPasswordInput, setCreatePasswordInput] = useState('');
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(2);
  const [turnTimeLimit, setTurnTimeLimit] = useState<TurnTimeLimitOption>(60);
  const [offlineBots, setOfflineBots] = useState<AIDifficulty[]>(['hard']);
  const [gameMode, setGameMode] = useState<GameMode>('offline');
  const [isLoading, setIsLoading] = useState(false);
  const [guideKey, setGuideKey] = useState(0);

  // 首次访问自动弹出引导（使用状态初始化，避免在 effect 中 setState）
  const [isGuideOpen, setIsGuideOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const hasSeenGuide = localStorage.getItem('splendor_guide_seen');
      if (!hasSeenGuide) {
        localStorage.setItem('splendor_guide_seen', 'true');
        return true;
      }
    }
    return false;
  });

  const router = useRouter();
  const setMe = useGameStore((state) => state.setMe);

  // 使用 useCallback 确保回调函数引用稳定
  const handleRoomJoined = useCallback(
    (playerId: string, roomState: RoomState) => {
      router.push(`/${locale}/game/${roomState.roomId}`);
    },
    [router, locale],
  );

  // 使用 useMemo 确保 options 对象引用稳定
  const socketOptions = useMemo(
    () => ({
      autoConnect: false,
      onRoomJoined: handleRoomJoined,
    }),
    [handleRoomJoined],
  );

  const { connect, ...socket } = useSocket(getSocketUrl(), socketOptions);

  // 在线模式下连接 Socket - 只依赖连接方法
  useEffect(() => {
    if (gameMode === 'online') {
      connect();
    }
    // 注意：切换到离线模式时不断开连接，保持连接状态以便后续使用
  }, [gameMode, connect]);

  // 在线模式下已连接时订阅大厅房间列表推送，离开大厅页面/切换模式时取消订阅
  useEffect(() => {
    if (gameMode === 'online' && socket.isConnected) {
      socket.subscribeLobby();
      return () => socket.unsubscribeLobby();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameMode, socket.isConnected]);

  // 处理昵称变化
  const handleNicknameChange = (value: string) => {
    setNickname(value);
    saveUsername(value);
  };

  // 创建房间（在线模式）
  const handleCreateOnlineRoom = async () => {
    if (!nickname) {
      toast.error(t('enterNickname'));
      return;
    }

    setIsLoading(true);
    try {
      const roomId = await socket.createRoom(nickname, playerCount, createPasswordInput || undefined, turnTimeLimit);
      console.log('Room created:', roomId);
      // 跳转会由 onRoomJoined 回调处理
    } catch (error) {
      console.error('Failed to create room:', error);
      toast.error((error as Error).message);
      setIsLoading(false);
    }
  };

  // 加入房间（在线模式）
  const handleJoinOnlineRoom = async () => {
    if (!nickname) {
      toast.error(t('enterNickname'));
      return;
    }

    if (!roomCodeInput) {
      toast.error(t('enterRoomCode'));
      return;
    }

    setIsLoading(true);
    try {
      await socket.joinRoom(roomCodeInput, nickname, joinPasswordInput || undefined);
      // 跳转会由 onRoomJoined 回调处理
    } catch (error) {
      console.error('Failed to join room:', error);
      toast.error((error as Error).message);
      setIsLoading(false);
    }
  };

  // 从大厅房间列表中加入房间
  const handleJoinRoomFromList = async (roomId: string, password?: string) => {
    if (!nickname) {
      throw new Error(t('enterNickname'));
    }
    await socket.joinRoom(roomId, nickname, password);
    // 跳转会由 onRoomJoined 回调处理
  };

  // 创建房间（单机模式 - 原有逻辑）
  const handleCreateOfflineRoom = () => {
    if (!nickname) {
      toast.error(t('enterNickname'));
      return;
    }

    const guestId = nanoid();
    setMe({
      id: guestId,
      name: nickname,
      chips: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
      cards: [],
      reservedCards: [],
      nobles: [],
      score: 0,
    });

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('splendor_offline_bots', JSON.stringify(offlineBots));
    }
    const roomId = nanoid(6);
    router.push(`/${locale}/game/${roomId}`);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-50 dark:from-slate-800 to-slate-100 dark:to-slate-900">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white dark:bg-slate-800 p-8 shadow-xl border border-slate-200 dark:border-slate-700">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">{t('welcome')}</h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">{commonT('title')} {t('titleSuffix')}</p>
        </div>

        {/* 游戏模式选择 */}
        <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-700 rounded-xl">
          <button
            onClick={() => setGameMode('offline')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
              gameMode === 'offline' ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100'
            }`}
          >
            🤖 {t('offlineMode')}
          </button>
          <button
            onClick={() => setGameMode('online')}
            className={`flex flex-1 flex-col items-center justify-center px-4 py-1.5 rounded-lg font-medium transition-all ${
              gameMode === 'online' ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100'
            }`}
          >
            <span>🌐 {t('onlineMode')}</span>
            {gameMode === 'online' && (
              <span className={`flex items-center gap-1 whitespace-nowrap text-xs font-normal ${socket.isConnected ? 'text-green-600 dark:text-green-400' : 'text-orange-600 dark:text-orange-400'}`}>
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${socket.isConnected ? 'bg-green-500' : 'bg-orange-500'}`} />
                {socket.isConnected ? t('connected') : t('connecting')}
              </span>
            )}
          </button>
        </div>

        <div className="space-y-4">
          {/* 昵称输入 */}
          <div>
            <label htmlFor="nickname" className="block text-sm font-medium text-slate-700 dark:text-slate-300 ml-1 mb-1">
              {t('inputNickname')}
            </label>
            <input
              type="text"
              id="nickname"
              value={nickname}
              onChange={(e) => handleNicknameChange(e.target.value)}
              onKeyDown={(e) =>
                e.key === 'Enter' && (gameMode === 'online' ? handleCreateOnlineRoom() : handleCreateOfflineRoom())
              }
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700"
              placeholder={commonT('guest')}
            />
          </div>

          {/* Offline mode: AI bot roster (1–3 bots) */}
          {gameMode === 'offline' && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 ml-1">
                {t('aiOpponents')} ({offlineBots.length}/3)
              </label>
              <div className="space-y-1.5">
                {offlineBots.map((diff, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 text-sm"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                      🤖 {diff === 'easy' ? 'ipad kid (ez)' : 'thua thì nín (skibidi)'}
                    </span>
                    {offlineBots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setOfflineBots((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-500 px-1.5 font-bold cursor-pointer"
                        aria-label="Remove bot"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {offlineBots.length < 3 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOfflineBots((prev) => (prev.length < 3 ? [...prev, 'easy'] : prev))}
                    className="flex-1 py-1.5 px-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors cursor-pointer"
                  >
                    + ipad kid (ez)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfflineBots((prev) => (prev.length < 3 ? [...prev, 'hard'] : prev))}
                    className="flex-1 py-1.5 px-2 rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors cursor-pointer"
                  >
                    + thua thì nín (skibidi)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 在线模式：玩家数量选择 */}
          {gameMode === 'online' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 ml-1 mb-2">{t('playerCount')}</label>
              <div className="flex gap-2">
                {([2, 3, 4] as const).map((count) => (
                  <button
                    key={count}
                    onClick={() => setPlayerCount(count)}
                    className={`flex-1 whitespace-nowrap py-2 px-4 rounded-lg font-medium transition-all ${
                      playerCount === count
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                    }`}
                  >
                    {t('countPlayers', { count })}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Turn time limit selection (60s / 90s / unlimited) */}
          {gameMode === 'online' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 ml-1 mb-2">{t('turnTime')}</label>
              <div className="flex gap-2">
                {([60, 90, null] as const).map((limit) => (
                  <button
                    key={limit === null ? 'inf' : limit}
                    onClick={() => setTurnTimeLimit(limit)}
                    className={`flex-1 whitespace-nowrap py-2 px-4 rounded-lg font-medium transition-all ${
                      turnTimeLimit === limit
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                    }`}
                  >
                    {limit === null ? t('turnTimeUnlimited') : t('turnTimeSeconds', { seconds: limit })}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 在线模式：创建房间密码（可选） */}
          {gameMode === 'online' && (
            <div>
              <label htmlFor="createPassword" className="block text-sm font-medium text-slate-700 dark:text-slate-300 ml-1 mb-1">
                {t('roomPasswordOptional')}
              </label>
              <input
                type="text"
                id="createPassword"
                value={createPasswordInput}
                onChange={(e) => setCreatePasswordInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateOnlineRoom()}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700"
                placeholder={t('roomPasswordPlaceholder')}
                maxLength={20}
              />
            </div>
          )}

          {/* 创建房间按钮 */}
          <button
            onClick={gameMode === 'online' ? handleCreateOnlineRoom : handleCreateOfflineRoom}
            disabled={!nickname || (gameMode === 'online' && !socket.isConnected) || isLoading}
            className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white shadow-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-95 transition-all"
          >
            {isLoading ? t('creating') : gameMode === 'online' ? t('createRoomCount', { count: playerCount }) : t('createRoom')}
          </button>

        </div>
      </div>

      {gameMode === 'online' && (
        <div className="w-full max-w-md mt-6 rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl border border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">{t('joinGameTitle')}</h2>

          <LobbyRoomList
            rooms={socket.lobbyRooms}
            isConnected={socket.isConnected}
            isBusy={isLoading}
            onRefresh={socket.subscribeLobby}
            onJoin={handleJoinRoomFromList}
            embedded
          />

          <div className="relative flex items-center py-4">
            <div className="grow border-t border-slate-200 dark:border-slate-600"></div>
            <span className="shrink mx-4 text-slate-400 dark:text-slate-500 text-sm">OR</span>
            <div className="grow border-t border-slate-200 dark:border-slate-600"></div>
          </div>

          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoinOnlineRoom()}
              className="min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-left tracking-wider font-mono text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700"
              placeholder={t('roomCodePlaceholder')}
              maxLength={8}
            />
            <input
              type="text"
              value={joinPasswordInput}
              onChange={(e) => setJoinPasswordInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoinOnlineRoom()}
              className="min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700"
              placeholder={t('joinPasswordPlaceholder')}
              maxLength={20}
            />
            <button
              onClick={handleJoinOnlineRoom}
              disabled={!nickname || !roomCodeInput || !socket.isConnected || isLoading}
              className="shrink-0 rounded-xl bg-slate-800 dark:bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-slate-900 dark:hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '...' : t('joinRoom')}
            </button>
          </div>
        </div>
      )}

      <GameGuide key={guideKey} isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <GameGuideButton onClick={() => { setGuideKey((k) => k + 1); setIsGuideOpen(true); }} />
      <div className="fixed top-4 right-4 z-50 flex gap-2">
        <GitHubButton />
        <SettingsPanel corner="inline" />
      </div>
    </main>
  );
}
