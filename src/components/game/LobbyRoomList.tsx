'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, RefreshCw, Users, Crown, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'react-hot-toast';
import { LobbyRoomInfo } from '@/types/socket';

interface LobbyRoomListProps {
  rooms: LobbyRoomInfo[];
  isConnected: boolean;
  isBusy: boolean;
  onRefresh: () => void;
  onJoin: (roomId: string, password?: string) => Promise<void>;
  embedded?: boolean;
}

export default function LobbyRoomList({ rooms, isConnected, isBusy, onRefresh, onJoin, embedded = false }: LobbyRoomListProps) {
  const t = useTranslations('Lobby');
  const commonT = useTranslations('Common');
  const [showInProgress, setShowInProgress] = useState(false);
  const [passwordRoom, setPasswordRoom] = useState<LobbyRoomInfo | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [joiningRoomId, setJoiningRoomId] = useState<string | null>(null);

  const visibleRooms = rooms.filter((room) => {
    if (room.status === 'waiting') return room.playerCount < room.maxPlayers;
    return showInProgress;
  });

  const handleJoinClick = (room: LobbyRoomInfo) => {
    if (room.status !== 'waiting') return;
    if (room.hasPassword) {
      setPasswordInput('');
      setPasswordRoom(room);
      return;
    }
    void doJoin(room.roomId);
  };

  const doJoin = async (roomId: string, password?: string) => {
    setJoiningRoomId(roomId);
    try {
      await onJoin(roomId, password);
      setPasswordRoom(null);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setJoiningRoomId(null);
    }
  };

  return (
    <div className={embedded ? 'w-full' : 'w-full max-w-md mt-6 rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl border border-slate-200 dark:border-slate-700'}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{t('roomListTitle')}</h3>
        <button
          onClick={onRefresh}
          disabled={!isConnected}
          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-all"
          title={t('refresh')}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <label className="flex items-center justify-between mb-4 cursor-pointer select-none">
        <span className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
          <Eye className="w-4 h-4" />
          {t('showInProgress')}
        </span>
        <button
          type="button"
          onClick={() => setShowInProgress((v) => !v)}
          className={`relative w-11 h-6 rounded-full transition-colors ${
            showInProgress ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
              showInProgress ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </label>

      {!isConnected ? (
        <p className="text-center text-sm text-slate-400 dark:text-slate-500 py-6">{t('connectToViewRooms')}</p>
      ) : visibleRooms.length === 0 ? (
        <p className="text-center text-sm text-slate-400 dark:text-slate-500 py-6">{t('noRoomsAvailable')}</p>
      ) : (
        <ul className="space-y-2 max-h-72 overflow-y-auto">
          <AnimatePresence initial={false}>
            {visibleRooms.map((room) => {
              const isPlaying = room.status === 'playing';
              const isJoiningThis = joiningRoomId === room.roomId;
              return (
                <motion.li
                  key={room.roomId}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Crown className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                      <span className="font-mono text-xs text-slate-400 dark:text-slate-500 flex-shrink-0">
                        {room.roomId}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {room.hostName}
                      </span>
                      {room.hasPassword && <Lock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {t('playersCount', { count: room.playerCount, max: room.maxPlayers })}
                      </span>
                      <span className={isPlaying ? 'text-amber-600 dark:text-amber-400' : 'text-green-600 dark:text-green-400'}>
                        {isPlaying ? t('statusPlaying') : t('statusWaiting')}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleJoinClick(room)}
                    disabled={isPlaying || isBusy}
                    title={isPlaying ? t('spectateComingSoon') : undefined}
                    className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                      isPlaying
                        ? 'bg-slate-200 dark:bg-slate-600 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50'
                    }`}
                  >
                    {isJoiningThis ? '...' : isPlaying ? t('statusPlaying') : t('join')}
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* 密码加入弹窗 */}
      <AnimatePresence>
        {passwordRoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setPasswordRoom(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">{t('enterPassword')}</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 truncate">{passwordRoom.hostName}</p>
              <input
                type="password"
                autoFocus
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doJoin(passwordRoom.roomId, passwordInput)}
                placeholder={t('passwordPlaceholder')}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700"
              />
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setPasswordRoom(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-all"
                >
                  {commonT('cancel')}
                </button>
                <button
                  onClick={() => doJoin(passwordRoom.roomId, passwordInput)}
                  disabled={joiningRoomId === passwordRoom.roomId}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-all"
                >
                  {joiningRoomId === passwordRoom.roomId ? t('joining') : t('confirmJoin')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
