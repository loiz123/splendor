# 🚀 Splendor 在线联机 - 快速开始

## 本地开发

### 1. 安装依赖

```bash
pnpm install
```

### 2. 启动服务

**需要开启两个终端：**

#### 终端 1 - 启动 Socket 服务器

```bash
pnpm server:dev
```

看到以下输出表示成功：

```
[Server] Socket.io server running on port 3001
[Server] Accepting connections from: http://localhost:3000
```

#### 终端 2 - 启动 Next.js 客户端

```bash
pnpm dev
```

### 3. 开始游戏

1. 打开浏览器访问 `http://localhost:3000`
2. 输入昵称
3. 选择游戏模式：
   - **🤖 单机模式**：与 AI 对战（无需服务器）
   - **🌐 在线模式**：多人联机对战

#### 在线模式操作

**创建房间**：

1. 选择玩家数量（2/3/4 人）
2. 点击「创建房间」
3. 复制房间代码分享给朋友

**加入房间**：

1. 输入房间代码
2. 点击「加入房间」

**开始游戏**：

- 房主在等待室点击「开始游戏」
- 至少需要 2 名玩家

---

## 项目结构

```
splendor/
├── src/
│   ├── server/           # Socket.io 服务端
│   │   ├── index.ts      # 服务器入口
│   │   ├── RoomManager.ts
│   │   └── GameServer.ts
│   ├── hooks/
│   │   └── useSocket.ts  # Socket 连接 Hook
│   ├── components/game/
│   │   ├── Board.tsx     # 游戏主面板（支持双模式）
│   │   └── WaitingRoom.tsx
│   └── engine/           # 游戏逻辑（客户端/服务端共用）
│       ├── actions.ts
│       └── validator.ts
├── docs/
│   └── ONLINE_MODE.md    # 详细文档
└── package.json
```

---

## 可用脚本

```bash
# 客户端（Next.js）
pnpm dev          # 开发模式
pnpm build        # 构建生产版本
pnpm start        # 启动生产服务器

# 服务端（Socket.io）
pnpm server:dev   # 开发模式（热重载）
pnpm server:build # 构建
pnpm server:start # 启动生产服务器
```

---

## 常见问题

### Q: "Cannot find module 'tsx'"

```bash
pnpm add -D tsx
```

### Q: 客户端无法连接服务器

1. 确认服务端已启动（端口 3001）
2. 检查浏览器控制台错误信息
3. 确认 `src/hooks/useSocket.ts` 中的 URL 正确

### Q: 刷新页面后游戏丢失

- 单机模式：会丢失状态（这是预期行为）
- 在线模式：支持断线重连，会自动恢复

---

## 下一步

- 📖 查看[完整文档](./docs/ONLINE_MODE.md)了解更多功能
- 🚀 了解如何[部署到生产环境](./docs/ONLINE_MODE.md#-生产环境部署)
- 🎯 查看[后续优化建议](./docs/ONLINE_MODE.md#-后续优化建议)

---

**祝游戏愉快！🎮✨**
