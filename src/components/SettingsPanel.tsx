'use client';

import { useCallback, useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { useTheme } from '@/providers/ThemeProvider';
import { Settings, Sun, Moon, Languages } from 'lucide-react';

type Corner = 'top-left' | 'top-right' | 'inline';

interface SettingsPanelContentProps {
  onClose: () => void;
}

export function SettingsPanelContent({ onClose }: SettingsPanelContentProps) {
  const { theme, toggleTheme } = useTheme();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (newLocale: string) => {
    router.replace(pathname, { locale: newLocale });
    onClose();
  };

  return (
    <>
      <button
        onClick={() => {
          toggleTheme();
          onClose();
        }}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-sm text-slate-700 dark:text-slate-200 cursor-pointer"
      >
        {theme === 'light' ? (
          <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
        ) : (
          <Sun className="w-4 h-4 text-amber-400 shrink-0" />
        )}
        <span>
          {theme === 'light'
            ? locale === 'vi'
              ? 'Chế độ tối'
              : locale === 'zh'
                ? '深色模式'
                : 'Dark Mode'
            : locale === 'vi'
              ? 'Chế độ sáng'
              : locale === 'zh'
                ? '浅色模式'
                : 'Light Mode'}
        </span>
      </button>

      <div className="border-t border-slate-100 dark:border-slate-700 my-1" />

      <button
        onClick={() => switchLocale('vi')}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-sm cursor-pointer ${
          locale === 'vi'
            ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
        }`}
      >
        <Languages className="w-4 h-4 shrink-0" />
        <span>Tiếng Việt</span>
        {locale === 'vi' && <span className="ml-auto text-xs">✓</span>}
      </button>

      <button
        onClick={() => switchLocale('en')}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-sm cursor-pointer ${
          locale === 'en'
            ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
        }`}
      >
        <Languages className="w-4 h-4 shrink-0" />
        <span>English</span>
        {locale === 'en' && <span className="ml-auto text-xs">✓</span>}
      </button>

      <button
        onClick={() => switchLocale('zh')}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-sm cursor-pointer ${
          locale === 'zh'
            ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
        }`}
      >
        <Languages className="w-4 h-4 shrink-0" />
        <span>中文</span>
        {locale === 'zh' && <span className="ml-auto text-xs">✓</span>}
      </button>
    </>
  );
}

interface SettingsPanelProps {
  corner?: Corner;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  className?: string;
  showTrigger?: boolean;
  triggerClassName?: string;
}

export default function SettingsPanel({
  corner = 'top-right',
  isOpen: controlledIsOpen,
  onOpenChange,
  className = '',
  showTrigger = true,
  triggerClassName = '',
}: SettingsPanelProps) {
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;
  const panelRef = useRef<HTMLDivElement>(null);

  const setIsOpen = useCallback(
    (nextIsOpen: boolean) => {
      if (controlledIsOpen === undefined) {
        setUncontrolledIsOpen(nextIsOpen);
      }
      onOpenChange?.(nextIsOpen);
    },
    [controlledIsOpen, onOpenChange],
  );

  // Click outside to close
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen, setIsOpen]);

  return (
    <div
      ref={panelRef}
      className={`${corner === 'inline' ? 'relative' : `fixed top-4 z-50 ${corner === 'top-right' ? 'right-4' : 'left-4'}`} ${className}`}
    >
      {/* Settings trigger button */}
      {showTrigger && (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-10 h-10 md:w-12 md:h-12 rounded-full bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-95 cursor-pointer ${triggerClassName}`}
          aria-label="Settings"
        >
          <Settings
            className={`w-5 h-5 text-slate-600 dark:text-slate-300 transition-transform duration-300 ${
              isOpen ? 'rotate-90' : ''
            }`}
          />
        </button>
      )}

      {/* Dropdown panel */}
      {isOpen && (
        <div className="absolute top-14 right-0 w-52 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-2 space-y-1 origin-top-right animate-in">
          <SettingsPanelContent onClose={() => setIsOpen(false)} />
        </div>
      )}
    </div>
  );
}
