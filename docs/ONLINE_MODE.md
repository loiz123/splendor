# Splendor 在线联机对战 - 使用指南

## 📋 功能概述

本项目现已支持**在线联机对战**功能，主要特性包括：

- ✅ **双模式支持**：单机模式（vs AI）和在线模式（多人对战）
- ✅ **房间系统**：创建房间、加入房间、房间代码分享
- ✅ **实时同步**：基于 Socket.io 的实时游戏状态同步
- ✅ **断线重连**：自动保存游戏进度，支持断线后重新连接
- ✅ **动画兼容**：完整保留原有的动画系统
- ✅ **服务端权威**：所有游戏逻辑在服务端校验，防作弊

---

## 🚀 快速开始

### 前置要求

- Node.js >= 18.0.0
- pnpm（推荐）或 npm

### 步骤 1：安装依赖

项目根目录下运行：

```bash
pnpm install
```

这会同时安装客户端和服务端所需的依赖（包括 `tsx`）。

### 步骤 2：启动服务端

**在第一个终端**中运行：

```bash
pnpm server:dev
```

服务端将在 `http://localhost:3001` 启动。你应该看到：

```
[Server] Socket.io server running on port 3001
[Server] Accepting connections from: http://localhost:3000
```

### 步骤 3：启动客户端

**在第二个终端**中运行：

```bash
pnpm dev
```

客户端将在 `http://localhost:3000` 启动。

### 步骤 4：开始游戏

1. 打开浏览器访问 `http://localhost:3000`
2. 输入昵称
3. 选择 **🌐 在线模式**
4. 点击「创建 2 人房间」（或 3/4 人）
5. 分享房间代码给朋友，让他们在大厅输入代码加入
6. 房主点击「开始游戏」

---

## 📁 项目结构说明

### 新增/修改的文件

```
src/
├── server/                    # 新增：Socket.io 服务端
│   ├── index.ts               # 服务器入口
│   ├── RoomManager.ts         # 房间管理器
│   ├── GameServer.ts          # 游戏逻辑处理
│   └── README.md              # 服务端文档
├── types/
│   └── socket.ts              # 新增：Socket 事件类型定义
├── hooks/
│   └── useSocket.ts           # 新增：Socket 连接 Hook
├── components/game/
│   ├── Board.tsx              # 修改：支持在线/单机模式
│   └── WaitingRoom.tsx        # 新增：等待室组件
├── app/[locale]/
│   ├── page.tsx               # 修改：大厅页面支持在线模式
│   └── game/[id]/page.tsx     # 修改：游戏页面支持双模式
├── engine/                    # 无需修改：纯函数，客户端/服务端共用
│   ├── actions.ts             # ✅ 服务端复用
│   ├── validator.ts           # ✅ 服务端复用
│   └── ai.ts                  # 单机模式使用
└── store/                     # 无需修改：状态管理
    ├── useGameStore.ts
    └── useAnimationStore.ts
```

### 关键配置文件

- `package.json`：新增了 `server:dev`、`server:build`、`server:start` 脚本
- `tsconfig.server.json`：服务端 TypeScript 配置
- `server-package.json`：独立服务端的 package.json（可选使用）

---

## 🎮 游戏流程

### 在线模式流程图

```
用户 A                        服务端                      用户 B
  │                            │                           │
  ├─ 创建房间 ─────────────────▶│                           │
  │                            │                           │
  │◀─ 返回房间代码 ─────────────┤                           │
  │  (例如: ABC12XYZ)          │                           │
  │                            │                           │
  │         【等待室】           │◀─ 加入房间 (ABC12XYZ) ─────┤
  │                            │                           │
  │◀─ 玩家加入通知 ─────────────┤─ 房间状态 ────────────────▶│
  │                            │                           │
  ├─ 开始游戏 ─────────────────▶│                           │
  │                            │                           │
  │◀─ 游戏状态 ─────────────────┤─ 游戏状态 ────────────────▶│
  │                            │                           │
  ├─ 执行动作 ─────────────────▶│                           │
  │  (拿筹码/买卡)              │                           │
  │                            ├─ 校验 & 更新状态           │
  │◀─ 新状态 ───────────────────┤─ 广播新状态 ──────────────▶│
  │                            │                           │
```

