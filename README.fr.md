# Boom

[English](README.md) · **Français**

Jeu de cartes en ligne. Monorepo pnpm + Turborepo ; le moteur de règles vit dans `packages/engine` (`@boom/engine`), le protocole dans `packages/protocol` et le serveur (Hono + Socket.IO) dans `apps/server` (`@boom/server`).

## Prérequis

- Node.js 24 (`.nvmrc`, version de la CI et des images Docker ; 22.13 au minimum pour pnpm 11.11)
- pnpm 11

## Commandes

```bash
pnpm install        # installer les dépendances
pnpm dev            # lancer serveur (port 3001, GET /health) et site (port 3000)
pnpm build          # construire tous les paquets
pnpm test           # lancer les tests
pnpm biome:check    # formatage et lint
pnpm check:styles   # règles de style du site (pas de style=, CSS Modules seulement)
```

`PORT` ne règle que le serveur (3001 par défaut) : le site est lancé avec `next dev --port 3000`, donc `pnpm dev` garde le site sur le port 3000 même quand `PORT` est défini. Le site joint le serveur à l'adresse `NEXT_PUBLIC_SERVER_URL` (par défaut `http://localhost:3001`).

Les règles sont décrites dans `Boom — Règles du jeu.md`.

## Publication

Le jeu est prévu sur https://boom.gomezdiego.dev, déployé par Dokploy sur le serveur perso : deux apps (site et serveur de jeu) construites avec le `Dockerfile` (cibles `web` et `server`), et la CI GitHub (`.github/workflows/ci.yml`) sur chaque PR. Configuration, DNS, référencement et dépannage : [DEPLOIEMENT.md](DEPLOIEMENT.md).

## Docker

```bash
cp .env.example .env
docker compose up -d --build   # site http://localhost:3000, serveur http://localhost:3001
docker compose down
```

Les variables sont décrites dans `.env.example` ; les `NEXT_PUBLIC_*` sont figées au build de l'image `web`.
