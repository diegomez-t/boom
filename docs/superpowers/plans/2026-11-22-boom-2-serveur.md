# Boom — Plan 2 : protocole et serveur temps réel

> **Pour les agents :** sous-skill requise : superpowers:subagent-driven-development (recommandée) ou superpowers:executing-plans, pour exécuter ce plan tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`) pour le suivi.

**Objectif :** permettre de jouer à Boom en ligne : un protocole typé partagé (`@boom/protocol`), un pilote de partie réutilisable (bots, échéances, minuteur de tour) et un serveur Hono + Socket.IO (`@boom/server`) qui envoie à chaque joueur sa propre vue.

**Architecture :** on reprend le serveur de Skyoo (sessions, salons, salon public, absences, limitation de débit) en l'adaptant à Boom. Le changement de fond est le **pilote de partie** (`GameDriver`) : Skyoo ne suit qu'un joueur actif ; Boom doit gérer plusieurs joueurs qui peuvent agir en même temps (fenêtre de Contrordre), un joueur qui agit pendant le tour d'un autre (Tribut), des échéances propres au moteur et un minuteur de tour mis en pause pendant ces moments. Ce pilote vit dans `@boom/engine` avec des minuteries injectées, pour que le serveur et, au plan 3, la connexion locale (solo) l'utilisent tels quels.

**Stack :** TypeScript 5.9, Zod 4, Hono 4 + `@hono/node-server`, Socket.IO 4.8 (+ `socket.io-client` pour les tests), tsx, Vitest 5.

**Spec :** `docs/superpowers/specs/2026-11-22-boom-design.md` (sections 4 et 5). Suivi du plan 1 : `docs/superpowers/plans/2026-11-22-boom-1-suivi.md` (section « À reprendre dans le plan 2 »).

## Contraintes globales

- Skyoo (`/Users/diegogomez/Documents/Dev/Skyoo`) est en lecture seule ; on copie depuis `apps/server` et `packages/protocol` de Skyoo, sans jamais y écrire. Le mot « Skyoo » n'apparaît pas dans le code de Boom.
- Branche `feat/server`, créée depuis `feat/engine` (le plan 1, PR ouverte). Ce plan est commité en premier sur cette branche.
- Ports : serveur **3001**. Variables : `PORT`, `WEB_ORIGIN` (une ou plusieurs origines séparées par des virgules, défaut `http://localhost:3000`).
- Délais par défaut : bot **600–1200 ms** par action (tiré au hasard, indépendamment de sa main, y compris pour « laisser passer », donner une carte, placer un Méga-Pétard) ; joueur absent remplacé après **60 000 ms** ; partie sans humain supprimée après **300 000 ms**.
- Au plus **500** parties en mémoire (`server-full` au-delà) ; **20** événements par seconde et par socket (`rate-limited`) ; paquet de plus de **16 000** octets → connexion fermée ; vérification de l'en-tête `Origin` comme dans Skyoo.
- Code de partie : 6 caractères de l'alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- Le serveur injecte dans chaque `Game` un hasard cryptographique (`node:crypto`), jamais `Math.random`.
- **Aucun client ne reçoit la vue d'un autre joueur** : chaque socket reçoit `game.toView(sonPlayerId)`.
- Dépendances : `pnpm add` / `pnpm remove` uniquement. Commits conventionnels terminés, après une ligne vide, par la ligne d'attribution `Co-Authored-By` de l'environnement.

## Écarts assumés par rapport à la spec

- La spec place la gestion des bots et des délais « côté serveur ». On la met dans `@boom/engine/src/driver/` avec des minuteries injectées, pour ne pas l'écrire deux fois (serveur et solo). Le moteur reste sans dépendance Node ni navigateur.
- Pas de manches dans Boom : les événements et le code de « manche suivante » de Skyoo (`game:next-round`, `nextRoundVotes`, `ROUND_DELAY_MS`) disparaissent.
- Main Habile n'a pas d'échéance dans le moteur : c'est le minuteur de tour qui la borne (quand il expire, un bot réordonne pour le joueur).

## Points d'attention en revue

