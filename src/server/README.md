# Splendor Socket.io Server

## 架构

前端（Next.js）和后端（Socket.IO）分开部署：

| 部分 | 平台    | 说明                   |
| ---- | ------- | ---------------------- |
| 前端 | Vercel  | Next.js SSR + 静态资源 |
| 后端 | Railway | Socket.IO 长连接服务   |

## 本地开发

```bash
# 终端 1：启动 Next.js 前端
pnpm dev

# 终端 2：启动 Socket.IO 后端
pnpm server:dev
```

本地开发时无需配置环境变量，前端会自动连接 `localhost:3001`。

## 生产部署

### 方案 A：部署到 Render（推荐）

1. 在 [Render](https://render.com) 创建新项目，关联 Git 仓库
2. Render 会自动检测项目根目录的 `Dockerfile` 并构建
3. 在 Render 控制台设置环境变量：

```
CLIENT_URL=https://your-domain.vercel.app
```

> `PORT` 由 Render 自动注入，无需手动设置。
> 健康检查路径已在服务端实现（`/health`），Dockerfile 已配置 HEALTHCHECK。

4. 部署完成后，记录 Render 分配的域名（如 `https://splendor-server.onrender.com`）

### 方案 B：部署到 Railway

1. 在 [Railway](https://railway.com) 创建新项目，关联 Git 仓库
2. Railway 会自动读取项目根目录的 `railway.json` 配置
3. 在 Railway 控制台设置环境变量：

```
CLIENT_URL=https://your-domain.vercel.app
```

> `PORT` 由 Railway 自动注入，无需手动设置。

4. 部署完成后，记录 Railway 分配的域名（如 `https://xxx.up.railway.app`）

### 2. 前端部署到 Vercel

1. 在 [Vercel](https://vercel.com) 导入同一个 Git 仓库
2. Framework Preset 选择 **Next.js**（通常会自动识别）
3. 在 Vercel 控制台 → Settings → Environment Variables 中添加：

```
NEXT_PUBLIC_SOCKET_URL=https://splendor-server.onrender.com
NEXT_PUBLIC_SITE_URL=https://your-domain.vercel.app
```

4. 部署即可

### 部署顺序

**先部署后端（Render / Railway）** → 拿到域名 → **再部署 / 更新 Vercel 前端环境变量**

## 环境变量说明

| 变量                     | 端                      | 必填     | 说明                                         |
| ------------------------ | ----------------------- | -------- | -------------------------------------------- |
| `NEXT_PUBLIC_SOCKET_URL` | 前端 (Vercel)           | 生产必填 | Socket 服务器地址，本地开发可不填            |
| `NEXT_PUBLIC_SITE_URL`   | 前端 (Vercel)           | 可选     | 站点地址，用于 SEO                           |
| `CLIENT_URL`             | 后端 (Render / Railway) | 推荐     | 允许的前端域名（CORS），不设置则允许所有来源 |
| `PORT`                   | 后端 (Render / Railway) | —        | 平台自动注入（默认 3001）                    |

## 代码结构

- `index.ts` — Socket.IO 服务器入口，处理连接和事件路由
- `RoomManager.ts` — 房间管理器，处理房间创建、加入、离开等
- `GameServer.ts` — 游戏逻辑处理器，调用 `engine/*` 中的纯函数
- `../types/socket.ts` — Socket 事件类型定义

## Socket 事件

### 客户端 → 服务端

- `room:create` — 创建房间
- `room:join` — 加入房间
- `room:leave` — 离开房间
- `room:reconnect` — 断线重连
- `room:change_name` — 修改用户名
- `room:toggle_ready` — 切换准备状态
- `game:start_request` — 开始游戏
- `game:action` — 执行游戏动作

### 服务端 → 客户端

- `room:created` — 房间已创建
- `room:joined` — 已加入房间
- `room:updated` — 房间状态更新
- `room:player_joined` — 新玩家加入
- `room:player_left` — 玩家离开
- `room:player_name_changed` — 玩家改名
- `room:error` — 房间错误
- `game:start` — 游戏开始
- `game:state_update` — 游戏状态更新
- `game:end` — 游戏结束
- `game:action_rejected` — 动作被拒绝
