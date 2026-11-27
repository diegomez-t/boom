# Boom — Spécification de conception

Date : 2026-11-22
Statut : validé par Diego le 2026-11-22

## 1. Intention

**Boom** est un jeu de cartes d'élimination conçu par Diego (règles complètes dans [`Boom — Règles du jeu.md`](../../../Boom%20—%20Règles%20du%20jeu.md), qui fait foi). On en fait un **site public**, comme Skyoo : on peut y jouer seul contre des bots ou en ligne avec des amis.

Boom réutilise la **mécanique technique de Skyoo** (serveur temps réel, salons, codes de partie, reconnexion, bots, langues, PWA, déploiement). Le jeu, son moteur et son univers graphique sont entièrement nouveaux.

### Objectifs

- Jouer en ligne de 2 à 10 joueurs : parties privées par code ou lien, parties publiques listées dans un salon.
- Jouer seul contre 1 à 9 bots, sans réseau, avec une partie qui survit au rechargement de la page.
- Appliquer fidèlement les règles écrites par Diego, y compris les actions hors tour (Contrordre, Tribut).
- Un univers graphique « encre gravée » reconnaissable (section 6).

### Non-objectifs (v1)

- Comptes, classement, historique des parties, base de données.
- Chat entre joueurs.
- Sons et musique.
- Plusieurs niveaux de difficulté pour les bots.
- Règles maison ou variantes paramétrables (nombre de Méga-Pétards, composition du paquet).

### Anti-objectifs (ce qui serait un échec même si « ça marche »)

- Une interface qui **trahit une information cachée** : une fenêtre de Contrordre qui se ferme plus vite quand personne n'en a, un délai de bot qui varie selon sa main, une main ou un ordre de Réserve envoyé à un client qui n'a pas à le voir.
- Une partie bloquée parce qu'un joueur ne répond pas.
- Un Skyoo repeint : l'interface doit avoir son propre style, pas le « liquid glass » avec d'autres couleurs.
- Toucher au repo Skyoo.

### Critères de réussite de la v1

1. Une partie solo contre 1 à 9 bots se joue jusqu'au dernier survivant, hors ligne, et survit à un rechargement.
2. Deux navigateurs peuvent créer, rejoindre (par code ou lien) et terminer une partie privée ; une partie publique apparaît dans le salon puis en disparaît au démarrage.
3. Toutes les cartes, combinaisons et cas particuliers des règles (sections 4 à 6 et 10 du document de règles) sont couverts par des tests du moteur.
4. Un joueur qui recharge reprend sa place ; un joueur absent est remplacé par un bot, puis reprend sa place à son retour.
5. Aucun client ne reçoit la main d'un autre joueur ni l'ordre de la Réserve (vérifié par des tests sur la vue envoyée).
6. Thème clair et thème sombre ; aucune occurrence de `style=` ni de Tailwind dans `apps/web` (script de Skyoo).

## 2. Contraintes

