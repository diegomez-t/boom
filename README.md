# 💥 Boom

**English** · [Français](README.fr.md)

An elimination card game I invented, turned into an online multiplayer game for 2 to 10 players.
Every card, button and screen looks drawn with a pen, like an old engraving.

**[Play now → boom.gomezdiego.dev](https://boom.gomezdiego.dev)** · [Case study](https://gomezdiego.dev/en/boom)

![A game against three bots: the Stockpile, the Ash Heap and a hand of ink-drawn cards](docs/captures/partie.webp)

<sub>The interface is available in French, English, Spanish and Italian; this screenshot shows the French version.</sub>

## The game

Apprentice fireworks makers take turns drawing from a Stockpile where Mega Bangers are hidden. Draw one without a way
to defuse it and you are out: the last player standing wins. The box holds 120 cards of 13 kinds, and the number in play
depends on the number of players. There are combinations (Pair, Three of a Kind) and cards played out of turn, such as
Cancel, which stops another player's card within a few seconds.

The full rulebook (in French) is in [`Boom — Règles du jeu.md`](<Boom — Règles du jeu.md>).

## Engineering highlights

- **Pure rules engine.** `packages/engine` has no network or browser code and takes injectable randomness, so games are
  deterministic in tests. It produces a different view for each player: their own hand, and only the card count of
  the others.
- **Authoritative real-time server.** Hono + Socket.IO. The hard part is concurrency: several players can react at the
  same time during a counter window, or act during someone else's turn. Private games by code, a public lobby,
  reconnection, and absent players replaced by a bot.
- **Hidden information stays on the server.** Each client only receives what that player may see. Every play opens a
  counter window for all opponents, whatever they hold: 5 seconds at most, restarted by each Cancel and closed early once
  everyone passes. Bot delays never depend on their hand.
- **A bot that plays fair.** It only sees what a player sees, estimates the risk of drawing a Mega Banger, acts on the
  cards it has just peeked at and saves its dodges for the right moment.
- **Shared, typed protocol.** `packages/protocol` holds the Zod schemas and typed Socket.IO events used by both the
  server and the site.
- **Hand-made design system.** CSS Modules with no UI library, light and dark themes, and 17 card illustrations drawn
  in SVG directly in the code (no image files), driven by CSS variables.
- **Production-ready.** Four languages, installable PWA with offline solo play, Docker images, CI on every pull request
  (Biome, style rules, build, tests) and continuous deployment with Dokploy on my own server.

## Structure

```
packages/
  engine/     @boom/engine: pure rules engine, per-player views, bot (+ Vitest tests)
  protocol/   @boom/protocol: Zod schemas, typed Socket.IO events, shared identifiers
apps/
  server/     @boom/server: Hono + Socket.IO (games, lobby, reaction windows, bots, absences, timers)
  web/        Next.js 16 + CSS Modules: game table, SVG illustrations, animations, i18n, SEO, PWA
docs/
  superpowers/  Design spec and step-by-step implementation plans written with AI coding agents
```

## Getting started

Requirements: Node.js 24 (`.nvmrc`, the version used by CI and the Docker images; 22.13 is the minimum for pnpm 11.11),
pnpm 11.

```bash
pnpm install        # install dependencies
pnpm dev            # game server (port 3001, GET /health) and site (port 3000)
pnpm build          # build every package
pnpm test           # run the tests
pnpm biome:check    # formatting and lint
pnpm check:styles   # site style rules (no style=, CSS Modules only)
```

The site reaches the game server at `NEXT_PUBLIC_SERVER_URL` (default `http://localhost:3001`).

### With Docker

```bash
cp .env.example .env
docker compose up -d --build   # site http://localhost:3000, server http://localhost:3001
docker compose down
```

The variables are described in `.env.example`; the `NEXT_PUBLIC_*` ones are baked into the `web` image at build time.
Deployment, DNS, SEO and troubleshooting: [DEPLOIEMENT.md](DEPLOIEMENT.md) (in French).

## Credits and licence

Profile faces: [DiceBear](https://www.dicebear.com), Notionists style by
[Zoish](https://heyzoish.gumroad.com/l/notionists) (CC0 1.0). Typefaces: IM Fell English (OFL). Icons: Papicons.

Game rules, card illustrations and code © Diego Gomez, all rights reserved; see [LICENSE](LICENSE). Third-party items keep
their own licences.
