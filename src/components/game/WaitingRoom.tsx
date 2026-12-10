'use client';

import { RoomState, ChatMessage } from '@/types/socket';
import { PlayerChatBubble } from './ChatWidget';
import { motion } from 'framer-motion';
import { Copy, Check, Users, Edit2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useTranslations } from 'next-intl';

interface WaitingRoomProps {
  roomState: RoomState;
  myPlayerId: string;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onToggleReady: () => void;
  onChangeName?: (newName: string) => Promise<void>;
  onAddBot?: (difficulty: 'easy' | 'hard') => Promise<void>;
  onRemoveBot?: (botId: string) => Promise<void>;
  activeBubbles?: Record<string, ChatMessage>;
}

export default function WaitingRoom({
  roomState,
  myPlayerId,
  onStartGame,
  onLeaveRoom,
  onToggleReady,
  onChangeName,
  onAddBot,
  onRemoveBot,
  activeBubbles,
}: WaitingRoomProps) {
  const t = useTranslations('Game');
  const [copied, setCopied] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [isChangingName, setIsChangingName] = useState(false);
  const isHost = roomState.hostId === myPlayerId;
  const otherPlayers = roomState.players.filter((p) => p.id !== roomState.hostId);
  const allOthersReady = otherPlayers.length > 0 && otherPlayers.every((p) => p.isReady);
  const canStart = roomState.players.length >= 2 && allOthersReady;

  const myPlayer = roomState.players.find((p) => p.id === myPlayerId);

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomState.roomId);
    setCopied(true);
    toast.success(t('roomCodeCopied'));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartEditName = () => {
    setNewName(myPlayer?.name || '');
    setIsEditingName(true);
  };

  const handleCancelEditName = () => {
    setIsEditingName(false);
    setNewName('');
  };

  const handleConfirmChangeName = async () => {
    if (!newName.trim()) {
      toast.error(t('usernameRequired'));
      return;
    }

    if (!onChangeName) {
      toast.error(t('usernameEditNotSupported'));
      return;
    }

    setIsChangingName(true);
    try {
      await onChangeName(newName.trim());
      toast.success(t('usernameUpdated'));
      setIsEditingName(false);
      setNewName('');
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsChangingName(false);
    }
  };

  const copyShareLink = () => {
    const shareLink = `${window.location.origin}/game/${roomState.roomId}`;
    navigator.clipboard.writeText(shareLink);
    toast.success(t('shareLinkCopied'));
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 dark:from-slate-800 to-slate-100 dark:to-slate-900">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-8"
      >
        {/* 房间代码 */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
            {roomState.status === 'finished' ? t('newGameTitle') : t('waitingTitle')}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mb-4">
            {roomState.status === 'finished' ? t('newGameSubtitle') : t('waitingSubtitle')}
          </p>

          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="bg-slate-100 dark:bg-slate-700 px-6 py-3 rounded-xl">
              <span className="text-3xl font-mono font-bold text-indigo-600 dark:text-indigo-400 tracking-wider">{roomState.roomId}</span>
            </div>
            <button
              onClick={copyRoomCode}
              className="p-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all"
              title={t('copyRoomCode')}
            >
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={copyShareLink}
              className="text-sm text-indigo-600 hover:text-indigo-700 hover:underline transition-all"
            >
              📋 {t('copyShareLink')}
            </button>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              ⏱ {roomState.turnTimeLimit === null ? '∞' : `${roomState.turnTimeLimit}s`}
            </span>
          </div>
        </div>

        {/* 用户名编辑 */}
        <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{t('yourUsername')}</label>
              {!isEditingName ? (
                <div className="flex items-center gap-2">
                  <span className="text-lg font-semibold text-slate-800 dark:text-slate-200">{myPlayer?.name}</span>
                  {onChangeName && (
                    <button
                      onClick={handleStartEditName}
                      className="p-1 text-slate-400 hover:text-indigo-600 transition-all"
                      title={t('editUsername')}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleConfirmChangeName();
                      if (e.key === 'Escape') handleCancelEditName();
                    }}
                    className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-600"
                    placeholder={t('inputNewUsername')}
                    disabled={isChangingName}
                    autoFocus
                  />
                  <button
                    onClick={handleConfirmChangeName}
                    disabled={isChangingName}
                    className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-all"
                  >
                    {isChangingName ? '...' : '✓'}
                  </button>
                  <button
                    onClick={handleCancelEditName}
                    disabled={isChangingName}
                    className="px-3 py-2 bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 disabled:opacity-50 transition-all"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 玩家列表 */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300">
              {t('playersLabel', { count: roomState.players.length, max: roomState.maxPlayers })}
            </h3>
          </div>

          <div className="grid grid-cols-2 auto-rows-fr gap-3">
            {roomState.players.map((player) => {
              const isPlayerHost = player.id === roomState.hostId;
              return (
                <motion.div
                  key={player.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className={`
                    relative h-18 p-4 rounded-xl border-2 transition-all
                    ${
                      !player.isOnline
                        ? 'bg-slate-50 dark:bg-slate-700/30 border-slate-200 dark:border-slate-600 opacity-50'
                        : player.isReady || isPlayerHost
                          ? 'bg-white dark:bg-slate-700 border-green-300 dark:border-green-600'
                          : 'bg-white dark:bg-slate-700 border-indigo-200 dark:border-indigo-700'
                    }
                  `}
                >
                  <PlayerChatBubble message={activeBubbles?.[player.id]} />
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${player.isOnline ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-500'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {player.isBot && '🤖 '}
                        {player.name}
                        {player.id === myPlayerId && t('youTag')}
                        {isPlayerHost && ' 👑'}
                      </p>
                      <p
                        className={`text-xs ${player.isReady || isPlayerHost ? 'text-green-600 dark:text-green-400 font-medium' : 'text-slate-500 dark:text-slate-400'}`}
                      >
                        {player.isBot
                          ? t('playerStatusBot')
                          : !player.isOnline
                            ? t('playerStatusOffline')
                            : isPlayerHost
                              ? t('playerStatusHost')
                              : player.isReady
                                ? t('playerStatusReady')
                                : t('playerStatusNotReady')}
                      </p>
                    </div>
                    {isHost && player.isBot && onRemoveBot && (
                      <button
                        onClick={() => onRemoveBot(player.id).catch((e) => toast.error((e as Error).message))}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors cursor-pointer"
                        title={t('removeBot')}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}

            {/* 空位 */}
            {Array.from({ length: roomState.maxPlayers - roomState.players.length }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="h-18 p-4 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/20 flex items-center justify-center"
              >
                <span className="text-slate-400 dark:text-slate-500 text-sm">{t('emptySlot')}</span>
              </div>
            ))}
          </div>

          {isHost && onAddBot && roomState.players.length < roomState.maxPlayers && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => onAddBot('easy').catch((e) => toast.error((e as Error).message))}
                className="flex-1 py-2 px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors cursor-pointer"
              >
                + 🤖 ipad kid (ez)
              </button>
              <button
                onClick={() => onAddBot('hard').catch((e) => toast.error((e as Error).message))}
                className="flex-1 py-2 px-3 rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors cursor-pointer"
              >
                + 🤖 thua thì nín (skibidi)
              </button>
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3">
          <button
            onClick={onLeaveRoom}
            className="flex-shrink-0 py-3 px-6 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-all"
          >
            {t('leaveRoom')}
          </button>

          {isHost && (
            <button
              onClick={onStartGame}
              disabled={!canStart}
              className="flex-1 py-3 px-6 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {roomState.players.length < 2
                ? t('needMorePlayers')
                : !allOthersReady
                  ? t('waitingForOthers')
                  : roomState.status === 'finished'
                    ? t('startNewGame')
                    : t('startGame')}
            </button>
          )}

          {!isHost &&
            (() => {
              const myPlayer = roomState.players.find((p) => p.id === myPlayerId);
              const isReady = myPlayer?.isReady ?? false;
              return (
                <button
                  onClick={onToggleReady}
                  className={`flex-1 py-3 px-6 rounded-xl font-semibold transition-all ${
                    isReady
                      ? 'bg-amber-500 text-white hover:bg-amber-600'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {isReady ? t('cancelReady') : t('ready')}
                </button>
              );
            })()}
        </div>
      </motion.div>
    </div>
  );
}
