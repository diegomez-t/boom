# Boom

Jeu de cartes en ligne. Monorepo pnpm + Turborepo ; le moteur de règles vit dans `packages/engine` (`@boom/engine`).

## Prérequis

- Node.js 22 ou plus (`.nvmrc`)
- pnpm 11

## Commandes

```bash
pnpm install        # installer les dépendances
pnpm build          # construire tous les paquets
pnpm test           # lancer les tests
pnpm biome:check    # formatage et lint
```

Les règles sont décrites dans `Boom — Règles du jeu.md`.