### 断线重连机制

1. **保存连接信息**：加入房间后，playerId 和 roomId 自动保存到 `localStorage`
2. **自动重连**：刷新页面或断线后重新连接，自动尝试恢复游戏状态
3. **离线标记**：断线玩家标记为离线但不移除，等待重连
4. **超时清理**：超过 10 分钟所有玩家离线，房间自动删除

---

## 🔧 配置说明

### 环境变量

创建 `.env.local` 文件（客户端）：

```env
# Socket.io 服务器地址（开发环境）
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001

# 生产环境
# NEXT_PUBLIC_SOCKET_URL=https://your-server.com
```

创建 `.env` 文件（服务端）：

```env
# 服务端端口
PORT=3001

# 允许的客户端来源（CORS）
CLIENT_URL=http://localhost:3000

# 生产环境
# CLIENT_URL=https://your-domain.com
```

### 修改 Socket URL

如果需要修改服务端地址，在以下文件中更新：

1. `src/hooks/useSocket.ts`（第 25 行）
2. `src/app/[locale]/page.tsx`（调用 useSocket 的地方）
3. `src/app/[locale]/game/[id]/page.tsx`（调用 useSocket 的地方）

将 `http://localhost:3001` 改为你的服务端地址。

---

## 🚀 生产环境部署

### 方案 1：Render（推荐）

Render 支持 Docker 原生部署，使用项目中的 `Dockerfile` 自动构建。

**方式 A — 通过 render.yaml 快速部署（推荐）：**

