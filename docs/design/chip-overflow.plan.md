---
name: 筹码溢出弃置机制
overview: 实现筹码上限（10个）机制：当获取筹码后总数超过10个时，玩家必须选择弃置多余筹码，弃置动作需配合动画效果将筹码从玩家区域飞回银行。
todos:
  - id: types-extend
    content: 扩展 GameState 添加 pendingDiscard 字段，扩展 AnimationType 添加 chip_discard
    status: pending
  - id: validator-extend
    content: '修改 validator.ts: 移除10筹码限制，新增 getExcessChips 和 canDiscardChips 方法'
    status: pending
  - id: actions-extend
    content: '修改 actions.ts: 更新 takeChips/reserveCard 逻辑，新增 discardChips 方法'
    status: pending
    dependencies:
      - types-extend
      - validator-extend
  - id: animation-detect
    content: '扩展 animationDiff.ts: 新增 detectChipsDiscarded 检测弃置事件'
    status: pending
    dependencies:
      - types-extend
  - id: animation-player
    content: '扩展 AnimationPlayer.tsx: 实现 playChipDiscard 弃置动画'
    status: pending
    dependencies:
      - animation-detect
  - id: discard-modal
    content: '新建 DiscardChipsModal.tsx: 弃置筹码选择弹窗 UI'
    status: pending
    dependencies:
      - types-extend
  - id: board-integrate
    content: '整合 Board.tsx: 监听 pendingDiscard 状态，显示弹窗并处理弃置'
    status: pending
    dependencies:
      - actions-extend
      - discard-modal
---

# 筹码溢出弃置机制实现方案

## 核心逻辑

当玩家执行以下操作后筹码总数超过10个时，进入"弃置筹码"阶段：

- 获取 2/3 个筹码（`takeChips`）
- 预留卡牌获得黄金（`reserveCard`）

```mermaid
flowchart TD
    A[玩家行动] --> B{拿取筹码/预留卡牌}
    B --> C[执行行动]
    C --> D{筹码总数 > 10?}
    D -- 否 --> E[nextTurn]
    D -- 是 --> F[进入弃置阶段]
    F --> G[玩家选择弃置筹码]
    G --> H[执行弃置 + 动画]
    H --> I{筹码 <= 10?}
    I -- 是 --> E
    I -- 否 --> G
```

## 修改涉及的文件

### 1. 类型定义扩展 - [`src/types/game.ts`](src/types/game.ts)

- 在 `GameState` 中新增 `pendingDiscard` 字段，标记当前玩家是否需要弃置筹码

```typescript
interface GameState {
  // ... existing fields
  pendingDiscard: {
    playerId: string;
    amount: number; // 需要弃置的数量
  } | null;
}
```

### 2. 动画类型扩展 - [`src/types/animation.ts`](src/types/animation.ts)

- 新增 `chip_discard` 动画类型

```typescript
export type AnimationType = 'chip_take' | 'chip_pay' | 'chip_discard'; // 新增
// ...
```

### 3. 验证器扩展 - [`src/engine/validator.ts`](src/engine/validator.ts)

- 移除 `canTakeChips` 中的超过10个筹码限制（允许先拿后弃）
- 新增 `getExcessChips(player)` 方法计算需要弃置的筹码数量
- 新增 `canDiscardChips(player, discarding)` 验证弃置操作

### 4. 动作系统扩展 - [`src/engine/actions.ts`](src/engine/actions.ts)

- 修改 `takeChips`: 拿取后检查是否超出，若超出则设置 `pendingDiscard`，不调用 `nextTurn`
- 修改 `reserveCard`: 同上逻辑
- 新增 `discardChips(state, playerId, discarding)` 方法:
- 从玩家筹码中扣除
- 归还到银行
- 清除 `pendingDiscard`
- 调用 `nextTurn`

### 5. 动画差异检测扩展 - [`src/utils/animationDiff.ts`](src/utils/animationDiff.ts)

- 新增 `detectChipsDiscarded` 函数，检测玩家筹码减少+银行增加（非购买场景）
- 在 `detectAnimationEvents` 中调用

### 6. 动画播放器扩展 - [`src/components/game/AnimationPlayer.tsx`](src/components/game/AnimationPlayer.tsx)

- 新增 `playChipDiscard` 方法，实现筹码从玩家区域飞回银行的动画
- 与 `playChipTake` 相反：起点是玩家筹码位置，终点是银行筹码位置

### 7. UI 组件 - 新建 [`src/components/game/DiscardChipsModal.tsx`](src/components/game/DiscardChipsModal.tsx)

弃置筹码选择弹窗：

- 显示当前玩家所有筹码
- 显示需要弃置的数量
- 点击筹码增减弃置数量
- 确认按钮执行弃置动作

### 8. Board 组件整合 - [`src/components/game/Board.tsx`](src/components/game/Board.tsx)

- 监听 `gameState.pendingDiscard`
- 当 `pendingDiscard.playerId === me.id` 时显示 `DiscardChipsModal`
- 调用 `GameActions.discardChips` 执行弃置

## 动画效果设计

弃置筹码动画（`chip_discard`）：

```javascript
玩家筹码位置 --飞行--> 银行筹码位置
```

- 起点: `#player-{playerId}-chip-{color}` 元素位置
- 终点: `#bank-chip-{color}` 元素位置
- 效果: 与 `chip_take` 反向，多个筹码依次飞出（stagger delay）

## 交互流程示例

1. 玩家手上8个筹码，选择拿3个不同颜色 -> 总数11
2. 执行 `takeChips`，状态变为 `pendingDiscard: { playerId, amount: 1 }`
3. 筹码飞入动画播放
4. 弹出 `DiscardChipsModal`，显示"请弃置 1 个筹码"
5. 玩家点选要弃置的筹码，确认
6. 执行 `discardChips`，筹码飞回银行动画
