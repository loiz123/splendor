<div align="center">

# Splendor Online 🎴💎

**Real-time online multiplayer board game — Splendor, in your browser.**

[![Play Online](https://img.shields.io/badge/Play%20Online-play--splendor.vercel.app-blue?style=flat&logo=vercel)](https://play-splendor.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?style=flat&logo=socket.io)](https://socket.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat&logo=tailwindcss)](https://tailwindcss.com/)
[![Framer Motion](https://img.shields.io/badge/Framer%20Motion-0055FF?style=flat&logo=framer)](https://www.framer.com/motion/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat)](LICENSE)

[🎮 Play Online](https://play-splendor.vercel.app) · [✨ Features](#-features) · [📸 Screenshots](#-screenshots) · [🏗 Architecture](#-architecture) · [📖 Game Rules](#-game-rules)

</div>

---

## 📸 Screenshots

<p align="center">
  <img src="public/screenshots/lobby.png" alt="Game Lobby" width="30%" />
  &#160;&#160;
  <img src="public/screenshots/multiplayer.png" alt="Multiplayer Room" width="30%" />
  &#160;&#160;
  <img src="public/screenshots/game.png" alt="Game Board" width="30%" />
</p>

<p align="center">
  <em>Lobby · Multiplayer room · In-game board</em>
</p>


## 🎯 Features

- **🌐 Online Multiplayer** — Real-time 2–4 player matches via Socket.io with room codes for easy invites.
- **🤖 Offline vs AI** — Play against a simple but functional AI bot without setting up a server.
- **🎨 Smooth Animations** — Framer Motion-powered card hover effects, chip fly-ins, and seamless state transitions.
- **🌍 i18n Support** — Chinese (default) and English; easily extensible.

### Online Mode Highlights

| Feature | Description |
|---|---|
| Room System | Create a room and share the 4-digit code, or join by link |
| Ready States | All players ready before game starts |
| 30s Turn Timer | Auto-passes if you run out of time |
| Reconnect | Disconnect and come back — your game waits |
| End-game | Last round triggers when someone hits 15, highest score wins |

### Offline Mode Highlights

| Feature | Description |
|---|---|
| Human vs AI | Start a local game immediately |
| 2s AI "Thinking" | Simulated delay for natural feel |
| No Server Needed | Runs entirely in the browser |


## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Terminal 1: Start the Socket.io game server (port 3001)
pnpm server:dev

# Terminal 2: Start the Next.js client (port 3000)
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and choose **Online Mode** to play with friends, or **Offline Mode** to play against AI.

> **Note:** Online mode requires both the server and client running. Offline mode works with just `pnpm dev` and a single-player browser session.

### 🌐 Play Online

**No setup required — try the live demo:** [**play-splendor.vercel.app**](https://play-splendor.vercel.app)


## 🏗 Architecture

```
src/
├── app/[locale]/              # Next.js App Router pages
│   ├── page.tsx               # Lobby — create/join rooms
│   └── game/[id]/page.tsx     # Game page
├── components/game/           # UI components (Board, Card, Chip, AnimationPlayer, etc.)
├── engine/                    # Pure game logic — zero UI dependencies
│   ├── actions.ts             # Action execution (purchase, take chips, reserve, discard)
│   ├── validator.ts           # Action validation (canPurchaseCard, canTakeChips, etc.)
│   └── ai.ts                  # AI strategy (buy highest-scoring → take chips → reserve)
├── server/                    # Socket.io server (port 3001)
│   ├── index.ts               # Entry point, CORS, health check
│   ├── RoomManager.ts         # Room lifecycle (create, join, leave, reconnect)
│   └── GameServer.ts          # Game loop (validate, execute, broadcast, timers)
├── store/                     # Zustand state management
│   ├── useGameStore.ts        # Game state + player info
│   └── useAnimationStore.ts   # Animation queue + frozen slots for smooth transitions
├── types/                     # TypeScript type definitions
│   ├── game.ts                # DevelopmentCard, Noble, Player, GameState
│   ├── socket.ts              # Socket.io event types
│   └── animation.ts           # Animation event types
├── hooks/                     # Custom hooks (useSocket, etc.)
├── lib/                       # Utilities (socketManager, game data, mock data)
└── i18n/                      # next-intl config — zh (default) / en
```

### Data Flow

```
Player Action
    ↓
Client emits socket event (game:action)
    ↓
Server validates (GameValidator)
    ↓
Server executes (GameActions) → new GameState
    ↓
Server broadcasts game:state_update to room
    ↓
Client detects state diff (animationDiff) → queues animations
    ↓
React re-renders → Framer Motion plays transitions
```

### Game Engine

The engine is fully **immutable** — every action returns a new `GameState` via spread operators, making state transitions predictable and animation detection straightforward.

```typescript
// Core data model
type GemColor = 'diamond' | 'sapphire' | 'emerald' | 'ruby' | 'onyx' | 'gold';

interface DevelopmentCard {
  id: string;
  level: 1 | 2 | 3;
  score: number;
  gemType: Exclude<GemColor, 'gold'>;  // Permanent gem bonus
  cost: Partial<Record<GemColor, number>>;
}

interface Player {
  id: string;
  chips: Record<GemColor, number>;
  cards: DevelopmentCard[];
  reservedCards: DevelopmentCard[];
  nobles: Noble[];
  totalScore: number;
}
```


## 🎨 Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router) |
| **Language** | TypeScript (strict mode) |
| **Real-time** | Socket.io |
| **State** | Zustand |
| **Styling** | Tailwind CSS v4 |
| **Animation** | Framer Motion |
| **i18n** | next-intl (zh / en) |
| **Formatting** | Prettier |
| **Linting** | ESLint |


## 📖 Game Rules

Splendor is a chip-collecting and card-development game for 2–4 players:

1. **Take Chips** — Take 3 chips of different colors (1 each) or 2 chips of the same color (must have ≥4 in bank).
2. **Buy a Card** — Spend chips to purchase a Development Card, which gives you a permanent gem bonus and possibly victory points.
3. **Reserve a Card** — Hold a card for later (max 3 reserved). You also get 1 gold chip (wildcard) if available.
4. **Noble Visit** — After buying a card, if you meet a noble's requirements, you automatically receive their visit (and their points).

**Win condition:** First to **15 victory points** triggers the last round; after equal turns, the highest score wins. Tiebreaker: fewest cards wins.

**Rules implemented:**
- ✔ Score to win: 15 points
- ✔ Chip limit: max 10 (excess forces discard)
- ✔ Reserve limit: max 3 cards
- ✔ Gold chips as wildcard
- ✔ Last-round logic
- ✔ Noble auto-check after purchases


## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Install dependencies: `pnpm install`
4. Make your changes
5. Run formatting: `pnpm format`
6. Run linting: `pnpm lint`
7. Submit a pull request

**Check [open issues](https://github.com/k1nz/splendor/issues) for things to work on.** For new features, please open an issue first to discuss the design.


## 📄 License

[MIT](LICENSE) © k1nz


<div align="center">

---

**⭐ Star this repo if you find it interesting!**

Built with ❤️ using Next.js, TypeScript, and Socket.io.

</div>