1. Fork 或 Push 代码到你的 GitHub 仓库
2. 在 [Render Dashboard](https://dashboard.render.com) → Blueprint → Connect Repository
3. 选择仓库，Render 会自动读取 `render.yaml` 配置
4. 在 Dashboard 中设置环境变量 `CLIENT_URL`

**方式 B — 手动创建 Web Service：**

1. 在 Render Dashboard → New → Web Service
2. 连接你的 GitHub 仓库
3. Render 会自动检测 Dockerfile，无需手动配置 Build/Start 命令
4. **选择 Starter 或更高计划**（Free 计划可能因内存不足导致构建失败）
5. 设置环境变量：
   ```
   CLIENT_URL=https://your-vercel-app.vercel.app
   ```
6. 部署后 Render 会分配一个域名（如 `https://splendor-server.onrender.com`）

### 方案 2：Railway

1. 创建 Railway 账号
2. 连接 GitHub 仓库
3. 添加服务：选择 Node.js
4. 配置启动命令：
   ```bash
   pnpm install && pnpm server:build && pnpm server:start
   ```
5. 设置环境变量：
   ```
   PORT=3001
   CLIENT_URL=https://your-vercel-app.vercel.app
   ```

### 方案 3：Fly.io

```bash
# 安装 flyctl
curl -L https://fly.io/install.sh | sh

# 登录
flyctl auth login

# 初始化项目
flyctl launch

# 部署
flyctl deploy
```

### 方案 4：自托管 VPS

```bash
# SSH 到服务器
ssh user@your-server.com

# 克隆仓库
git clone https://github.com/your-username/splendor.git
cd splendor

# 安装依赖
pnpm install

# 构建服务端
pnpm server:build

# 使用 PM2 管理进程
pnpm add -g pm2
pm2 start dist/server/index.js --name splendor-server
pm2 save
pm2 startup
```

---

## 🐛 常见问题

### Q1: 服务端启动失败

**错误**: `Cannot find module 'tsx'`

**解决**: 确保安装了 `tsx`：

```bash
pnpm add -D tsx
```

### Q2: 客户端连接失败

**症状**: 大厅页面显示 "○ 连接中..." 但一直连接不上

**检查项**:

1. 确认服务端是否正常运行（端口 3001）
2. 检查 `useSocket.ts` 中的 URL 是否正确
3. 检查浏览器控制台是否有 CORS 错误

**解决**:

```typescript
// src/hooks/useSocket.ts
export function useSocket(serverUrl: string = 'http://localhost:3001', ...)
```

### Q3: TypeScript 编译错误

**错误**: `Cannot find module '@/types/socket'`

**解决**: 确保 `tsconfig.server.json` 正确配置了 include 路径：

```json
{
  "include": [
    "src/server/**/*",
    "src/types/**/*",
    ...
  ]
}
```

### Q4: 刷新页面后游戏丢失

**原因**: 单机模式下刷新会丢失状态

**解决**: 使用在线模式，支持断线重连

### Q5: 多人游戏时动作无法执行

**可能原因**:

1. 不是你的回合
2. 网络延迟
3. 服务端校验失败

**调试**: 打开浏览器控制台查看错误信息

---

## 📊 架构设计

### 核心设计原则

1. **服务端权威**：所有游戏状态变更在服务端执行和校验
2. **逻辑复用**：`GameActions` 和 `GameValidator` 纯函数设计，客户端/服务端共用
3. **动画分离**：客户端通过 `animationDiff` 检测状态变化，触发动画
4. **渐进式迁移**：单机模式和在线模式并存，无缝切换

### 数据流

```
客户端动作 ──▶ Socket.emit('game:action') ──▶ 服务端校验
                                              │
                                              ▼
                                         GameValidator
                                              │
                                              ▼
                                         GameActions
                                              │
                                              ▼
                                        更新房间状态
                                              │
                                              ▼
                                   Socket.broadcast('game:state_update')
                                              │
                                              ▼
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
                  客户端 A                                         客户端 B
                      │                                               │
                      ▼                                               ▼
              setGameState(新状态)                            setGameState(新状态)
                      │                                               │
                      ▼                                               ▼
              useLayoutEffect 检测变化                       useLayoutEffect 检测变化
                      │                                               │
                      ▼                                               ▼
              detectAnimationEvents                          detectAnimationEvents
                      │                                               │
                      ▼                                               ▼
                 触发动画队列                                    触发动画队列
```

---

## 🎯 后续优化建议

### 短期优化

- [ ] 添加聊天功能
- [ ] 添加观战模式
- [ ] 添加游戏历史记录
- [ ] 优化移动端体验

### 中期优化

- [ ] 实现匹配系统（随机匹配陌生玩家）
- [ ] 添加排行榜
- [ ] 集成 Redis 持久化游戏状态
- [ ] 实现房间列表功能

### 长期优化

- [ ] 用户账号系统（NextAuth.js）
- [ ] 数据库存储（Prisma + PostgreSQL）
- [ ] 战绩统计和数据分析
- [ ] AI 难度分级
- [ ] 多语言支持增强

---

## 📝 开发日志

### 2025-01-08: Phase 1 完成

- ✅ 创建 Socket 事件类型定义
- ✅ 实现服务端项目结构
- ✅ 实现 RoomManager 房间管理器
- ✅ 实现 GameServer 游戏逻辑处理器
- ✅ 配置服务端 package.json 和启动脚本
- ✅ 创建客户端 useSocket Hook
- ✅ 创建大厅页面（支持在线/单机双模式）
- ✅ 实现等待室组件
- ✅ 修改 Board.tsx 集成 Socket 通信
- ✅ 实现断线重连机制

### 技术亮点

1. **零破坏性迁移**：原有单机模式完整保留，新增在线模式
2. **完美的类型安全**：从客户端到服务端全程 TypeScript 类型推导
3. **动画系统无缝兼容**：完全保留原有的 AnimationStore 和动画效果
4. **服务端逻辑复用**：`engine/*` 纯函数设计，避免重复代码

---

## 💬 联系方式

如有问题或建议，欢迎提 Issue 或 PR！

---

**享受游戏！🎮✨**
