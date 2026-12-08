'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Image as ImageIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'react-hot-toast';
import { ChatMessage } from '@/types/socket';
import { CURATED_GIFS } from '@/constants/gifs';

interface PlayerChatBubbleProps {
  message?: ChatMessage;
}

export function PlayerChatBubble({ message }: PlayerChatBubbleProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message.id}
          initial={{ opacity: 0, y: 8, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.92 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-40 max-w-[200px] sm:max-w-[240px]"
        >
          <div className="relative rounded-2xl bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-900 px-3 py-2 shadow-xl border border-white/15 dark:border-slate-200">
            {message.type === 'gif' ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={message.content}
                alt="GIF"
                referrerPolicy="no-referrer"
                className="w-28 h-24 sm:w-32 sm:h-28 object-cover rounded-lg"
              />
            ) : (
              <p className="text-xs sm:text-sm font-medium break-words leading-snug line-clamp-3">
                {message.content}
              </p>
            )}
            <div className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-slate-900/95 dark:bg-white/95 border-r border-b border-white/15 dark:border-slate-200" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ChatWidgetProps {
  messages: ChatMessage[];
  myPlayerId: string;
  onSend: (type: 'text' | 'gif', content: string) => Promise<void>;
}

export default function ChatWidget({ messages, myPlayerId, onSend }: ChatWidgetProps) {
  const t = useTranslations('Chat');
  const [isOpen, setIsOpen] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [gifUrlInput, setGifUrlInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [seenCount, setSeenCount] = useState(messages.length);
  const listEndRef = useRef<HTMLDivElement>(null);

  const unreadCount = isOpen ? 0 : Math.max(0, messages.length - seenCount);

  useEffect(() => {
    if (isOpen) {
      setSeenCount(messages.length);
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length]);

  const handleSendText = async () => {
    const trimmed = textInput.trim();
    if (!trimmed || isSending) return;
    setIsSending(true);
    try {
      await onSend('text', trimmed);
      setTextInput('');
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsSending(false);
    }
  };

  const handleSendGif = async (url: string) => {
    const trimmed = url.trim();
    if (!trimmed || isSending) return;
    setIsSending(true);
    try {
      await onSend('gif', trimmed);
      setGifUrlInput('');
      setShowGifPicker(false);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="mb-3 w-[calc(100vw-2rem)] sm:w-88 max-h-[70vh] flex flex-col rounded-2xl bg-white dark:bg-slate-800 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="font-bold text-sm text-slate-800 dark:text-slate-100">{t('title')}</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                aria-label={t('close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[200px] max-h-[300px]">
              {messages.length === 0 ? (
                <p className="text-center text-xs text-slate-400 dark:text-slate-500 py-10">{t('empty')}</p>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.playerId === myPlayerId;
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 px-1 mb-0.5">
                        {msg.playerName}
                      </span>
                      <div
                        className={`max-w-[82%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                          isMine
                            ? 'bg-indigo-600 text-white rounded-br-sm'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        {msg.type === 'gif' ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={msg.content}
                            alt="GIF"
                            referrerPolicy="no-referrer"
                            className="w-40 max-h-36 object-cover rounded-lg"
                          />
                        ) : (
                          <p className="break-words whitespace-pre-wrap leading-snug">{msg.content}</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={listEndRef} />
            </div>

            {/* GIF Picker */}
            <AnimatePresence>
              {showGifPicker && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 overflow-hidden"
                >
                  <div className="p-2.5 space-y-2">
                    <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
                      {CURATED_GIFS.map((gif) => (
                        <button
                          key={gif.id}
                          onClick={() => handleSendGif(gif.url)}
                          disabled={isSending}
                          className="group relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-indigo-500 transition-all cursor-pointer aspect-video bg-slate-200 dark:bg-slate-800"
                          title={gif.label}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={gif.url}
                            alt={gif.label}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-x-0 bottom-0 bg-slate-900/70 text-white text-[10px] font-medium px-1 py-0.5 truncate">
                            {gif.label}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={gifUrlInput}
                        onChange={(e) => setGifUrlInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendGif(gifUrlInput)}
                        placeholder={t('gifUrlPlaceholder')}
                        className="flex-1 min-w-0 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        onClick={() => handleSendGif(gifUrlInput)}
                        disabled={!gifUrlInput.trim() || isSending}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                      >
                        {t('send')}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input bar */}
            <div className="p-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center gap-1.5 bg-white dark:bg-slate-800">
              <button
                onClick={() => setShowGifPicker((v) => !v)}
                className={`p-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  showGifPicker
                    ? 'bg-indigo-100 dark:bg-indigo-900/40 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-700 border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
                title="GIF"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                maxLength={300}
                placeholder={t('placeholder')}
                className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={handleSendText}
                disabled={!textInput.trim() || isSending}
                className="p-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
                aria-label={t('send')}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visible bottom-right toggle button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="relative flex items-center gap-2 px-4 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-xl border-2 border-white/20 transition-all active:scale-95 cursor-pointer"
        aria-label={t('title')}
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">{t('button')}</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-white shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
