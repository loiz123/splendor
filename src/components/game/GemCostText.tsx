import { GemColor } from '@/types/game';

interface Props {
  color: GemColor;
  count: number;
}

export const GemCostText = ({ color, count }: Props) => {
  return (
    <span className={`text-[10px] font-bold text-slate-600 ${color === 'diamond' ? 'text-slate-600' : 'text-white'}`}>
      {count}
    </span>
  );
};