1. **Minuterie qui se déclenche un peu avant l'échéance** (`setTimeout` en avance sur l'horloge) : `expire()` lève `deadline-not-reached` ; le pilote réarme la minuterie au lieu de planter. Test : tâche 2, `re-arms when the deadline timer fires early`.
2. **Partie fermée pendant une fenêtre ou un Tribut** : après `dispose()`, aucune expiration ni action de bot ne part. Test : tâche 2, `dispose cancels steps and the deadline timer`.
3. **Joueur absent visé par un Tribut** : le bot donne une carte après son délai, la partie n'attend pas 15 s. Test : tâche 2, `plays for an away player who owes a tribute`.
4. **Joueur qui se reconnecte pendant une fenêtre** : il reçoit tout de suite sa vue à jour (fenêtre, cartes regardées). Test : tâche 5, `a player reconnecting mid-window gets the window back`.
5. **Action humaine qui arrive après la fermeture de la fenêtre** : l'ack renvoie `invalid-turn-state`, l'état ne bouge pas, les autres continuent. Test : tâche 5, `a late pass is refused and the game goes on`.

---

### Task 1: Protocole `@boom/protocol`

**Fichiers :**
- Créer : `packages/protocol/package.json` (copie de celui de Skyoo, nom `@boom/protocol`, dépendances `@boom/engine: workspace:*` et `zod`), `packages/protocol/tsconfig.json`, `packages/protocol/vitest.config.ts`
- Créer : `packages/protocol/src/index.ts`, `errors.ts`, `avatars.ts`, `schemas.ts`, `events.ts`, `timing.ts`
- Test : `packages/protocol/src/__tests__/schemas.test.ts`, `packages/protocol/src/__tests__/avatars.test.ts`

