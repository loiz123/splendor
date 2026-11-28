'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronUp, LogOut, Menu, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SettingsPanel, { SettingsPanelContent } from '@/components/SettingsPanel';
import GameGuideButton from './GameGuideButton';

interface GamePageActionsProps {
  onOpenGuide: () => void;
  onBackToLobby: () => void;
}

export default function GamePageActions({ onOpenGuide, onBackToLobby }: GamePageActionsProps) {
  const t = useTranslations('Game');
  const tCommon = useTranslations('Common');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBackToLobbyConfirmOpen, setIsBackToLobbyConfirmOpen] = useState(false);
  const [menuView, setMenuView] = useState<'actions' | 'settings'>('actions');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false);
        setMenuView('actions');
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setMenuView('actions');
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const openGuide = () => {
    setIsMenuOpen(false);
    onOpenGuide();
  };

  const openSettings = () => {
    setMenuView('settings');
  };

  const backToLobby = () => {
    setIsMenuOpen(false);
    setIsBackToLobbyConfirmOpen(true);
  };

  const confirmBackToLobby = () => {
    setIsBackToLobbyConfirmOpen(false);
    onBackToLobby();
  };

  return (
    <>
      <div className="fixed top-4 right-4 z-50 hidden items-center gap-3 md:flex">
        <button
          onClick={backToLobby}
          className="flex items-center gap-2 rounded-full bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 shadow-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-indigo-500" />
          {t('backToLobby')}
        </button>
        <GameGuideButton variant="game" onClick={onOpenGuide} isFixed={false} />
        <SettingsPanel
          corner="inline"
          isOpen={isSettingsOpen}
          onOpenChange={setIsSettingsOpen}
        />
      </div>

      <div ref={menuRef} className="fixed top-2 right-2 z-50 md:hidden">
        {isMenuOpen && (
          <div
            role="menu"
            className="absolute top-14 right-0 w-52 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 shadow-xl"
          >
            {menuView === 'actions' ? (
              <>
                <button
                  onClick={openGuide}
                  role="menuitem"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <BookOpen className="h-4 w-4 text-indigo-500" />
                  {t('gameGuide')}
                </button>
                <button
                  onClick={openSettings}
                  role="menuitem"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Settings className="h-4 w-4 text-slate-500" />
                  {t('settings')}
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
                <button
                  onClick={backToLobby}
                  role="menuitem"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  {t('backToLobby')}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setMenuView('actions')}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t('settings')}
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
                <SettingsPanelContent
                  onClose={() => {
                    setIsMenuOpen(false);
                    setMenuView('actions');
                  }}
                />
              </>
            )}
          </div>
        )}
        <button
          onClick={() =>
            setIsMenuOpen((open) => {
              if (open) setMenuView('actions');
              return !open;
            })
          }
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          aria-label={t('moreActions')}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xl transition-all active:scale-95 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 cursor-pointer"
        >
          {isMenuOpen ? <ChevronUp className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {isBackToLobbyConfirmOpen && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={() => setIsBackToLobbyConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="back-to-lobby-confirm-title"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="back-to-lobby-confirm-title" className="text-lg font-bold text-slate-900 dark:text-white">
              {t('confirmBackToLobbyTitle')}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('confirmBackToLobbyMessage')}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setIsBackToLobbyConfirmOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
              >
                {tCommon('cancel')}
              </button>
              <button
                onClick={confirmBackToLobby}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 active:scale-95 transition-all cursor-pointer"
              >
                {tCommon('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
