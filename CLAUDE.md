# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Web-based implementation of the **Splendor** board game, supporting both local play (vs AI) and online multiplayer via Socket.io. Built with Next.js 16, TypeScript, Tailwind CSS v4, and Framer Motion.

## Commands

- `pnpm dev` — Start Next.js dev server (client, port 3000)
- `pnpm server:dev` — Start Socket.io game server (port 3001)
- `pnpm build` — Production build
- `pnpm start` — Production start
- `pnpm lint` — ESLint
- `pnpm format` — Prettier write
- `pnpm format:check` — Prettier check

Run both `pnpm server:dev` and `pnpm dev` simultaneously for development (two terminals).

## Architecture

### Directory Structure

```
src/
├── app/[locale]/            # Next.js App Router pages
│   ├── page.tsx             # Lobby — create/join rooms
│   └── game/[id]/page.tsx   # Game page — Board + WaitingRoom
├── components/game/         # All game UI components
├── engine/                  # Pure game logic (no UI dependency)
│   ├── actions.ts           # GameActions: purchaseCard, takeChips, reserveCard, discardChips, passTurn
│   ├── validator.ts         # GameValidator: canPurchaseCard, canTakeChips, canReserveCard...
│   └── ai.ts                # SimpleAI: turn strategy for offline bot opponents
├── server/                  # Socket.io server (runs separately on port 3001)
│   ├── index.ts             # Server entry: socket event routing, CORS, HTTP health check
│   ├── RoomManager.ts       # Room lifecycle: create, join, leave, reconnect, ready states
│   └── GameServer.ts        # Game loop: validate actions, broadcast state, turn timers (30s auto-pass)
├── store/                   # Zustand state stores
│   ├── useGameStore.ts      # Current GameState + logged-in Player
│   └── useAnimationStore.ts # Animation queue + frozen-slots for seamless visual transitions
├── types/                   # TypeScript definitions
│   ├── game.ts              # DevelopmentCard, Noble, Player, GameState, GemColor
│   ├── socket.ts            # ClientToServerEvents, ServerToClientEvents, Room, RoomState, GameAction
│   └── animation.ts         # AnimationEvent types for state-diff animation
├── hooks/
│   └── useSocket.ts         # Socket.io client hook: connect, createRoom, joinRoom, sendAction, reconnect
├── lib/
│   ├── socketManager.ts     # Singleton Socket.io client manager (ref-counted)
│   ├── socketUrl.ts         # Resolves server URL from env or falls back to localhost:3001
│   ├── mockData.ts          # createInitialGameState — shuffles decks, initializes bank/board/nobles
│   └── gameData.ts          # Card and noble data definitions (30 L3, 30 L2, 40 L1, 10 nobles)
├── utils/
│   ├── animationDiff.ts     # Compares two GameStates to detect and emit AnimationEvents
│   └── username.ts          # Random Chinese adjective+noun username generation + localStorage persistence
├── i18n/                    # next-intl config (zh/en locales)
|── constants/
|   └── config.ts            # MAX_SCORE=15, TURN_TIME_LIMIT=30s
└── proxy.ts                 # next-intl middleware
```

### Game Engine

The engine (`src/engine/`) is pure logic with zero UI dependencies. All actions are static methods that take a `GameState` and return a **new** `GameState` (immutable pattern via spread operators):

1. `GameActions` — executes game actions and returns the next state
2. `GameValidator` — validates action legality before execution
3. `SimpleAI` — picks the best action for bot players (buy highest-score affordable card → take 3 different chips → take 2 same-color chips → reserve)

After each action, `nextTurn` is called: it advances `currentPlayerIndex`, triggers last-round logic when a player reaches 15+, and finishes the game when last round completes.

### Online Multiplayer Flow

