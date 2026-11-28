import { useTranslations } from 'next-intl';

interface CardPlaceholderProps {
  type: 'noble' | 'reserved';
  className?: string;
}

export default function CardPlaceholder({ type, className = '' }: CardPlaceholderProps) {
  const t = useTranslations('Game');

  const baseClasses =
    'shrink-0 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-center p-1 bg-slate-50/50 dark:bg-slate-700/30';

  // Size classes to match Board.tsx and Card.tsx
  const sizeClasses =
    type === 'noble'
      ? 'w-16 h-16 md:w-22 md:h-22' // Noble size
      : 'w-13 h-18 md:w-15 md:h-21'; // Reserved card size (sm)

  const text = type === 'noble' ? t('nobles') : t('reserved');

  return (
    <div className={`${baseClasses} ${sizeClasses} ${className}`}>
      <span className="text-[10px] md:text-xs font-bold text-slate-400 dark:text-slate-500 select-none wrap-break-word">{text}</span>
    </div>
  );
}
