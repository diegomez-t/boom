# Boom — Plan 1 : socle et moteur de règles

> **Pour les agents :** sous-skill requise : superpowers:subagent-driven-development (recommandée) ou superpowers:executing-plans, pour exécuter ce plan tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`) pour le suivi.

**Objectif :** créer le monorepo Boom et le paquet `@boom/engine`, qui applique toutes les règles de Boom (mise en place, tours, cartes, Contrordre, combinaisons, élimination), produit une vue différente pour chaque joueur, et contient un bot capable de finir des parties de 2 à 10 joueurs.

**Architecture :** monorepo pnpm + Turborepo copié de la racine de Skyoo. `@boom/engine` est un moteur synchrone et pur : le hasard (`Rng`) et l'heure (`Clock`) sont injectés, les échéances (fenêtre de Contrordre, Tribut, placement du Méga-Pétard) sont des données que le serveur ou la connexion locale feront expirer en appelant `game.expire()`. Le bot ne reçoit que la vue de son joueur.

**Stack :** TypeScript 5.9 (`NodeNext`, `strict`), pnpm 11, Turbo 2, Biome 2.3, Vitest 5, lefthook.

**Spec :** `docs/superpowers/specs/2026-11-22-boom-design.md` (règles : `Boom — Règles du jeu.md`, qui fait foi).

**Série de plans :** ce plan est le premier de quatre. Chacun livre un logiciel testable :
1. **Socle et moteur** (ce plan).
2. Protocole et serveur temps réel : `@boom/protocol`, `@boom/server` (salons, vues par joueur, pilote des bots et des échéances à plusieurs joueurs).
3. Site web jouable : copie de la coque web de Skyoo, système visuel « encre », illustrations, écran de jeu, connexions locale et en ligne.
4. Pages du site, traductions, avatars, PWA/SEO, fichiers de déploiement.

## Contraintes globales

- Skyoo (`/Users/diegogomez/Documents/Dev/Skyoo`) est **en lecture seule** : on lit et on copie, on n'y écrit jamais. Le mot « Skyoo » n'apparaît nulle part dans Boom (`grep -ri skyoo . --exclude-dir=node_modules --exclude-dir=.git` vide, hors `docs/`).
- Tout se passe dans `/Users/diegogomez/Documents/Dev/boom`. Remote : `diegomez-t/boom`.
- Premier commit sur `main` : règles, image, spec, plan, `.gitignore`. Ensuite, travail sur la branche `feat/engine`.
- Dépendances : toujours `pnpm add` / `pnpm remove`, jamais d'édition manuelle des `dependencies`.
- Le moteur n'importe rien de Node ni du navigateur (pas de `crypto`, pas de `Date.now()` ni de `Math.random()` en dehors des valeurs par défaut injectées).
- Délais du moteur : fenêtre de Contrordre **3 000 ms**, choix du Tribut **15 000 ms**, placement du Méga-Pétard : `turnDuration` s'il y en a un, sinon **30 000 ms**.
- Joueurs : **2 à 10** ; `maxPlayers` par défaut **6** ; `turnDuration` ∈ {0, 15, 30, 60}, défaut **30** ; une partie `public` ne peut pas avoir `turnDuration = 0` (ramené à 30).
- Commits : messages conventionnels terminés, après une ligne vide, par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Écarts et précisions par rapport aux règles papier

Elles viennent de la spec (section 4) et des réponses de Diego ; chaque point a son test.
- Premier joueur tiré au hasard (via `Rng`).
- Le Coupe-Mèche est joué automatiquement quand on pioche un Méga-Pétard.
- Le Coupe-Mèche n'entre **jamais** dans une combinaison ; toutes les autres cartes peuvent en former, Contrordre compris.
- Un joueur éliminé perd ses tours dus ; le suivant joue un tour normal.
- Fenêtre de Contrordre : tous les joueurs en jeu sauf l'auteur de la carte visée ; elle se ferme quand tous ont passé ou à l'échéance.
- Contrordre seul, joué hors fenêtre : refusé (`nothing-to-counter`).
- Colis Piégé, Tribut, Paire, Brelan visent un **autre** joueur encore en jeu.
- Un joueur qui quitte une partie en cours est éliminé (sa main va au Tas de cendres), sans Méga-Pétard.

## Points d'attention en revue

1. **Un joueur quitte la partie alors qu'il est attendu** (joueur actif, cible d'un Tribut, éligible dans une fenêtre, en train de placer un Méga-Pétard) : la partie continue sans lui. Test : tâche 8, `removing a player who is awaited keeps the game going`.
2. **Action en retard ou en double** (un « laisser passer » après la fermeture de la fenêtre, `expire()` appelé deux fois ou trop tôt) : refusée avec une erreur, état inchangé. Tests : tâche 5, `rejects a pass after the window closed` et `expire before the deadline throws`.
3. **Réserve presque vide** : Longue-Vue et Main Habile avec moins de 3 cartes, Fond de Caisse avec 1 carte, position de placement hors limites. Tests : tâche 6, `peeks fewer than 3 cards` ; tâche 4, `rejects a position outside the reserve`.
4. **Partie solo restaurée avec une échéance déjà passée** : `fromState` puis `expire()` résout l'action en attente. Test : tâche 8, `a restored game can expire a stale deadline`.
5. **Même carte envoyée deux fois dans une combinaison** (`["c1","c1"]`) : refusée. Test : tâche 7, `rejects a combination that repeats a card id`.

---

### Tâche 1 : Monorepo et paquet `@boom/engine` vide

**Fichiers :**
- Copier depuis Skyoo puis adapter : `package.json` (nom `boom`, script `indexnow` retiré), `pnpm-workspace.yaml`, `turbo.json`, `biome.json`, `tsconfig.base.json`, `lefthook.yml` (sans la commande `styles` tant que le web n'existe pas), `.nvmrc`
- Modifier : `.gitignore` (ajouter `dist/`, `.turbo/`, `tests/coverage/`, `.env`)
- Créer : `packages/engine/package.json` (copie de celui de Skyoo, nom `@boom/engine`), `packages/engine/tsconfig.json`, `packages/engine/vitest.config.ts` (copie, seuils 90 %, `src/bot/**` exclu de la couverture), `packages/engine/src/index.ts`, `packages/engine/src/__tests__/smoke.test.ts`
- Créer : `CLAUDE.md` (contraintes de la spec section 2, commandes, délais, « ne jamais écrire dans Skyoo »), `README.md` (présentation courte, prérequis, commandes)

**Interfaces :**
- Produit : `pnpm test`, `pnpm build`, `pnpm biome:check` à la racine ; `@boom/engine` exporté depuis `dist/src/index.js`.

- [ ] **Étape 1 :** commit initial sur `main` des fichiers déjà présents (règles, image, `docs/`, `.gitignore`), puis `git switch -c feat/engine`.
- [ ] **Étape 2 :** copier et adapter les fichiers racine, créer le paquet. `smoke.test.ts` : `expect(true).toBe(true)`.
- [ ] **Étape 3 :** `pnpm install && pnpm test` → 1 test passe ; `pnpm biome:check` → aucune erreur.
- [ ] **Étape 4 :** commit `chore: monorepo and empty engine package`.

---

### Tâche 2 : Cartes, paquet et hasard

**Fichiers :**
- Créer : `packages/engine/src/cards.ts`, `packages/engine/src/deck.ts`, `packages/engine/src/rng.ts`, `packages/engine/src/constants.ts`
- Test : `packages/engine/src/__tests__/deck.test.ts`, `packages/engine/src/__tests__/rng.test.ts`

**Interfaces :**
- Produit (`cards.ts`) :
  ```ts
  export const CAMELOTES = ["boulon-rouille", "bobine-de-fil", "allumette-mouillee", "bout-de-ficelle", "vieux-ressort"] as const
  export type CameloteKind = (typeof CAMELOTES)[number]
  export type CardKind =
    | "mega-petard" | "coupe-meche" | "patate-chaude" | "colis-piege" | "planque"
    | "longue-vue" | "main-habile" | "grand-chambard" | "fond-de-caisse" | "tribut"
    | "contrordre" | CameloteKind | "fourre-tout"
  export type Card = { id: string; kind: CardKind; spark: boolean }
  export type CardFamily = "danger" | "salut" | "esquive" | "reserve" | "vol" | "annulation" | "camelote"
  export const CARD_FAMILY: Record<CardKind, CardFamily>
  export function isCamelote(kind: CardKind): kind is CameloteKind
  ```
- Produit (`deck.ts`) :
  ```ts
  export const COMPOSITION: Record<Exclude<CardKind, "mega-petard">, { spark: number; plain: number }>
  export function buildSeries(playerCount: number): Card[]   // ids "c1"… dans un ordre fixe
  export function megaPetards(playerCount: number): Card[]   // ids "m1"…"m{n-1}", spark: false
  ```
- Produit (`rng.ts`) : `export type Rng = () => number`, `export type Clock = () => number`, `export function shuffle<T>(items: readonly T[], rng: Rng): T[]` (Fisher-Yates, ne modifie pas l'entrée), `export function pickIndex(length: number, rng: Rng): number`.
- Produit (`constants.ts`) : `GAME_STATUS = { LOBBY: "lobby", PLAYING: "playing", FINISHED: "finished" } as const`, `type GameStatus`, `COUNTER_WINDOW_MS = 3000`, `TRIBUTE_MS = 15000`, `DEFUSE_FALLBACK_MS = 30000`, `HAND_DEAL = 7`, `MIN_PLAYERS = 2`, `MAX_PLAYERS = 10`, `DEFAULT_MAX_PLAYERS = 6`, `DEFAULT_TURN_DURATION = 30`, `LOG_LIMIT = 50`.

`COMPOSITION` reprend exactement le tableau de la section 2 des règles ; chaque Camelote vaut `{ spark: 3, plain: 4 }`. Familles : voir spec 6.2.

- [ ] **Étape 1 : tests qui échouent** (`deck.test.ts`)
  - `buildSeries sizes`: `buildSeries(2).length === 44`, `buildSeries(3).length === 44`, `buildSeries(4..7).length === 67`, `buildSeries(8..10).length === 111`.
  - `spark series only for 2-3 players`: toutes les cartes de `buildSeries(3)` ont `spark: true` ; aucune de `buildSeries(5)` ; `buildSeries(9)` en a 44 avec `spark: true`.
  - `composition per kind`: dans `buildSeries(10)`, 10 `coupe-meche`, 5 `patate-chaude`, 5 `colis-piege`, 10 `planque`, 6 `longue-vue`, 6 `main-habile`, 6 `grand-chambard`, 7 `fond-de-caisse`, 6 `tribut`, 9 `contrordre`, 7 de chaque Camelote, 6 `fourre-tout`, 0 `mega-petard`.
  - `mega petards are players minus one`: `megaPetards(2).length === 1`, `megaPetards(10).length === 9`.
  - `ids are unique`: `new Set(buildSeries(10).map(c => c.id)).size === 111`.
  - `rng.test.ts` : `shuffle` garde les mêmes éléments, ne modifie pas l'entrée, et avec un `Rng` fixe (`() => 0`) donne toujours le même ordre ; `pickIndex(5, () => 0.99) === 4`.
- [ ] **Étape 2 :** `pnpm --filter @boom/engine exec vitest run src/__tests__/deck.test.ts src/__tests__/rng.test.ts` → échec (modules absents).
- [ ] **Étape 3 :** implémenter `cards.ts`, `deck.ts`, `rng.ts`, `constants.ts` ; exporter depuis `index.ts`.
- [ ] **Étape 4 :** relancer → succès.
- [ ] **Étape 5 :** commit `feat(engine): cards, deck composition and injectable randomness`.

---

### Tâche 3 : Joueurs, réglages, salon et mise en place

**Fichiers :**
- Créer : `packages/engine/src/GameError.ts`, `packages/engine/src/Settings.ts`, `packages/engine/src/Player.ts`, `packages/engine/src/Game.ts`, `packages/engine/src/setup.ts`, `packages/engine/src/types.ts`
- Créer : `packages/engine/src/__tests__/helpers.ts`
- Test : `packages/engine/src/__tests__/settings.test.ts`, `packages/engine/src/__tests__/lobby.test.ts`, `packages/engine/src/__tests__/setup.test.ts`

**Interfaces :**
- Produit (`GameError.ts`) : `class GameError extends Error { readonly code: GameErrorCode }` avec
  `GameErrorCode = "game-full" | "game-started" | "not-playing" | "not-your-turn" | "invalid-turn-state" | "too-few-players" | "too-many-players" | "player-not-found" | "card-not-in-hand" | "invalid-combination" | "invalid-target" | "nothing-to-counter" | "not-eligible" | "invalid-position" | "invalid-order" | "deadline-not-reached"`.
- Produit (`Settings.ts`) : `type Visibility = "private" | "public"`, `type TurnDuration = 0 | 15 | 30 | 60`, `type SettingsState = { visibility: Visibility; turnDuration: TurnDuration; maxPlayers: number }`, `type SettingsUpdate = Partial<SettingsState>`, `class Settings { static fromState(s): Settings; update(u: SettingsUpdate): void; toJson(): SettingsState }`. `update` borne `maxPlayers` à 2–10 et ramène `turnDuration` à 30 si `visibility === "public"` et `turnDuration === 0`.
- Produit (`Player.ts`) : `class Player { id; name; avatar; isBot; isAway; hand: Card[]; eliminated: boolean; constructor(p: { id: string; name: string; avatar: string; isBot: boolean }) }` + `toState()` / `static fromState()`.
- Produit (`Game.ts`, surface de salon reprise de Skyoo pour que le serveur et le web copiés s'y branchent) :
  ```ts
  type GameDeps = { rng?: Rng; clock?: Clock }
  class Game {
    constructor(p: { code: string; hostId: string; settings?: Settings } & GameDeps)
    static fromState(state: GameState, deps?: GameDeps): Game
    readonly code: string; status: GameStatus; hostId: string; players: Player[]; settings: Settings
    addPlayer(player: Player): void        // game-full, game-started
    removePlayer(playerId: string): void   // salon : retire ; en jeu : voir tâche 8 ; transfère l'hôte
    setAway(playerId: string, away: boolean): void
    updateSettings(update: SettingsUpdate): void   // en salon seulement
    start(): void                           // too-few-players / too-many-players, puis mise en place
    backToLobby(): void                     // après une partie finie : mains, réserve, cendres vidées
    getPlayerById(id: string): Player | undefined
    isHost(id: string): boolean; isFull(): boolean; isInLobby(): boolean; isPlaying(): boolean; isFinished(): boolean
    toState(): GameState
  }
  ```
- Produit (`setup.ts`) : `setUpTable(playerCount: number, rng: Rng): { hands: Card[][]; reserve: Card[] }`, en suivant à la lettre les étapes 1 à 6 de la section 3 des règles (Coupe-Mèche distribués avant les 7 cartes, Méga-Pétards ajoutés après la distribution). `reserve[0]` est le dessus.
- Produit (`types.ts`) : `GameState` (sérialisable en JSON : statut, joueurs, `currentPlayerId`, `turnsOwed`, `turnNumber`, `reserve`, `ashes`, `pending`, `log`, `logSeq`, `peeks`, `eliminationOrder`, `winnerId`, `megaTotal`). Les champs utilisés par les tâches suivantes y sont ajoutés au fil de l'eau.
- Produit (`helpers.ts`, pour tous les tests suivants) :
  ```ts
  type Rig = { players: number; hands: Record<string, CardKind[]>; reserve: CardKind[]; current?: string; turnsOwed?: number; turnDuration?: TurnDuration }
  function rigGame(r: Rig): { game: Game; clock: { now: number; advance(ms: number): void } }
  ```
  Les joueurs s'appellent `"p1"`…`"pN"` (ordre horaire), `p1` est l'hôte et joue par défaut ; `rng` est fixe (`() => 0`) ; les cartes reçoivent des ids `"<kind>-<n>"` (ex. `"planque-1"`) pour que les tests les désignent ; `reserve[0]` est le dessus.

- [ ] **Étape 1 : tests qui échouent**
  - `settings.test.ts` : défauts `{ visibility: "private", turnDuration: 30, maxPlayers: 6 }` ; `update({ maxPlayers: 12 })` → 10 ; `update({ maxPlayers: 1 })` → 2 ; `update({ visibility: "public", turnDuration: 0 })` → `turnDuration === 30` ; `update({ turnDuration: 0 })` en privé → 0.
  - `lobby.test.ts` : `addPlayer` au-delà de `maxPlayers` → `game-full` ; après `start()` → `game-started` ; `start()` à 1 joueur → `too-few-players` ; `removePlayer(host)` en salon transfère l'hôte au joueur suivant ; `updateSettings` après `start()` → `game-started` ; `backToLobby()` après une partie finie remet `status === "lobby"` et vide les mains.
  - `setup.test.ts` : pour n = 2…10, après `start()` : `reserve.length` vaut respectivement **29, 22, 38, 31, 24, 17, 54, 47, 40** ; chaque joueur a 8 cartes dont au moins un `coupe-meche` ; aucun `mega-petard` en main ; la réserve contient `n − 1` Méga-Pétards ; `turnsOwed === 1` ; `currentPlayerId` est celui que désigne `pickIndex(n, rng)`.
- [ ] **Étape 2 :** lancer ces trois fichiers → échec.
- [ ] **Étape 3 :** implémenter `GameError`, `Settings`, `Player`, `setup.ts`, la surface de salon de `Game`, `toState`/`fromState`, puis `helpers.ts`.
- [ ] **Étape 4 :** relancer → succès.
- [ ] **Étape 5 :** commit `feat(engine): settings, players, lobby and table setup`.

---

### Tâche 4 : Pioche, Méga-Pétard, élimination, fin de partie

**Fichiers :**
- Créer : `packages/engine/src/turn.ts`, `packages/engine/src/actions.ts`, `packages/engine/src/pending.ts`
- Modifier : `packages/engine/src/Game.ts` (méthodes `apply`, `expire`, `getPlayersToAct`)
- Test : `packages/engine/src/__tests__/turn.test.ts`

**Interfaces :**
- Produit (`actions.ts`) :
  ```ts
  type GameAction =
    | { type: "play"; cardIds: string[]; targetId?: string; named?: CardKind }
    | { type: "draw" }
    | { type: "counter"; cardId: string }
    | { type: "pass" }
    | { type: "give"; cardId: string }
    | { type: "place"; position: number }   // 0 = dessus de la Réserve, reserve.length = dessous
    | { type: "reorder"; order: string[] }  // ids, du dessus vers le bas
  ```
- Produit (`pending.ts`) :
  ```ts
  type PlayEffect = Exclude<CardKind, "mega-petard" | "coupe-meche" | CameloteKind | "fourre-tout"> | "pair" | "brelan"
  type Play = { by: string; cardIds: string[]; kinds: CardKind[]; effect: PlayEffect; targetId?: string; named?: CardKind }
  type Pending =
    | { type: "counter-window"; play: Play; counters: string[]; eligible: string[]; passed: string[]; endsAt: number }
    | { type: "tribute"; from: string; to: string; endsAt: number }
    | { type: "defuse"; playerId: string; endsAt: number }
    | { type: "reorder"; playerId: string; cardIds: string[] }
  ```
- Produit (`Game.ts`) : `apply(playerId: string, action: GameAction): void`, `expire(): void` (résout l'action en attente dont `endsAt <= clock()`, sinon `deadline-not-reached` ; sans action en attente datée → `invalid-turn-state`), `getPlayersToAct(): string[]`, champs `currentPlayerId`, `turnsOwed`, `turnNumber` (incrémenté à chaque nouveau tour, y compris un 2e tour dû), `pending: Pending | null`, `winnerId`, `eliminationOrder`.
- Produit (`turn.ts`) : `drawCard(game, from: "top" | "bottom")`, `endTurn(game)`, `eliminate(game, playerId, reason: "exploded" | "left")`, `passTurnTo(game, playerId, owed: number)`.

Règles à appliquer (sections 4, 5 et 10 des règles) :
- `draw` : seulement le joueur actif, sans action en attente. Carte ordinaire → en main, `endTurn`.
- Méga-Pétard pioché : si le joueur a un `coupe-meche`, celui-ci va au Tas de cendres, puis `pending = { type: "defuse", endsAt: now + (turnDuration > 0 ? turnDuration * 1000 : DEFUSE_FALLBACK_MS) }`. `place` remet le Méga-Pétard à l'index donné, puis `endTurn`. À l'expiration, position tirée par `pickIndex(reserve.length + 1, rng)`.
- Sans Coupe-Mèche : main + Méga-Pétard au Tas de cendres, joueur éliminé, ses tours dus perdus ; s'il reste un seul joueur, `status = "finished"` et `winnerId` ; sinon le joueur suivant en jeu (sens horaire) joue avec `turnsOwed = 1`.
- `endTurn` : `turnsOwed -= 1` ; s'il reste des tours, le même joueur rejoue (nouveau `turnNumber`) ; sinon le joueur suivant en jeu, `turnsOwed = 1`.
- `getPlayersToAct()` : fenêtre → `eligible` moins `passed` ; Tribut → `[from]` ; placement ou réordonnancement → `[playerId]` ; sinon `[currentPlayerId]` en jeu, `[]` hors jeu.

- [ ] **Étape 1 : tests qui échouent** (`turn.test.ts`, avec `rigGame`)
  - `drawing a safe card ends the turn`: p1 pioche une `planque` → main +1, `currentPlayerId === "p2"`, `turnNumber` +1.
  - `draw out of turn throws`: `apply("p2", { type: "draw" })` → `not-your-turn`.
  - `defuse with a coupe-meche`: p1 a un `coupe-meche`, réserve `["mega-petard", "planque", "tribut"]` → après `draw`, le Coupe-Mèche est au Tas de cendres, `pending.type === "defuse"`, `getPlayersToAct()` = `["p1"]` ; `place { position: 2 }` → réserve `["planque", "tribut", "mega-petard"]`, tour à p2.
  - `rejects a position outside the reserve`: `place { position: 4 }` avec 3 cartes en réserve → `invalid-position`.
  - `defuse expiry places at random`: avance l'horloge de 30 000 ms (`turnDuration: 0`), `expire()` → Méga-Pétard replacé, tour à p2.
  - `explodes without a coupe-meche`: p2 n'a pas de Coupe-Mèche → éliminé, sa main et le Méga-Pétard au Tas de cendres, `eliminationOrder` = `["p2"]`.
  - `last survivor wins`: à 2 joueurs, l'explosion de p1 → `status === "finished"`, `winnerId === "p2"`.
  - `owed turns are lost on elimination`: 3 joueurs, p2 a `turnsOwed: 2` et explose au premier → `currentPlayerId === "p3"`, `turnsOwed === 1`.
  - `second owed turn after a defuse`: p1 a `turnsOwed: 2`, désamorce au premier tour → p1 rejoue (`turnsOwed === 1`) (cas particulier n°1 de la section 10).
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter `actions.ts`, `pending.ts`, `turn.ts`, et le cœur de `apply` / `expire` / `getPlayersToAct`.
- [ ] **Étape 4 :** relancer → succès.
- [ ] **Étape 5 :** commit `feat(engine): draw, defuse, elimination and game end`.

---

### Tâche 5 : Jouer une carte et fenêtre de Contrordre

**Fichiers :**
- Créer : `packages/engine/src/play.ts`, `packages/engine/src/counter.ts`
- Modifier : `packages/engine/src/Game.ts`
- Test : `packages/engine/src/__tests__/counter.test.ts`

**Interfaces :**
- Consomme : `Pending`, `Play`, `GameAction` (tâche 4).
- Produit (`play.ts`) : `startPlay(game, playerId, action: Extract<GameAction, { type: "play" }>): void` — vérifie que c'est le tour du joueur, sans action en attente, que les cartes sont dans sa main, que la carte seule n'est ni `coupe-meche`, ni une Camelote, ni un `fourre-tout`, ni un `contrordre` (`nothing-to-counter`), que la cible est un autre joueur en jeu quand l'effet en demande une (`colis-piege`, `tribut`, `pair`, `brelan` → sinon `invalid-target`). Les cartes vont au Tas de cendres **immédiatement** (règle « les cartes jouées restent jouées »), puis `openWindow`.
- Produit (`counter.ts`) : `openWindow(game, play: Play)`, `counter(game, playerId, cardId)`, `pass(game, playerId)`, `closeWindow(game)` (nombre de Contrordres impair → annulé, pair → `resolveEffect`), `resolveEffect(game, play)` (déclarée ici, remplie aux tâches 6 et 7 ; pour cette tâche, seul `grand-chambard` est traité).

Règles : `eligible` = joueurs en jeu sauf l'auteur de la dernière carte posée (la carte jouée, puis chaque Contrordre) ; `counter` exige d'être éligible (`not-eligible`) et d'avoir un `contrordre` en main (`card-not-in-hand`) ; il pousse le joueur dans `counters`, remet `passed` à vide, recalcule `eligible` et repousse `endsAt` à `now + COUNTER_WINDOW_MS`. `pass` d'un joueur non éligible ou hors fenêtre → `not-eligible` / `invalid-turn-state`. Quand `passed` couvre `eligible`, ou à l'expiration, la fenêtre se ferme. S'il n'y a aucun joueur éligible, l'effet se résout tout de suite.

- [ ] **Étape 1 : tests qui échouent** (`counter.test.ts`)
  - `playing opens a 3 s window for the others`: p1 joue `grand-chambard` à 3 joueurs → `pending.type === "counter-window"`, `eligible` = `["p2","p3"]`, `endsAt === now + 3000`, la carte est au Tas de cendres, la réserve n'est pas encore mélangée.
  - `everyone passing resolves early`: p2 et p3 passent → effet appliqué, `pending === null`, p1 peut rejouer.
  - `expiry resolves`: personne ne passe ; `clock.advance(3000)`, `expire()` → effet appliqué.
  - `expire before the deadline throws`: `clock.advance(2999)`, `expire()` → `deadline-not-reached`.
  - `one counter cancels`: p2 joue `contrordre` → nouvelle fenêtre, `eligible` = `["p1","p3"]`, `endsAt` repoussé ; tout le monde passe → effet annulé, les deux cartes restent au Tas de cendres, c'est toujours le tour de p1.
  - `counter of a counter applies`: p2 contre, p1 contre-contre, fenêtre close → effet appliqué (parité paire).
  - `the author cannot counter its own card`: `counter` de p1 dans la première fenêtre → `not-eligible`.
  - `counter without a contrordre throws`: `card-not-in-hand`.
  - `rejects a pass after the window closed`: après résolution, `pass` de p2 → `invalid-turn-state`, état inchangé (`toState()` identique avant/après).
  - `a lone contrordre on your turn is refused`: `nothing-to-counter`.
  - `coupe-meche cannot be played`: p1 joue un `coupe-meche` seul → `invalid-combination`.
  - `cannot draw while a window is open`: `draw` pendant la fenêtre → `invalid-turn-state`.
  - `eliminated players are not eligible`: à 3 joueurs dont p3 éliminé, la fenêtre de p1 a `eligible` = `["p2"]`.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter `play.ts` et `counter.ts`, brancher `play`, `counter`, `pass` et l'expiration de la fenêtre dans `Game`.
- [ ] **Étape 4 :** relancer → succès.
- [ ] **Étape 5 :** commit `feat(engine): playing cards and the counter window`.

---

### Tâche 6 : Effets des cartes

**Fichiers :**
- Créer : `packages/engine/src/effects.ts`
- Modifier : `packages/engine/src/counter.ts` (`resolveEffect` appelle `effects.ts`), `packages/engine/src/Game.ts` (actions `give`, `reorder`, expiration du Tribut)
- Test : `packages/engine/src/__tests__/effects.test.ts`

**Interfaces :**
- Consomme : `passTurnTo`, `endTurn`, `drawCard` (tâche 4), `Play` (tâche 4).
- Produit : `applyEffect(game, play: Play): void` ; `game.peeks: Record<string, string[]>` (ids des cartes que chaque joueur regarde en ce moment ; vidé à la fin de son tour) ; actions `give` et `reorder`.

Effets (section 5 des règles) :
- `patate-chaude` : fin du tour sans pioche ; le joueur suivant en jeu doit `2 + (turnsOwed − 1)` tours.
- `colis-piege` : idem pour `targetId` ; le jeu reprend à partir de lui.
- `planque` : `endTurn` sans pioche (n'annule qu'un tour dû).
- `longue-vue` : `peeks[by]` = ids des 3 premières cartes (ou moins) ; le tour continue.
- `main-habile` : `peeks[by]` = ces ids et `pending = { type: "reorder", playerId, cardIds }` ; `reorder` exige une permutation exacte de `cardIds` (`invalid-order`) et les remet dessus dans cet ordre ; le tour continue.
- `grand-chambard` : `shuffle` de la réserve ; vide les `peeks` de tout le monde ; le tour continue.
- `fond-de-caisse` : `drawCard(game, "bottom")` (Méga-Pétard possible, règles normales).
- `tribut` : cible sans carte → rien ; sinon `pending = { type: "tribute", from: targetId, to: by, endsAt: now + TRIBUTE_MS }` ; `give` (par `from`, carte de sa main) transfère la carte ; à l'expiration, carte tirée par `pickIndex`.

- [ ] **Étape 1 : tests qui échouent** (`effects.test.ts`)
  - `patate chaude gives 2 turns to the next player`: p1 joue, fenêtre close → `currentPlayerId === "p2"`, `turnsOwed === 2`, p1 n'a pas pioché (main −1).
  - `stacking on the first owed turn gives 3`: p2 doit 2 tours et joue `patate-chaude` au premier → p3 doit 3 tours.
  - `stacking on the second owed turn gives 2`: même chose au second tour → p3 doit 2 tours.
  - `colis piege skips the players in between`: à 4 joueurs, p1 vise p4 → `currentPlayerId === "p4"`, `turnsOwed === 2` ; après ses 2 tours, c'est à p1.
  - `colis piege cannot target yourself`: `invalid-target`.
  - `planque cancels only one owed turn`: p1 doit 2 tours, joue `planque` → toujours p1, `turnsOwed === 1`.
  - `longue vue shows the top 3 to the player only`: `peeks.p1` = les 3 premiers ids, ordre de la réserve inchangé, tour toujours à p1.
  - `peeks fewer than 3 cards`: réserve de 2 cartes → `peeks.p1.length === 2`.
  - `main habile reorders the top 3`: `reorder { order: [c3, c1, c2] }` → la réserve commence par c3, c1, c2.
  - `main habile rejects a wrong order`: un id manquant ou étranger → `invalid-order`.
  - `grand chambard shuffles and clears peeks`.
  - `fond de caisse draws the bottom card`: réserve `["planque", "mega-petard"]`, p1 sans Coupe-Mèche → éliminé.
  - `tribut: the target chooses the card`: p2 `give` un `bobine-de-fil` → il passe dans la main de p1 ; `give` par p1 → `not-eligible`.
  - `tribut expiry gives a random card`: `clock.advance(15000)`, `expire()` → p2 a une carte de moins, p1 une de plus.
  - `tribut against an empty hand does nothing`: la carte jouée reste au Tas de cendres, pas d'action en attente.
  - `a cancelled patate chaude leaves the turn to its author` (exemple de la section 9) : p1 joue `patate-chaude`, p2 contre → c'est toujours p1, qui peut jouer `grand-chambard` puis piocher.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter `effects.ts` et les actions `give` / `reorder`.
- [ ] **Étape 4 :** relancer → succès.
- [ ] **Étape 5 :** commit `feat(engine): card effects`.

---

### Tâche 7 : Combinaisons

**Fichiers :**
- Créer : `packages/engine/src/combos.ts`
- Modifier : `packages/engine/src/play.ts`, `packages/engine/src/effects.ts`
- Test : `packages/engine/src/__tests__/combos.test.ts`

**Interfaces :**
- Produit : `classifyPlay(kinds: CardKind[]): PlayEffect | null` — 1 carte → son effet (ou `null` si elle n'en a pas seule) ; 2 → `"pair"`, 3 → `"brelan"` si la combinaison est valide ; sinon `null` (→ `invalid-combination`).

Validité (section 6 des règles + Diego) : jamais de `coupe-meche` ni de `mega-petard` ; soit toutes les cartes ont le même `kind`, soit ce sont des Camelotes d'un même modèle complétées par des `fourre-tout`, avec au moins une vraie Camelote. Effet : `pair` → carte au hasard (`pickIndex`) dans la main de la cible ; `brelan` → `named` obligatoire (`invalid-combination` sinon, et `named` ≠ `mega-petard`), la cible donne une carte de cette sorte si elle en a, sinon rien. Une combinaison ouvre une fenêtre de Contrordre comme une carte seule.

- [ ] **Étape 1 : tests qui échouent** (`combos.test.ts`)
  - `classifyPlay` : `["boulon-rouille","boulon-rouille"]` → `"pair"` ; `["boulon-rouille","fourre-tout"]` → `"pair"` ; `["fourre-tout","fourre-tout"]` → `null` ; `["fourre-tout","fourre-tout","vieux-ressort"]` → `"brelan"` ; `["boulon-rouille","vieux-ressort"]` → `null` ; `["planque","planque"]` → `"pair"` ; `["contrordre","contrordre"]` → `"pair"` ; `["coupe-meche","coupe-meche"]` → `null` ; `["grand-chambard","fourre-tout"]` → `null` ; `["planque","planque","planque"]` → `"brelan"` ; `["boulon-rouille"]` → `null` ; 4 cartes → `null`.
  - `pair steals a random card`: p1 joue une Paire contre p2 (3 cartes) → p2 en a 2, p1 récupère une carte de p2, aucun effet de `planque` appliqué si la Paire était faite de Planques.
  - `brelan takes the named card`: p2 a un `coupe-meche` → il passe à p1.
  - `brelan with a missing card gives nothing`.
  - `brelan cannot name a mega-petard`: `invalid-combination`.
  - `a combination can be countered`: p2 contre la Paire → rien n'est volé, les 2 cartes et le Contrordre sont au Tas de cendres.
  - `pair against an empty hand does nothing`.
  - `rejects a combination that repeats a card id`: `cardIds: ["planque-1","planque-1"]` → `invalid-combination`.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter `combos.ts` et brancher `pair` / `brelan` dans `effects.ts`.
- [ ] **Étape 4 :** relancer → succès.
- [ ] **Étape 5 :** commit `feat(engine): pair and brelan combinations`.

---

### Tâche 8 : Vue par joueur, journal, départs et sauvegarde

**Fichiers :**
- Créer : `packages/engine/src/view.ts`, `packages/engine/src/log.ts`
- Modifier : `packages/engine/src/Game.ts` (`toView`, `removePlayer` en cours de partie), les modules de règles (écriture du journal)
- Test : `packages/engine/src/__tests__/view.test.ts`, `packages/engine/src/__tests__/leave.test.ts`, `packages/engine/src/__tests__/state.test.ts`

**Interfaces :**
- Produit (`log.ts`) :
  ```ts
  type LogEvent =
    | { type: "played"; by: string; kinds: CardKind[]; effect: PlayEffect; targetId?: string; named?: CardKind }
    | { type: "countered"; by: string }
    | { type: "cancelled" }
    | { type: "drew"; by: string; from: "top" | "bottom" }
    | { type: "defused"; by: string }
    | { type: "exploded"; by: string }
    | { type: "left"; by: string }
    | { type: "shuffled"; by: string }
    | { type: "turns"; playerId: string; owed: number }
    | { type: "card-taken"; from: string; to: string; kind?: CardKind }  // kind visible seulement de from et to
    | { type: "won"; by: string }
  type LogEntry = { seq: number; event: LogEvent; visibleTo: string[] | null }  // null = public
  function addLog(game, event: LogEvent, visibleTo?: string[]): void  // garde les LOG_LIMIT derniers
  ```
- Produit (`view.ts`) :
  ```ts
  type CardView = Card
  type PlayerView = { id; name; avatar; isBot; isAway; eliminated: boolean; handCount: number; hand?: CardView[] }
  type PendingView =
    | { type: "counter-window"; play: Omit<Play, "cardIds">; counters: string[]; eligible: string[]; passed: string[]; endsAt: number }
    | { type: "tribute"; from: string; to: string; endsAt: number }
    | { type: "defuse"; playerId: string; endsAt: number }
    | { type: "reorder"; playerId: string }
  type GameView = {
    viewerId: string; code; status; hostId; settings: SettingsState
    players: PlayerView[]; currentPlayerId: string; turnsOwed: number; turnNumber: number
    reserveCount: number; megaLeft: number; ashesCount: number; ashesTop: CardView | null
    pending: PendingView | null; peek: CardView[] | null
    log: LogEntry[]; eliminationOrder: string[]; winnerId: string | null
  }
  Game.toView(viewerId: string): GameView
  ```
  `hand` n'est rempli que pour `viewerId` ; `peek` = cartes de `peeks[viewerId]` ; `log` ne garde que les entrées publiques ou visibles du spectateur, et pour `card-taken` retire `kind` si le spectateur n'est ni `from` ni `to` ; `megaLeft` = `megaTotal` − nombre d'explosions (information publique). Un `viewerId` inconnu (spectateur) ne voit aucune main.
- Produit (`Game.removePlayer` en partie) : `eliminate(game, id, "left")` — main au Tas de cendres, retiré de `eligible` / `passed` ; s'il était attendu : Tribut dont il est la source → annulé ; placement en cours → Méga-Pétard remis au hasard ; joueur actif → tour au suivant (`turnsOwed = 1`) ; fenêtre dont tous les éligibles restants ont passé → fermée. Fin de partie si un seul joueur reste.

- [ ] **Étape 1 : tests qui échouent**
  - `view.test.ts` : `toView("p1").players` contient `hand` pour p1 seulement, `handCount` pour tous ; aucun champ de la vue ne contient d'id de carte de la réserve (`JSON.stringify(view)` ne contient aucun id de `game.toState().reserve`) sauf ceux de `peek` pour le joueur qui regarde ; après une Longue-Vue de p1, `toView("p2").peek === null` ; après un vol par Paire, l'entrée `card-taken` a `kind` pour p1 et p2, pas pour p3 ; `megaLeft` passe de 2 à 1 après une explosion à 3 joueurs ; `toView("spectator")` n'a aucune `hand`.
  - `leave.test.ts` : `removing a player who is awaited keeps the game going` — quatre cas (joueur actif, source d'un Tribut, éligible qui n'a pas encore passé alors que les autres ont passé, joueur en train de placer) : après `removePlayer`, `getPlayersToAct()` ne le contient plus et la partie avance ; à 2 joueurs, le départ de l'un fait gagner l'autre ; le départ de l'hôte transfère l'hôte.
  - `state.test.ts` : `Game.fromState(JSON.parse(JSON.stringify(game.toState())))` redonne la même vue pour chaque joueur, au milieu d'une fenêtre de Contrordre ; `a restored game can expire a stale deadline` — on sauvegarde pendant un Tribut, on restaure avec une horloge 20 s plus tard, `expire()` résout le Tribut.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter `log.ts`, `view.ts`, l'écriture du journal dans les règles et `removePlayer` en cours de partie.
- [ ] **Étape 4 :** relancer → succès ; `pnpm --filter @boom/engine test:coverage` → seuils de 90 % atteints.
- [ ] **Étape 5 :** commit `feat(engine): per-player views, log, leaving and save state`.

---

### Tâche 9 : Bot

**Fichiers :**
- Créer : `packages/engine/src/bot/Bot.ts`, `packages/engine/src/bot/risk.ts`, `packages/engine/src/bot/index.ts`
- Test : `packages/engine/src/bot/__tests__/bot.test.ts`, `packages/engine/src/bot/__tests__/fullGame.test.ts`

**Interfaces :**
- Consomme : `GameView`, `GameAction`, `classifyPlay`.
- Produit : `class Bot { constructor(p?: { rng?: Rng }); decide(view: GameView): GameAction | null }` — renvoie une action légale pour `view.viewerId` si `getPlayersToAct()` le contient, sinon `null`. Le bot ne lit **que** la vue.
- Produit (`risk.ts`) : `drawRisk(view: GameView): number` = `megaLeft / reserveCount` (0 si la réserve est vide), corrigé par `peek` quand le dessus est connu (1 si le dessus est un Méga-Pétard, 0 si c'est une autre carte).

Comportement (spec 5.2), dans cet ordre, sur son tour sans action en attente :
1. Dessus connu = Méga-Pétard : `planque`, sinon `patate-chaude`, sinon `colis-piege` (cible : le joueur en jeu avec le moins de cartes), sinon `fond-de-caisse`, sinon `grand-chambard` ; sinon piocher (il désamorcera s'il a un Coupe-Mèche).
2. `drawRisk ≥ 0.2` et dessus inconnu : `longue-vue` ou `main-habile` s'il en a.
3. Sans Coupe-Mèche : `brelan` en nommant `coupe-meche` s'il peut en former un ; sinon `tribut` ou `pair` contre le joueur en jeu qui a le plus de cartes.
4. `drawRisk ≥ 1/3` et sans Coupe-Mèche : `planque`, `patate-chaude`, `colis-piege`.
5. Sinon piocher.

Hors de son tour et dans les actions en attente :
- Fenêtre de Contrordre : `counter` s'il est éligible, a un Contrordre et que l'effet, s'il passe, lui nuit (`patate-chaude` dont il est le suivant, `colis-piege` / `tribut` / `pair` / `brelan` qui le visent) avec une parité actuelle qui l'appliquerait ; ou s'il est l'auteur d'une `patate-chaude` / `colis-piege` / `planque` annulée (parité impaire). Sinon `pass`.
- Tribut : donner la carte la moins utile (une Camelote sans paire, puis un `fourre-tout`, puis n'importe quoi sauf `coupe-meche`, `coupe-meche` seulement s'il n'a rien d'autre).
- Placement : `position: 0` (le dessus, pour le joueur suivant).
- Réordonnancement : Méga-Pétard(s) vus envoyés en dernier parmi les cartes regardées, les autres gardent leur ordre.

- [ ] **Étape 1 : tests qui échouent**
  - `bot.test.ts` : `avoids a known mega-petard` (peek avec Méga-Pétard en premier, main avec `planque` → joue `planque`) ; `draws when safe` ; `counters a patate chaude aimed at it` ; `passes when the play does not hurt it` ; `never gives a coupe-meche if it has another card` ; `places the mega-petard on top` ; `sends seen mega-petards to the bottom of the three` ; `returns null when it is not its turn to act` ; `every returned action is legal` : sur 200 états tirés de parties simulées, `game.apply(id, bot.decide(game.toView(id)))` ne lève jamais d'erreur.
  - `fullGame.test.ts` : pour n = 2…10 et 5 graines (`Rng` déterministe, ex. mulberry32), une partie 100 % bots se termine (`status === "finished"`) en moins de 5 000 actions, avec un seul survivant ; **à chaque action**, le nombre total de cartes (mains + réserve + Tas de cendres) reste égal à `buildSeries(n).length + (n − 1)` ; les échéances sont simulées en avançant l'horloge puis en appelant `expire()` quand `getPlayersToAct()` ne contient que des joueurs qui laissent passer.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter `risk.ts` et `Bot.ts` ; exporter depuis `index.ts`.
- [ ] **Étape 4 :** relancer → succès ; puis `pnpm test`, `pnpm build`, `pnpm biome:check` à la racine → tout passe.
- [ ] **Étape 5 :** commit `feat(engine): bot that only sees its own view`.