1. Client emits `room:create` or `room:join` → `RoomManager` creates/joins a room
2. `RoomManager` is an in-memory store (Map-based, no Redis despite README mentioning it)
3. When all players ready, host sends `game:start_request` → `GameServer.startGame()` creates initial state via `createInitialGameState()`
4. Clients send `game:action` with a `GameAction` type → server validates + executes → broadcasts `game:state_update`
5. 30-second turn timer auto-fires `pass_turn`
6. On disconnect, player marked offline (room persists for reconnect); `reconnect` restores socket mapping

### Offline (Human vs AI) Flow

1. Lobby creates a `Player`, navigates to `/game/:id`
2. `GamePage` initializes `createInitialGameState([humanPlayer, AIBot])`
3. `useEffect` watches `currentPlayerIndex` — if AI's turn, runs `SimpleAI.getBestAction()` after a simulated thinking delay (`TIME_AI_THINKING = 2s`)
4. Human turn has a 30s auto-pass timer

### Animation System

The animation system prevents visual flickering during state transitions:

1. `Board.tsx` uses `useLayoutEffect` to run `detectAnimationEvents(prevState, nextState, myId)` **before** React paints
2. Detected events: chip_take, chip_discard, card_purchase (from board or reserved), card_reserve, noble_acquire
3. Before the diff triggers, the layout effect **freezes** affected slots (board card positions, noble slots, reserved card slots) by storing the pre-transition state in `useAnimationStore.frozenSlots`/`frozenNobles`/`frozenReserved`
4. Frozen slots display the old visual content until `AnimationPlayer` completes its Framer Motion animation
5. Frozen slots are released during cleanup

### Key Game Rules (implemented)

- **Score to win**: 15 points
- **Chip limit**: max 10 chips per player (excess forced discard)
- **Reserve limit**: max 3 reserved cards; reserving gives 1 gold if available
- **Chip taking**: either 3 different colors (1 each, must all be available) or 2 same color (bank must have ≥4)
- **Noble visit**: checked automatically after card purchase; at most 1 noble per turn
- **Last round**: triggered when a player hits ≥15; equal turns for all, then highest score wins (tiebreak: fewest cards)
- **Gold chips**: wildcard for any cost, cannot be taken directly

### UI Components (src/components/game/)

- **Board.tsx** — Main game panel: noble row, card tiers (3 levels × 4 cards), bank chips, player status bars
- **Card.tsx** — Development card with gem-specific styling; two sizes (sm for reserved, md for board)
- **Chip.tsx** — Gem token display with circular 3D style
- **ActionModal.tsx** — Purchase/reserve confirmation dialog
- **DiscardChipsModal.tsx** — Forced discard when exceeding 10 chips
- **AnimationPlayer.tsx** — Orchestrates Framer Motion animations for state transitions
- **WaitingRoom.tsx** — Pre-game lobby with ready states
- **Settlement.tsx** — End-game results
- **TurnTimer.tsx** — Countdown timer display
- **FlyingChip.tsx** — Chip fly-in animation component
- **ScoreCounter.tsx** — Player score display
- **CardPlaceholder.tsx** — Empty slot placeholder
- **GemCostText.tsx** — Inline gem cost indicator

### Styling

- Tailwind CSS v4 (PostCSS plugin)
- No CSS modules or styled-components — all styling inline via Tailwind
- Custom minification via TerserPlugin in production builds
- Responsive design with mobile-first breakpoints

### Internationalization

- `next-intl` with `zh` (default) and `en` locales
- Messages in `messages/{locale}.json`
- Middleware in `proxy.ts` routes based on locale
- Component texts use `useTranslations('Namespace')` pattern

## Environment

- `NEXT_PUBLIC_SOCKET_URL` — Socket.io server URL (defaults to http://localhost:3001)
- `NEXT_PUBLIC_SITE_URL` — Canonical site URL for metadata (defaults to splendor-game.vercel.app)
- `PORT` — Server port (defaults to 3001)
- `CLIENT_URL` — CORS allowed origins for Socket.io (defaults to all)
