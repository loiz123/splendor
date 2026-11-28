import { GemColor, DevelopmentCard, Noble } from './game';

export type AnimationType =
  'chip_take' | 'chip_pay' | 'chip_discard' | 'card_purchase' | 'card_reserve' | 'noble_acquire';

export interface AnimationEvent {
  id: string;
  type: AnimationType;
  timestamp: number;
  payload: {
    playerId: string;
    // 拿取筹码
    chips?: { color: GemColor; amount: number }[];
    // 购买/保留卡牌
    card?: DevelopmentCard;
    fromSlot?: { level: number; index: number }; // 从展示区
    fromDeckLevel?: number; // 从牌堆盲抽
    fromReserved?: boolean; // 从预留区购买
    // 支付筹码（用于购买卡牌动画的一部分）
    cost?: Partial<Record<GemColor, number>>;
    // 获取贵族
    noble?: Noble;
  };
}
