# CLAUDE.md

Ce fichier guide Claude Code (claude.ai/code) pour travailler sur Boom.

## Commandes

```bash
pnpm install        # installer les dépendances
pnpm dev            # lancer tous les serveurs de développement (serveur : http://localhost:3001, GET /health ; web : http://localhost:3000)
pnpm build          # construire tous les paquets et apps
pnpm test           # lancer tous les tests
pnpm biome:check    # vérifier le formatage et le lint (Biome)
pnpm check:styles   # règles de style du site
docker compose up -d --build   # tout le jeu en Docker (site :3000, serveur :3001) ; docker compose down pour arrêter
```

Ajouter ou retirer une dépendance : toujours `pnpm add` / `pnpm remove`, jamais d'édition manuelle.

## Contraintes globales

- Ne jamais écrire dans le projet de référence situé à `/Users/diegogomez/Documents/Dev/Skyoo` (lecture et copie seulement). Son nom ne doit apparaître nulle part dans le code de Boom.
- Conventions : pnpm + Turborepo + Biome + Vitest + lefthook.
- Web : aucun `style=` (ni `style={`), pas de Tailwind, pas de CSS-in-JS. CSS Modules + `app/styles/*.css`. Les états dynamiques passent par des classes ou des `data-*`. Seule exception, `style=` permis dans `components/og/*` et les routes `opengraph-image.tsx` / `icon.tsx` / `apple-icon.tsx` : ces fichiers produisent des PNG avec Satori (`ImageResponse`), qui ne lit que les styles en ligne, jamais le DOM du navigateur (exemption dans `scripts/check-styles.mjs`).
- Web : pas de `next/image` (utiliser `<img>`), pas de Radix (utiliser `<dialog>`), pas de `motion` (transitions et keyframes CSS).
- Icônes : `@getpapillon/papicons` uniquement.
- Langues : `fr` (par défaut), `en`, `es` et `it`, mêmes clés partout. Aucun texte visible en dur dans les composants.
- Exception : `app/manifest.ts` est en français seulement (un seul manifeste pour tout le site), et `app/not-found.tsx` (404 hors langue) est un texte nu bilingue.
- Ports : serveur 3001, web 3000. Variables : `PORT`, `WEB_ORIGIN` (serveur), `NEXT_PUBLIC_SERVER_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` (web).
- Déploiement : `Dockerfile` (cibles `server` et `web`), `compose.yml`, `.env.example`, `.github/workflows/ci.yml` (biome, styles, build, tests) et `DEPLOIEMENT.md` (Dokploy, DNS, SEO). L'image `web` doit démarrer avec `/app/apps/web` comme dossier courant (les images générées lisent les polices dans `node_modules/@fontsource`). Toute variable lue au build (`NEXT_PUBLIC_*`, `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `INDEXNOW_KEY`) doit figurer dans `env` de la tâche `build` de `turbo.json`, sinon Turborepo ne la transmet pas.
- Code de partie : 6 caractères de l'alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- Délais par défaut : bot 1500–2500 ms par action (tiré indépendamment de sa main), fenêtre de Contrordre 5 000 ms, choix du Tribut 15 000 ms, joueur absent remplacé après 60 000 ms, partie sans humain supprimée après 300 000 ms.
- Mettre à jour le plan à la fin de chaque tâche.
- Commits : messages conventionnels en anglais terminés, après une ligne vide, par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Dépôt GitHub : `diegomez-t/boom`. Publication prévue sur `boom.gomezdiego.dev`, avec l'accord de Diego.

## Règles du jeu

Voir `Boom — Règles du jeu.md` et `docs/superpowers/specs/2026-11-22-boom-design.md`.