- **Skyoo n'est jamais modifié** : lecture et copie seulement. Le nom « Skyoo » n'apparaît pas dans le code de Boom.
- Boom vit dans `/Users/diegogomez/Documents/Dev/boom` (repo git déjà initialisé, contenant les règles et l'image de référence).
- On garde les conventions de Skyoo (voir son `CLAUDE.md`) : pnpm + Turborepo + Biome + Vitest + lefthook, CSS Modules, aucun `style=`, pas de Tailwind ni CSS-in-JS, pas de `next/image`, pas de Radix (`<dialog>`), pas de `motion` (transitions et keyframes CSS), icônes `@getpapillon/papicons` uniquement, aucun texte en dur dans les composants.
- Langues : `fr` (par défaut), `en`, `es`, `it`, mêmes clés partout.
- Ports : serveur 3001, web 3000. Variables `PORT`, `WEB_ORIGIN`, `NEXT_PUBLIC_SERVER_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`.
- Code de partie : 6 caractères de l'alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- Dépôt GitHub : `diegomez-t/boom` (déjà configuré comme remote).
- Publication : `boom.gomezdiego.dev` (site sur `/`, serveur sur `/socket.io`), déployé par Dokploy sur le même serveur que Skyoo, avec le même `Dockerfile` à deux cibles et la même CI GitHub. La v1 livre le `Dockerfile`, la CI et un `DEPLOIEMENT.md` ; la mise en ligne elle-même (apps Dokploy, DNS, certificat) se fait à la fin, avec Diego et son accord.

## 3. Approches envisagées

| Approche | Pour | Contre |
| --- | --- | --- |
| **Repo `boom` séparé, base copiée de Skyoo** (retenue) | Skyoo reste intact ; chaque jeu a son site, son déploiement et son style ; même démarche que pour la création de Skyoo | L'infrastructure existe en deux exemplaires : une correction sur les salons de Skyoo devra être reportée à la main |
| Boom dans le repo Skyoo, avec une base commune | Une seule copie du code commun | Remanier Skyoo alors qu'il est en ligne ; ses composants « liquid glass » ne servent pas à Boom, on ne partagerait surtout que le serveur |
| Plateforme multi-jeux générique | Ouvre la porte à d'autres jeux | Beaucoup de travail pour deux jeux, écartée d'emblée |

**Choix de Diego : repo `boom` séparé.**

## 4. Règles : ce qui change en ligne

Les règles du document font foi. Le jeu en ligne ajoute les éléments suivants, validés avec Diego :

- **Mise en place automatique** : cartes prévues pour le nombre de joueurs, un Coupe-Mèche par joueur (les autres restent dans la boîte, on n'en pioche jamais), 7 cartes par joueur, Méga-Pétards ajoutés (joueurs − 1), Réserve mélangée, selon les tableaux de la section 2 des règles. Réglage « Paquet » : **Classique** (par défaut) ou **Expéditif** (les 10 Coupe-Mèche et les 9 Méga-Pétards en jeu, chacun commence avec un seul Coupe-Mèche, les autres sont glissés dans la Réserve après la distribution). Réglage « Afficher le nombre de cartes de la Réserve » (oui par défaut) : non masque le compteur de la Réserve et le risque de pioche. Le premier joueur est tiré au hasard (la règle « dernier à avoir allumé une bougie » n'a pas d'équivalent en ligne).
- **Fenêtre de Contrordre** : après chaque carte à effet ou combinaison jouée, une fenêtre de **5 secondes** s'ouvre pour tous les joueurs encore en jeu, avec un compte à rebours visible. Sa durée **ne dépend jamais** de qui détient un Contrordre. Elle se ferme plus tôt seulement si **tous** les joueurs éligibles ont cliqué « Laisser passer ». Un Contrordre posé rouvre une fenêtre de 5 secondes pour un contre-Contrordre, et ainsi de suite. L'effet s'applique (ou non, selon la parité) quand la dernière fenêtre se ferme.
- **Tribut** : le joueur visé a **15 secondes** pour choisir la carte qu'il donne ; passé ce délai, une carte est tirée au hasard dans sa main.
- **Coupe-Mèche** : il est joué automatiquement quand on pioche un Méga-Pétard (la règle l'impose). Le joueur choisit ensuite la position du Méga-Pétard dans la Réserve (dessus, 2e, …, dessous) ; il a le temps de son minuteur de tour, sinon la position est tirée au hasard. Les autres voient seulement « X a replacé un Méga-Pétard ».
- **Minuteur de tour** comme dans Skyoo : réglage de la partie (aucun, 15 s, 30 s, 60 s). Quand il expire, un bot joue à la place du joueur pour ce tour. Il compte le temps pour la prochaine action (jouer une carte ou piocher) : chaque carte ou combinaison jouée le remet à plein une fois résolue. Il est en pause pendant les fenêtres de Contrordre et le choix d'un Tribut. « Aucun » n'est proposé qu'en solo et en partie privée ; une partie publique a toujours un minuteur. Le choix de la position du Méga-Pétard est toujours limité (temps du minuteur, ou 30 s s'il n'y en a pas).
- **Qui peut réagir dans une fenêtre de Contrordre** : tous les joueurs encore en jeu, sauf celui qui vient de poser la carte visée (on n'annule pas sa propre carte ; en revanche, il peut contrer le Contrordre qui le vise dans la fenêtre suivante).
- **Colis Piégé** vise un autre joueur, jamais soi-même.
- **Brelan** : on nomme une carte dans la liste des sortes de cartes (le Méga-Pétard n'y figure pas, puisque personne n'en a en main).

**Précisions de règles apportées par Diego** (elles complètent le document de règles) :

- **Combinaisons** : le **Coupe-Mèche ne peut jamais entrer dans une Paire ou un Brelan**. Toutes les autres cartes peuvent former une combinaison, **y compris le Contrordre** (une Paire de Contrordre jouée à son tour vole une carte). Comme toute combinaison, elle peut être annulée par un Contrordre.
- **Élimination avec des tours dus** : un joueur éliminé alors qu'il devait encore jouer des tours (Patate Chaude, Colis Piégé) ne joue plus ; **ses tours restants sont perdus**. Le joueur suivant joue un tour normal.
- **Informations publiques** affichées en permanence : nombre de cartes dans la Réserve, nombre de cartes en main de chaque joueur, nombre de tours restants à jouer pour le joueur actif (Patate Chaude, Colis Piégé), joueurs éliminés et ordre d'élimination, dernière carte du Tas de cendres.
- **Informations secrètes** : seul le joueur concerné voit les cartes regardées avec Longue-Vue ou Main Habile, la carte reçue par Tribut ou Paire, et la position choisie avec le Coupe-Mèche.
- **Quitter une partie en cours** (précision de Diego) : le joueur n'est pas éliminé. Sa place est gardée, un bot la joue, et il peut la reprendre à tout moment avant la fin depuis le même navigateur, avec le lien ou le code. Dans le salon d'attente, quitter libère la place.
- **Fin de partie** : une partie se joue jusqu'au dernier survivant (pas de manches). L'écran de fin montre le vainqueur et l'ordre d'élimination, avec « Rejouer » comme dans Skyoo.

## 5. Architecture

Monorepo copié de Skyoo, renommé en `@boom/*` :

```
boom/
├─ packages/
│  ├─ engine/    @boom/engine    règles de Boom, bot (réécrit)
│  └─ protocol/  @boom/protocol  événements Socket.IO typés + schémas Zod (adapté)
├─ apps/
│  ├─ server/    @boom/server    Hono + Socket.IO, état en mémoire (adapté)
│  └─ web/       @boom/web       Next.js, next-intl, CSS Modules (nouvel habillage)
├─ docs/superpowers/{specs,plans}/
├─ Boom — Règles du jeu.md
├─ CLAUDE.md, README.md, DEPLOIEMENT.md
```

### 5.1 Ce qu'on garde de Skyoo presque tel quel

Sessions et jetons, création et entrée dans une partie, salon public, codes, limitation de débit, validation, gestion des absents et des parties vides, `GameConnection` avec ses deux implémentations (locale et en ligne), sauvegarde locale du solo, i18n, profil (nom + avatar), pages du site (accueil, règles, FAQ, à propos, mentions légales, confidentialité, conditions, 404), SEO, `llms.txt`, PWA, Dockerfile, CI, lefthook, Biome, script `check-styles`.

### 5.2 Ce qui est réécrit

- **`@boom/engine`** : nouveau moteur, sans dépendance réseau ni navigateur. Il expose le même type de surface que celui de Skyoo (`Game.apply(playerId, action)`, `toState()` / `fromState()`, réglages, statut lobby / en jeu / terminé), avec les différences suivantes :
  - **Vue par joueur** : `toView(viewerId)` ne contient que ce que ce joueur a le droit de voir (sa main, le nombre de cartes des autres, le nombre de cartes de la Réserve, ses informations secrètes). Skyoo envoie une seule vue à tout le monde ; Boom doit envoyer une vue différente à chaque joueur.
  - **Action en attente** : le moteur sait qu'une action attend une réaction (fenêtre de Contrordre, choix du Tribut, position du Méga-Pétard) avec la liste des joueurs qui peuvent agir et l'échéance. Le moteur reste pur : l'échéance est une donnée, c'est le serveur (ou la connexion locale) qui déclenche l'expiration en appelant une action dédiée.
  - **Hasard injectable** (mélange, tirage au hasard) pour des tests déterministes.
  - Toutes les règles, combinaisons et cas particuliers, avec un test par cas.
- **Bot** : nouveau, il ne voit que ce que voit un joueur (sa vue, pas l'état complet). Comportement attendu : estimer le risque (Méga-Pétards restants / cartes de la Réserve), garder Planque, Patate Chaude et Colis Piégé pour quand le risque monte, utiliser Longue-Vue et Main Habile avant de piocher quand le risque est élevé, se souvenir des cartes vues, jouer Contrordre contre ce qui le menace (une Patate Chaude ou un Colis Piégé qui le vise, un vol contre lui), former des Paires et Brelans de Camelotes, viser au Brelan un Coupe-Mèche. Son temps de réaction dans une fenêtre de Contrordre ne dépend pas de sa main.
- **Protocole** : `RoomState` devient personnalisé par joueur et contient l'action en attente et son échéance ; nouvelles actions (jouer une carte ou une combinaison avec cible, Contrordre, laisser passer, choisir la carte du Tribut, choisir la position du Méga-Pétard, nommer une carte au Brelan, réordonner pour Main Habile).
- **Serveur** : le pilote des bots et des délais de Skyoo suit un seul joueur actif (`currentPlayerId`). Celui de Boom doit gérer **plusieurs joueurs qui peuvent agir en même temps** (fenêtre de Contrordre) et un joueur qui agit pendant le tour d'un autre (Tribut). Les bots et les absents doivent aussi répondre pendant ces fenêtres. Chaque joueur reçoit sa propre vue à chaque changement.
- **Interface web** : nouveaux composants de jeu et nouveau système visuel (section 6). Les composants « Glass* » de Skyoo sont remplacés par des équivalents dans le style encre.

### 5.3 Délais par défaut

Bot 1500–2500 ms par action (tiré indépendamment de sa main) ; fenêtre de Contrordre 5 000 ms ; choix du Tribut 15 000 ms ; joueur absent remplacé après 60 000 ms ; partie sans humain supprimée après 300 000 ms.

### 5.4 Réglages d'une partie

| Réglage | Défaut | Plage |
| --- | --- | --- |
| `maxPlayers` | 6 | 2–10 |
| `turnDuration` | 30 s | aucun, 15 s, 30 s, 60 s |
| `visibility` | privée | privée / publique |

En solo : nombre de bots de 1 à 9 et minuteur de tour.

## 6. Univers graphique

Validé avec Diego sur maquettes (`.superpowers/brainstorm/`, fichiers `style-graphique-v2.html` et `couleurs-par-carte.html`).

### 6.1 Base : « Encre pure »

- Encre noire (`#151515`) sur papier blanc cassé (`#fbfaf6`), trait gravé à la main, hachures pour les ombres, comme l'image de référence (`jouer-aux-cartes-…jpg`).
- Titres en **IM Fell English SC**, textes en **IM Fell English** (Google Fonts, licence OFL), chargés par `next/font`.
- Boutons et cadres en noir et blanc : bouton principal noir plein avec une petite ombre décalée, bouton secondaire au trait.
- Léger tremblé du trait (filtre SVG) pour l'effet fait main.

### 6.2 Couleur : une par famille, sur quelques détails seulement

Chaque carte garde un dessin à l'encre ; une seule couleur est posée sur **quelques détails** (l'étincelle, les anneaux des ciseaux, la vapeur, la lentille, le tampon…), plus un petit losange dans deux coins et un trait sous le nom. L'interface reste noir et blanc ; la couleur n'apparaît que sur les cartes et dans les messages qui les nomment.

| Famille | Couleur | Cartes |
| --- | --- | --- |
| Danger | rouge `#c8321e` | Méga-Pétard |
| Salut | vert `#2f7d4a` | Coupe-Mèche |
| Esquive | orange `#d9771f` | Patate Chaude, Colis Piégé, Planque |
| Réserve | bleu `#2a5aa8` | Longue-Vue, Main Habile, Grand Chambard, Fond de Caisse |
| Vol | violet `#7a3e8f` | Tribut (et les combinaisons Paire / Brelan dans les messages) |
| Annulation | ocre `#9a7a1e` | Contrordre |
| Camelote | encre seule | les 5 Camelotes et le Fourre-Tout |

Sur les cartes elles-mêmes, certaines ont leur propre couleur, qui colore aussi le cadre intérieur : Longue-Vue rose `#c23d78`, Main Habile violet, Contrordre rouge, Planque et Tribut bleu, Patate Chaude et Colis Piégé orange. Les messages qui les nomment (registre, bandeau de Contrordre) prennent la même couleur.

Le dos des cartes : treillis hachuré, médaillon central « BOOM » en rouge.

### 6.3 Illustrations

Chaque sorte de carte a sa propre illustration (13 sortes, dont 5 Camelotes différentes), dessinée en SVG dans le code, dans le style des maquettes : Méga-Pétard (pétard à mèche allumée), Coupe-Mèche (ciseaux coupant une mèche), Patate Chaude (patate fumante), Longue-Vue (lunette sur trépied), Contrordre (tampon « NON »), Boulon Rouillé (boulon piqué de rouille). Les autres sont à dessiner dans le même esprit.

### 6.4 Thème sombre

Tout s'inverse, **cartes comprises** (précision de Diego) : la table devient sombre (`#16181d`), le papier des cartes devient sombre (`#1f2229`) et le trait des dessins, les hachures, les cadres et l'interface passent en encre claire (`#ece3cf`), pour rester bien lisibles. Les couleurs de famille gardent leur teinte mais en version un peu plus claire, pour garder le contraste sur fond sombre (valeurs exactes laissées au constructeur, contraste AA visé). Les illustrations doivent donc être dessinées avec des couleurs pilotées par des variables CSS (encre, papier, accent), jamais en dur. Le thème suit le réglage du système, avec un bouton pour le changer, comme dans Skyoo.

### 6.5 Mouvement

Transitions et keyframes CSS uniquement : cartes qui volent de la main au Tas de cendres et de la Réserve à la main (comme `CardFlights` de Skyoo), compte à rebours de la fenêtre de Contrordre, explosion dessinée quand un Méga-Pétard élimine un joueur, coup de tampon pour un Contrordre. Les animations respectent `prefers-reduced-motion`.

### 6.6 Avatars

Les avatars « Adventurer » de Skyoo (colorés) jurent avec l'encre. Proposition : 12 avatars DiceBear au style **Notionists** (dessin au trait noir), avec le crédit et la licence affichés comme dans Skyoo (licence à vérifier avant de les intégrer).

### 6.7 Tas de cendres et journal

Le Tas de cendres montre sa carte du dessus et son nombre de cartes. Un court journal (les 5 dernières actions : « Hugo joue Patate Chaude », « Contrordre de Lina », « Max a replacé un Méga-Pétard »…) aide à suivre ce qui se passe, surtout à beaucoup de joueurs.

## 7. Laissé au constructeur

- Le découpage exact des types, actions et événements, tant qu'ils respectent la section 5.
- La mise en page de l'écran de jeu, de 2 à 10 joueurs, sur ordinateur et sur téléphone, dans le style de la section 6.
- Les illustrations des cartes non dessinées dans les maquettes.
- La stratégie fine du bot, dans les limites de la section 5.2.
- Les traductions anglaise, espagnole et italienne des noms de cartes et des textes, à faire valider par Diego.
- La réécriture des pages du site (accueil, règles, FAQ, à propos) pour Boom, à partir du document de règles.