**Interfaces :**
- Produit (`errors.ts`) : `type ErrorCode = GameErrorCode | "invalid-payload" | "rate-limited" | "game-not-found" | "not-host" | "not-in-game" | "session-required" | "server-full"`.
- Produit (`avatars.ts`) : `AVATAR_IDS = ["bot", "face-01", …, "face-12"] as const`, `type AvatarId`, `HUMAN_AVATAR_IDS` (sans `"bot"`), `type HumanAvatarId`, `randomAvatar(taken?: readonly string[], random?: () => number): HumanAvatarId` (même comportement que Skyoo), `BOT_NAMES = ["Fusée", "Comète", "Bengale", "Pivoine", "Chandelle", "Étincelle", "Mèche", "Saturne", "Cascade"] as const` (9 noms : jusqu'à 9 bots). Le dessin des visages arrive au plan 4.
- Produit (`schemas.ts`) : `helloSchema` (`token?`, `name` 1–20 caractères après `trim`, `avatar ∈ HUMAN_AVATAR_IDS`), `joinSchema` (`code`, mis en majuscules puis validé contre l'alphabet), `settingsSchema` (`maxPlayers` entier 2–10, `visibility`, `turnDuration ∈ {0, 15, 30, 60}`, tous optionnels), `settingsPayloadSchema = { settings }`, `botRemoveSchema = { botId }`, `actionSchema` (union discriminée sur `type`) et `actionPayloadSchema = { action }`, plus les gardes de dérive de Skyoo (`GameAction` et `SettingsUpdate` assignables depuis les sorties Zod).
  - `play` : `cardIds` tableau de 1 à 3 chaînes non vides, `targetId?` chaîne non vide, `named?` ∈ toutes les `CardKind` sauf `mega-petard` ; `draw` ; `counter { cardId }` ; `pass` ; `give { cardId }` ; `place { position: entier ≥ 0 }` ; `reorder { order: 1 à 3 chaînes non vides }`.
- Produit (`events.ts`) : `type RoomState = { game: GameView; turnEndsAt: number | null }` ; `type PublicGameSummary = { code; hostName; hostAvatar; players; maxPlayers; turnDuration }` ; `type Ack<T = void>` (comme Skyoo) ; `ClientToServerEvents` = ceux de Skyoo **sans** `game:next-round` ; `ServerToClientEvents = { "game:state": (s: RoomState) => void; "lobby:games": (g: PublicGameSummary[]) => void }`.
- Produit (`timing.ts`) : `TURN_COUNTDOWN_S = 10` (le compte à rebours du tour ne s'affiche que les 10 dernières secondes).

- [ ] **Étape 1 : tests qui échouent**
  - `schemas.test.ts` : `helloSchema` refuse un nom vide après `trim`, un nom de 21 caractères, l'avatar `"bot"` ; `joinSchema.parse({ code: "abc234" }).code === "ABC234"`, refuse `"ABCDE1"` (le `1` n'est pas dans l'alphabet) ; `settingsSchema` refuse `maxPlayers: 11`, `maxPlayers: 1`, `turnDuration: 45`, accepte `{}` ; `actionSchema` accepte chacune des 7 actions, refuse `play` avec 0 ou 4 cartes, `named: "mega-petard"`, `place` avec `position: -1` ou `1.5`, un `type` inconnu.
  - `avatars.test.ts` : 12 visages humains ; `randomAvatar` donne un visage libre ; quand tout est pris, un visage quelconque ; 9 noms de bots distincts.
- [ ] **Étape 2 :** `pnpm --filter @boom/protocol exec vitest run` → échec.
- [ ] **Étape 3 :** implémenter le paquet (le copier de Skyoo puis l'adapter).
- [ ] **Étape 4 :** relancer → succès ; `pnpm build` et `pnpm biome:check` à la racine → propres.
- [ ] **Étape 5 :** commit `feat(protocol): typed events and payload schemas`.

---

### Task 2: Pilote de partie : bots et échéances

**Fichiers :**
- Créer : `packages/engine/src/driver/GameDriver.ts`, `packages/engine/src/driver/timers.ts`, `packages/engine/src/driver/index.ts`
- Modifier : `packages/engine/src/index.ts` (export du pilote)
- Test : `packages/engine/src/driver/__tests__/driver.test.ts`, `packages/engine/src/driver/__tests__/fakeTimers.ts`

**Interfaces :**
- Produit (`timers.ts`) :
  ```ts
  export type TimerHandle = unknown
  export type Timers = { now(): number; set(fn: () => void, ms: number): TimerHandle; clear(handle: TimerHandle): void }
  ```
- Produit (`GameDriver.ts`) :
  ```ts
  export type DriverHost = {
    readonly game: Game
    act(playerId: string, action: GameAction): void   // applique puis appelle schedule() (via la diffusion)
    expire(): void                                     // game.expire() puis schedule()
  }
  export type DriverOptions = { timers: Timers; botDelayMs: [number, number]; rng: Rng }
  export class GameDriver {
    constructor(host: DriverHost, options: DriverOptions)
    turnEndsAt: number | null          // rempli à la tâche 3 ; null dans cette tâche
    schedule(): void                   // à appeler après chaque changement d'état
    dispose(): void                    // terminal
  }
  ```
- Produit (`fakeTimers.ts`, pour les tests du pilote) : `createFakeTimers(): Timers & { advance(ms: number): void; pending(): number }` — horloge manuelle, déclenche dans l'ordre les minuteries échues.

Comportement :
- **Pour qui le pilote joue** : un joueur est joué par le pilote s'il est bot (`isBot`) ou absent (`isAway`) (la tâche 3 ajoute « son minuteur de tour a expiré »).
- **Étapes de bot** : pour chaque id de `game.getPlayersToAct()` joué par le pilote, une seule étape est armée, avec un délai tiré uniformément dans `botDelayMs` via `rng`. L'étape est rattachée à un **point de décision** : `${turnNumber}:${pending?.type ?? "turn"}:${pending && "endsAt" in pending ? pending.endsAt : ""}`. À chaque `schedule()`, une étape dont le point de décision a changé est annulée puis re-tirée : une étape d'une fenêtre précédente ne part jamais dans la suivante (sinon sa vitesse trahirait une main). À l'échéance de l'étape : si le joueur doit toujours agir et est toujours joué par le pilote, `new Bot({ rng }).decide(game.toView(id))` puis `host.act(id, action)` ; une exception est journalisée (`console.error`) et l'étape est re-tirée.
- **Échéances du moteur** : si `game.pending` a un `endsAt`, une minuterie unique est armée pour `endsAt − timers.now()` (au moins 0) ; à son déclenchement, `host.expire()`. Si `expire()` lève `GameError("deadline-not-reached")`, la minuterie est réarmée ; toute autre erreur est journalisée. La minuterie est remplacée quand `pending` change, supprimée quand il n'y en a plus.
- `dispose()` annule tout ; ensuite `schedule()` ne fait plus rien.

- [ ] **Étape 1 : tests qui échouent** (`driver.test.ts`, avec un hôte de test qui tient un `Game` truqué par `rigGame` et rappelle `schedule()` après chaque `act` / `expire`)
  - `plays a bot turn after a delay within botDelayMs`: p2 est un bot et joue ; rien avant 600 ms ; une action appliquée au plus tard à 1 200 ms.
  - `does not play for a connected human`.
  - `plays for an away player`: `setAway("p1", true)` → le pilote joue pour p1.
  - `bots answer a counter window, each with its own delay`: p1 humain joue `grand-chambard`, p2 et p3 bots → chacun passe (ou contre) dans 600–1 200 ms après l'ouverture.
  - `a step from a closed window never fires in the next one`: p2 bot armé dans la fenêtre 1 ; p3 humain contre (nouvelle fenêtre) → l'étape de p2 est annulée et re-tirée à partir du nouveau point de décision.
  - `expires the window at its deadline when a human stays silent`: p1 joue, p2 humain ne répond pas → à 3 000 ms, `expire()` a résolu la fenêtre.
  - `re-arms when the deadline timer fires early`: un `Timers` dont `now()` retarde de 5 ms → `deadline-not-reached` intercepté, nouvelle minuterie, résolution juste après.
  - `plays for an away player who owes a tribute`: p2 absent doit donner → carte donnée avant 1 200 ms, pas d'attente des 15 s.
  - `retries a step that throws` (un hôte dont `act` lève une fois).
  - `dispose cancels steps and the deadline timer`: après `dispose()`, `pending()` = 0 et rien n'est appliqué en avançant l'horloge.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter `timers.ts`, `GameDriver.ts`, `fakeTimers.ts` ; exporter.
- [ ] **Étape 4 :** relancer → succès ; suite du moteur et couverture ≥ 90 %.
- [ ] **Étape 5 :** commit `feat(engine): game driver for bots and engine deadlines`.

---

### Task 3: Pilote de partie : minuteur de tour

**Fichiers :**
- Modifier : `packages/engine/src/driver/GameDriver.ts`
- Test : `packages/engine/src/driver/__tests__/turnTimer.test.ts`

**Interfaces :**
- Consomme : `GameDriver`, `Timers`, `createFakeTimers` (tâche 2).
- Produit : `GameDriver.turnEndsAt: number | null`, mis à jour par `schedule()`.

Comportement :
- Un **tour** est identifié par `turnNumber` (partie en cours). À chaque nouveau tour, si `settings.turnDuration > 0`, le minuteur part pour `turnDuration × 1000` ms et `turnEndsAt = now + durée`.
- **Pause** pendant les actions en attente datées par le moteur (`counter-window`, `tribute`, `defuse`) : le temps restant est gardé, `turnEndsAt = null`, la minuterie est annulée ; à la fin de l'action en attente (même tour), le minuteur repart avec le temps restant. Le réordonnancement (`reorder`) ne met **pas** en pause.
- **Expiration** : le joueur actif est alors joué par le pilote jusqu'à la fin de ce tour (y compris un réordonnancement ou un placement en cours) ; au tour suivant, il redevient humain.
- `turnDuration = 0` ou partie hors jeu : `turnEndsAt = null`, aucun minuteur.

- [ ] **Étape 1 : tests qui échouent** (`turnTimer.test.ts`)
  - `starts a 30 s timer for each turn`: `turnEndsAt === now + 30000` au début du tour de p1 humain ; après une pioche, nouveau tour, nouvelle échéance.
  - `the bot plays for a human whose timer ran out`: `turnDuration: 15`, p1 humain inactif → à 15 000 ms + délai de bot, p1 a joué ; au tour suivant de p1, plus de jeu automatique.
  - `pauses during a counter window and resumes with the time left`: p1 joue à 10 s sur 30 s ; pendant la fenêtre `turnEndsAt === null` ; à la fermeture (3 s plus tard) `turnEndsAt === now + 20000`.
  - `pauses during a tribute and a defuse`.
  - `keeps running during a main-habile reorder and a bot reorders on expiry`.
  - `no timer when turnDuration is 0`.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter le minuteur dans `GameDriver`.
- [ ] **Étape 4 :** relancer → succès ; suite du moteur et couverture.
- [ ] **Étape 5 :** commit `feat(engine): turn timer paused while the engine waits on others`.

---

### Task 4: Serveur : sessions, salons, salon public

**Fichiers :**
- Copier depuis Skyoo puis adapter : `apps/server/package.json` (nom `@boom/server`, dépendances `@boom/engine`, `@boom/protocol`), `tsconfig.json`, `vitest.config.ts`, `src/index.ts` (« Boom server listening on … »), `src/app.ts`, `src/sessions.ts`, `src/store.ts`, `src/validate.ts`, `src/rateLimit.ts`, `src/code.ts`, `src/handlers/lobby.ts`, `src/handlers/game.ts`
- Créer : `apps/server/src/room.ts` (réécrit), `apps/server/src/random.ts`
- Test (adaptés de Skyoo) : `apps/server/src/__tests__/helpers.ts`, `session.test.ts`, `origin.test.ts`, `lobby.test.ts`, `room.test.ts`
- Modifier : `turbo.json` (rien à ajouter si `PORT` / `WEB_ORIGIN` y sont déjà), `README.md` et `CLAUDE.md` (commande `pnpm dev`, port 3001)

**Interfaces :**
- Consomme : `Game`, `Player`, `Settings`, `GameDriver`, `Timers` (moteur) ; schémas et types de `@boom/protocol`.
- Produit (`random.ts`) : `cryptoRng: Rng` (nombre dans [0, 1[ tiré avec `randomInt` de `node:crypto` sur 2^48 valeurs) et `nodeTimers: Timers` (`Date.now`, `setTimeout`, `clearTimeout`).
- Produit (`app.ts`) : `createServer({ port, webOrigin, timing?, maxRooms? }): Promise<{ url: string; close(): Promise<void> }>` ; `type ServerTiming = { botDelayMs: [number, number]; awayAfterMs: number; emptyGameTtlMs: number }` ; `DEFAULT_SERVER_TIMING = { botDelayMs: [600, 1200], awayAfterMs: 60_000, emptyGameTtlMs: 300_000 }` ; `MAX_ROOMS = 500`.
- Produit (`room.ts`) : `class Room` avec la surface de Skyoo **sans** les manches : `join`, `leave`, `unsubscribe`, `setAway`, `act`, `updateSettings`, `addBot`, `removeBot`, `start`, `replay`, `broadcast`, `hasHumanSeats`, `connectedHumanCount`, `checkPresence`, `close`, `dispose`, `isListed`, `code`, `game`. Le `Game` est créé avec `rng: cryptoRng` ; un `GameDriver` est créé avec `{ timers: nodeTimers, botDelayMs: timing.botDelayMs, rng: cryptoRng }` et la `Room` comme hôte (`act` → `game.apply` puis diffusion ; `expire` → `game.expire()` puis diffusion).
- **Diffusion par joueur** : chaque socket d'un joueur assis rejoint le canal `game:<code>:<playerId>` ; `broadcast()` appelle `driver.schedule()` puis émet sur chacun de ces canaux `{ game: game.toView(playerId), turnEndsAt: driver.turnEndsAt }`. `unsubscribe` quitte ce canal.
- `replay()` (hôte, partie finie) : `game.backToLobby()`, puis les humains absents sont retirés du salon (`game.removePlayer`) et leurs sessions libérées.
- `addBot()` : nom = premier de `BOT_NAMES` non pris ; visage libre via `randomAvatar`.
- `toSummary(room)` : `{ code, hostName, hostAvatar, players, maxPlayers, turnDuration }`.
- Routes : celles de Skyoo sans `game:next-round`.

- [ ] **Étape 1 : tests qui échouent** — reprendre les tests de Skyoo `session.test.ts`, `origin.test.ts` (dont `WEB_ORIGIN` à plusieurs origines), `lobby.test.ts` et `room.test.ts`, adaptés à Boom : pas de manche, `maxPlayers` 2–10, `scoreToEndGame` retiré du résumé. Ajouter :
  - `each player receives only their own hand`: A crée, B rejoint, A démarre ; le premier `game:state` de A a `players[A].hand` et pas `players[B].hand`, et inversement pour B.
  - `bots get firework names and free faces`: 3 bots → noms `Fusée`, `Comète`, `Bengale`, visages tous différents.
  - `replay removes away humans from the lobby`.
- [ ] **Étape 2 :** `pnpm --filter @boom/server exec vitest run` → échec.
- [ ] **Étape 3 :** copier et adapter le serveur ; écrire `room.ts` et `random.ts`.
- [ ] **Étape 4 :** relancer → succès ; `pnpm dev` démarre le serveur sur 3001 et `GET /health` répond `{"ok":true}` (vérification manuelle, puis arrêter le serveur).
- [ ] **Étape 5 :** commit `feat(server): sessions, rooms and lobby with per-player views`.

---

### Task 5: Serveur : déroulement d'une partie, bots et absences

**Fichiers :**
- Modifier : `apps/server/src/room.ts`, `apps/server/src/handlers/game.ts` si besoin
- Test : `apps/server/src/__tests__/bots.test.ts`, `apps/server/src/__tests__/game.test.ts`, `apps/server/src/__tests__/helpers.ts` (fonction `drive`)

**Interfaces :**
- Consomme : `Room`, `createServer`, `ServerTiming` (tâche 4), `Bot` (moteur).
- Produit (`helpers.ts`) : `drive(clients: { socket: TestSocket; playerId: string }[]): () => void` — fait jouer chaque client avec un `Bot` lisant **ses** `game:state`, à au plus une émission toutes les 80 ms par socket (sous la limite de 20/s).

- [ ] **Étape 1 : tests qui échouent**
  - `bots.test.ts` (adapté de Skyoo, délais de test courts via `timing`) : `host + 2 bots reach the end while the host is driven` ; `a disconnected player is marked away after awayAfterMs and bots play for them` ; `game:join after a reconnect clears isAway` ; `hello alone never clears isAway` ; `leaving a running game eliminates the player` (Boom : départ = élimination, pas de remplacement par un bot) ; `turnDuration 15 sets turnEndsAt and the bot plays on expiry` ; `the empty-room TTL` (suppression puis annulation au retour) ; `stepping away keeps the seat`.
  - `game.test.ts` :
    - `two humans play a full game with a counter`: A et B pilotés par `drive` jusqu'à `status === "finished"`, avec au moins une fenêtre de Contrordre traversée.
    - `no state ever carries another player's hand`: pendant toute une partie A + B + 2 bots pilotée par `drive`, chaque `game:state` reçu par A n'a de `hand` que pour A, et son JSON ne contient aucun id de carte de la main de B telle que la montre le dernier `game:state` reçu par B (et réciproquement). Le Tas de cendres et les cartes regardées par A sont exclus de la comparaison (une carte de B peut être passée au Tas de cendres entre deux états).
    - `a player reconnecting mid-window gets the window back`: A joue une carte à effet, B se reconnecte (nouveau socket, même jeton, `game:join`) avant la fin des 3 s → son premier `game:state` a `pending.type === "counter-window"`.
    - `a late pass is refused and the game goes on`: après la fermeture de la fenêtre, `pass` de B → ack `{ ok: false, code: "invalid-turn-state" }`, et la partie continue (A peut piocher).
    - `the turn timer pauses during a counter window`: `turnEndsAt === null` dans les états pendant la fenêtre, puis de nouveau un nombre.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** corriger le serveur jusqu'à ce que tout passe (sans toucher aux règles du moteur ; un défaut du moteur est signalé, avec sa reproduction).
- [ ] **Étape 4 :** relancer → succès ; `pnpm test`, `pnpm build`, `pnpm biome:check` à la racine → propres ; couverture du serveur ≥ 90 %.
- [ ] **Étape 5 :** commit `test(server): full games, bots, absences and secrecy over the wire`.
