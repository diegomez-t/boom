# Boom

Jeu de cartes en ligne. Monorepo pnpm + Turborepo ; le moteur de règles vit dans `packages/engine` (`@boom/engine`), le protocole dans `packages/protocol` et le serveur (Hono + Socket.IO) dans `apps/server` (`@boom/server`).

## Prérequis

- Node.js 22 ou plus (`.nvmrc`)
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
