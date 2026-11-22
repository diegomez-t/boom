# Boom — Plan 4 : contenu, traductions, avatars, référencement et mise en ligne

> **Pour les agents :** sous-skill requise : superpowers:subagent-driven-development (recommandée) ou superpowers:executing-plans, pour exécuter ce plan tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`) pour le suivi.

**Objectif :** faire de Boom un site public complet et prêt à mettre en ligne : finitions de la coque, pages de contenu (règles, FAQ, à propos, mentions légales, confidentialité, conditions), avatars dessinés, référencement (SEO et assistants IA), application installable, traductions anglaise, espagnole et italienne, fichiers de déploiement. La mise en ligne elle-même se fait ensuite avec Diego (dernière section).

**Architecture :** on reprend les briques de contenu et de publication de Skyoo (`ProsePage`, `FaqPage`, `lib/seo.ts`, `lib/llms.ts`, routes `robots` / `sitemap` / `llms.txt`, service worker, `offline.html`, `Dockerfile`, CI, `DEPLOIEMENT.md`) et on les adapte à Boom et à son univers « encre ». Les images de partage et les icônes sont générées par Next (`opengraph-image.tsx`, `icon.tsx`, `apple-icon.tsx`) plutôt que stockées en binaire.

**Stack :** Next.js 16 (métadonnées, `ImageResponse`), next-intl, CSS Modules ; `@dicebear/core` + `@dicebear/collection` en dépendances de développement, uniquement pour générer les avatars une fois ; Docker, GitHub Actions, Dokploy.

**Spec :** `docs/superpowers/specs/2026-11-22-boom-design.md`. Suivi du plan 3 : `docs/superpowers/plans/2026-11-22-boom-3-suivi.md` (section « À faire au plan 4 »). Règles : `Boom — Règles du jeu.md`.

## Contraintes globales

- Skyoo (`/Users/diegogomez/Documents/Dev/Skyoo/.claude/worktrees/boom-online-game-f38da0`) est en lecture seule ; le mot « Skyoo » n'apparaît pas dans Boom. Les textes juridiques de Skyoo appartiennent à Diego et peuvent être repris et adaptés.
- Branche `feat/content`, créée depuis `feat/web` (PR #3 encore ouverte). Ce plan est commité en premier sur cette branche.
- Toutes les contraintes web du plan 3 restent valables (aucun `style=`, mot du framework CSS interdit, papicons uniquement, pas de texte visible en dur, `<dialog>` natif, pas de bibliothèque d'animation, mouvement réduit respecté, couleurs par variables CSS).
- Site public : `https://boom.gomezdiego.dev` (`NEXT_PUBLIC_SITE_URL`), serveur sur le même domaine au chemin `/socket.io`. Éditeur : Diego Gomez ; hébergeur : Scaleway SAS (serveur perso, Dokploy) ; âge minimum pour jouer sans l'accord d'un parent : 15 ans ; contact : `NEXT_PUBLIC_CONTACT_EMAIL` (vide = « adresse de contact bientôt disponible »).
- Clés de stockage et données : pas de compte, pas de base de données, pas de cookie de suivi ; stockage local `boom:profile`, `boom:token`, `boom:solo`, `boom:theme`, `boom:installDismissed` ; cookie de langue de next-intl ; parties en ligne en mémoire sur le serveur.
- Langues : `fr`, `en`, `es`, `it`, mêmes clés partout. Les noms de cartes et termes du jeu suivent **le lexique validé par Diego** (section suivante).
- Dépendances : `pnpm add` / `pnpm remove` uniquement. Commits conventionnels terminés par la ligne `Co-Authored-By` de l'environnement.

## Lexique des termes du jeu (corrigé par Diego le 2026-11-22)

Le Contrordre se traduit partout par le mot « annulation » de la langue (choix de Diego).

| Français | English | Español | Italiano |
| --- | --- | --- | --- |
| Boom | Boom | Boom | Boom |
| Méga-Pétard | Mega Banger | Megabomba | Megapetardo |
| Coupe-Mèche | Fuse Cutter | Cortamechas | Tagliamiccia |
| Patate Chaude | Hot Potato | Papa Caliente | Patata Bollente |
| Colis Piégé | Parcel Bomb | Paquete Bomba | Pacco Bomba |
| Planque | Hideout | Escondite | Nascondiglio |
| Longue-Vue | Spyglass | Binocular | Cannocchiale |
| Main Habile | Sleight of Hand | Mano Hábil | Mano Lesta |
| Grand Chambard | Big Shake-Up | Cambio Radical | Gran Baraonda |
| Fond de Caisse | Bottom of the Crate | Fondo de la Caja | Fondo Cassa |
| Tribut | Tribute | Tributo | Tributo |
| Contrordre | Cancel | Anulación | Annullamento |
| Camelote | Junk | Chatarra | Cianfrusaglia |
| Boulon Rouillé | Rusty Bolt | Tornillo Oxidado | Bullone Arrugginito |
| Bobine de Fil | Spool of Wire | Bobina de Hilo | Cono di Filo |
| Allumette Mouillée | Damp Match | Cerilla Mojada | Fiammifero Bagnato |
| Bout de Ficelle | Bit of String | Trozo de Cuerda | Pezzo di Spago |
| Vieux Ressort | Old Spring | Muelle Viejo | Molla Vecchia |
| Fourre-Tout | Catch-All | Comodín | Jolly |
| Réserve | Stockpile | Reserva | Riserva |
| Tas de cendres | Ash Heap | Montón de Cenizas | Mucchio di Cenere |
| Paire / Brelan | Pair / Three of a Kind | Pareja / Trío | Coppia / Tris |
| Étincelle ✦ | Spark ✦ | Chispa ✦ | Scintilla ✦ |

## Points d'attention en revue

1. **Contenu traduit trop long pour son emplacement** (noms de cartes anglais ou italiens plus longs, boutons) : le nom tient dans le cadre de la carte et les boutons ne débordent pas à 360 px. Vérification : tâche 6, contrôle visuel en `en` et `it` (cartes, barre d'actions, accueil).
2. **Placeholder ICU oublié ou renommé dans une traduction** (`{card}`, `{name}`, `{n}`) : le test de parité compare aussi les placeholders. Test : tâche 6, `every locale keeps the same placeholders`.
3. **Avatar invisible en thème sombre** (trait noir sur papier sombre) : les avatars s'inversent en sombre. Vérification : tâche 3, capture en sombre.
4. **Service worker qui sert une vieille version du site après un déploiement** : `/_next/static/*` est versionné par Next ; les pages passent par le réseau d'abord ; le nom du cache porte une version. Test : tâche 5, revue du `sw.js` + vérification hors connexion.
5. **Page de partie indexée par les moteurs** : `/game/*` reste `noindex` mais garde un aperçu de lien. Test : tâche 4, `game pages are noindex with a link preview`.

---

### Task 1: Finitions de la coque

**Fichiers :**
- Supprimer : `apps/web/app/[locale]/cartes/` (page provisoire)
- Créer : `apps/web/lib/site.ts` (constantes du site, sur le modèle de Skyoo : `SITE_NAME = "Boom"`, `SITE_URL` depuis `NEXT_PUBLIC_SITE_URL` avec défaut `https://boom.gomezdiego.dev`, `EDITOR`, `EDITOR_LINKS`, `CONTACT_EMAIL`, `HOST` Scaleway, `LEGAL_UPDATED_AT`, `MINIMUM_AGE = 15`, `CREDITS`, `mailto()`)
- Modifier : `components/site/Footer.tsx` (composant serveur, année courante, liens « Règles », « FAQ », « À propos », « Mentions légales », « Confidentialité », « Conditions » — les pages arrivent à la tâche 2), `components/game/GameHeader.tsx` et `OpponentChip.tsx` (séparateurs « · » dans les messages), `app/[locale]/layout.tsx` (`themeColor` qui suit le thème choisi : la couleur est mise à jour par `ThemeScript` au changement de thème), `app/[locale]/not-found.tsx` (dans `AppShell`), `app/[locale]/game/[code]/page.tsx` (état « Connexion à la partie… » pendant que l'on rejoint), `components/home/Home.tsx` (groupe d'actions nommé)
- Test : `tests/site.test.ts`, mises à jour des tests existants concernés

- [ ] **Étape 1 : tests qui échouent** — `site.test.ts` (`SITE_URL` par défaut sans barre finale, surchargé par `NEXT_PUBLIC_SITE_URL`, `mailto` préfixe le sujet par « Boom ») ; le pied de page liste les 6 pages ; la page de partie affiche l'état de connexion avant que la connexion existe ; aucun séparateur « · » en dur dans `components/` (test qui parcourt les fichiers).
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter.
- [ ] **Étape 4 :** `pnpm test`, `pnpm build`, `pnpm biome:check`, `pnpm check:styles` → propres.
- [ ] **Étape 5 :** commit `feat(web): site constants and shell finishing touches`.

---

### Task 2: Pages de contenu

**Fichiers :**
- Copier depuis Skyoo puis adapter : `components/site/Prose.tsx` (`ProsePage`), `Prose.module.css`, `components/site/FaqPage.tsx`, `FaqList.tsx` (+ CSS), `components/site/ProfileShell.tsx`
- Créer : `app/[locale]/rules/page.tsx`, `faq/page.tsx`, `about/page.tsx`, `legal/page.tsx`, `privacy/page.tsx`, `terms/page.tsx`
- Messages (français) : `rules`, `faq`, `about`, `legal`, `privacy`, `terms`, `site.prose`, `site.host`
- Test : `tests/prose.test.tsx`, `tests/faq.test.tsx`

**Contenu :**
- **Règles** : une version claire du document de règles, en sections (présentation, matériel, mise en place, un tour, les cartes une à une avec leur dessin en petit, combinaisons, fin de partie, conseils, exemple commenté, cas particuliers), **plus** les précisions de Diego et les adaptations en ligne : Coupe-Mèche jamais dans une combinaison, Contrordre combinable ; tours dus perdus à l'élimination ; fenêtre de Contrordre de 3 s ; Tribut en 15 s ; position du Méga-Pétard choisie en secret ; quitter une partie en cours n'élimine pas (un bot joue la place, retour possible).
- **FAQ** : 15 à 20 questions en catégories (jouer, règles, stratégie, application), dont « Combien de joueurs ? », « Peut-on jouer seul ? », « Que se passe-t-il si je quitte ? », « Comment marche le Contrordre en ligne ? », « Mes parties sont-elles enregistrées ? ».
- **À propos** : qui a créé le jeu (règles de Diego Gomez), le site, les crédits (DiceBear Notionists et sa licence, polices IM Fell en OFL, Papicons), liens de l'éditeur.
- **Mentions légales, confidentialité, conditions** : adaptées de celles de Skyoo à Boom (aucun compte, données listées dans les Contraintes globales, hébergeur Scaleway, âge minimum 15 ans, contact par `CONTACT_EMAIL`, CNIL), date `LEGAL_UPDATED_AT`.
- Toutes ces pages dans `AppShell`, sans `<main>` propre.

- [ ] **Étape 1 : tests qui échouent** — chaque page rend son titre et au moins une section ; les règles contiennent les 17 sortes de cartes ; la FAQ rend des `<details>` ; aucune balise riche (`<b>`, `<rules>`…) ni `{valeur}` non remplie ne reste dans le HTML rendu.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter ; relire les règles rendues contre le document de règles.
- [ ] **Étape 4 :** tests → succès ; `build`, `biome:check`, `check:styles` → propres.
- [ ] **Étape 5 :** commit `feat(web): rules, FAQ, about and legal pages`.

---

### Task 3: Avatars dessinés

**Fichiers :**
- Créer : `apps/web/scripts/generate-avatars.mjs` (script lancé à la main une fois), `apps/web/public/avatars/face-01.svg` … `face-12.svg`, `apps/web/public/avatars/README.md`
- Modifier : `lib/avatars.ts` (`file` rempli, noms par langue, crédit), `components/avatar/Avatar.tsx` et son CSS (image ; inversion des couleurs en thème sombre par CSS), `components/profile/ProfileDialog.tsx` (crédit sous la grille), messages `profile.avatarCredit`
- Test : `tests/avatars.test.ts`

- [ ] **Étape 1 : vérifier la licence** du style DiceBear « Notionists » (site DiceBear, page du style) et la noter dans le rapport. Si elle n'autorise pas l'usage avec attribution simple ou sans attribution, **s'arrêter** (statut BLOCKED) et garder les initiales.
- [ ] **Étape 2 : tests qui échouent** — chaque entrée de `AVATARS` (sauf `bot`) a un fichier qui existe dans `public/avatars` ; chaque SVG garde la licence et l'attribution dans `<metadata>` ; `Avatar` rend une `<img>` avec un `alt` vide quand il est décoratif.
- [ ] **Étape 3 :** ajouter `@dicebear/core` et `@dicebear/collection` en dépendances de développement de `@boom/web`, écrire le script (12 graines fixes, fond transparent, trait seul), le lancer, committer les 12 SVG ; adapter `Avatar` (le bot garde son initiale et son badge).
- [ ] **Étape 4 :** tests → succès ; contrôle visuel du profil et d'une partie en clair et en sombre (capture dans le rapport).
- [ ] **Étape 5 :** commit `feat(web): hand-drawn avatars`.

---

### Task 4: Référencement et aperçus de liens

**Fichiers :**
- Copier depuis Skyoo puis adapter : `lib/seo.ts` (`pageMetadata`, `siteJsonLd` — `VideoGame`, 2 à 10 joueurs, genre jeu de cartes —, `faqJsonLd`, `howToJsonLd`, `breadcrumbJsonLd`, `faqPageJsonLd`), `lib/llms.ts`, `components/site/JsonLd.tsx`, `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`, `app/llms-full.txt/route.ts`, `app/indexnow.txt/route.ts`, `scripts/indexnow.mjs` (script `indexnow` racine)
- Créer : `app/[locale]/opengraph-image.tsx` (1200×630, univers encre : titre « Boom », un Méga-Pétard dessiné, accroche traduite), `app/icon.tsx` et `app/apple-icon.tsx` (le Méga-Pétard sur papier), `app/[locale]/game/[code]/opengraph-image.tsx` (« Rejoins ma partie de Boom — code ABC234 »)
- Modifier : toutes les pages (`generateMetadata` via `pageMetadata`), `app/[locale]/layout.tsx` (`JsonLd(siteJsonLd)`, lien `llms.txt`), `app/[locale]/page.tsx` (bloc d'accueil indexable : h1 avec mots-clés, présentation, points forts, « comment jouer », FAQ courte — espace `seo.home` des messages), messages `seo`
- Test : `tests/seo.test.ts`, `tests/llms.test.ts`

- [ ] **Étape 1 : tests qui échouent** — URL canoniques et `hreflang` pour les 4 langues ; `game pages are noindex with a link preview` ; le plan du site liste les pages publiques × 4 langues et pas `/game` ; `robots` autorise les robots d'IA et pointe vers le plan du site ; `llms-full.txt` contient les règles et la FAQ des 4 langues sans balise ni `{valeur}` restante.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter.
- [ ] **Étape 4 :** tests → succès ; `build` → les images de partage et icônes sont générées (ouvrir `/fr/opengraph-image` et `/icon` en développement, capture dans le rapport) ; `biome:check`, `check:styles` → propres.
- [ ] **Étape 5 :** commit `feat(web): SEO, link previews and AI summaries`.

---

### Task 5: Application installable

**Fichiers :**
- Copier depuis Skyoo puis adapter : `app/manifest.ts` (nom, description, couleurs encre, raccourcis solo / parties publiques / règles, icônes générées), `public/sw.js` (préfixe `boom`, même stratégie), `public/offline.html` (univers encre, clair/sombre, 4 langues selon `navigator.language`, bouton « Réessayer »), `components/pwa/ServiceWorker.tsx`, `components/pwa/InstallPrompt.tsx` (+ CSS), `lib/pwa.ts` (`boom:installDismissed`)
- Modifier : `next.config.ts` (en-têtes de `sw.js` et des icônes), `app/[locale]/layout.tsx` (enregistrement du service worker), `components/home/Home.tsx` (invitation à installer), messages `install`
- Test : `tests/pwa.test.ts`

- [ ] **Étape 1 : tests qui échouent** — `shouldShowIosHint`, `installDismissed` / `dismissInstall` ; le manifeste a un nom, des icônes et des raccourcis existants ; `sw.js` n'intercepte ni `/socket.io` ni les autres domaines (test qui lit le fichier).
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** implémenter.
- [ ] **Étape 4 :** tests → succès ; vérification en build de production (`pnpm build` puis `next start`) : le service worker s'installe, une partie solo déjà visitée s'ouvre hors connexion, une autre page affiche `offline.html` ; captures dans le rapport.
- [ ] **Étape 5 :** commit `feat(web): installable app and offline page`.

---

### Task 6: Traductions

**Fichiers :**
- Modifier : `apps/web/messages/en.json`, `es.json`, `it.json` (tous les textes), `tests/messages.test.ts`, `lib/avatars.ts` (noms des visages par langue)

- [ ] **Étape 1 : tests qui échouent** — `messages.test.ts` durci : aucune valeur vide ; `every locale keeps the same placeholders` (mêmes noms ICU par clé, y compris dans les pluriels) ; aucune clé de `en`, `es`, `it` identique au français **sauf** une liste blanche courte (noms propres, « Boom », codes) ; chaque phrase de carte du journal contient `{card}`.
- [ ] **Étape 2 :** lancer → échec.
- [ ] **Étape 3 :** traduire tout le site en anglais, espagnol et italien en suivant **le lexique validé** (noms de cartes, Réserve, Tas de cendres, Paire, Brelan, Étincelle) et le ton du français (tutoiement → registre familier équivalent). Les pages juridiques sont traduites fidèlement.
- [ ] **Étape 4 :** tests → succès ; contrôle visuel en `en` et `it` : cartes (le nom tient dans le cadre), écran de jeu à 360 px, accueil, règles ; captures dans le rapport ; `build`, `biome:check`, `check:styles` → propres.
- [ ] **Étape 5 :** commit `feat(web): English, Spanish and Italian`.

---

### Task 7: Fichiers de déploiement

**Fichiers :**
- Copier depuis Skyoo puis adapter : `Dockerfile` (cibles `server` et `web`, filtres `@boom/server` / `@boom/web`), `.dockerignore`, `compose.yml`, `.env.example`, `.github/workflows/ci.yml`, `DEPLOIEMENT.md`
- Modifier : `README.md` (publication, Docker), `CLAUDE.md`

**`DEPLOIEMENT.md`** décrit : projet Dokploy **boom** avec deux apps (`web` port 3000 sur `boom.gomezdiego.dev/`, `server` port 3001 sur `boom.gomezdiego.dev/socket.io`), variables (`PORT`, `WEB_ORIGIN=https://boom.gomezdiego.dev`) et build args (`NEXT_PUBLIC_SERVER_URL` et `NEXT_PUBLIC_SITE_URL` = `https://boom.gomezdiego.dev`, `NEXT_PUBLIC_CONTACT_EMAIL`, `INDEXNOW_KEY`, vérifications Google/Bing), chemins surveillés, DNS (enregistrement **A `boom` → `51.15.97.17`** chez Vercel DNS, à créer avant le premier déploiement), référencement à faire une fois, application installable, limite de connexions par adresse IP au proxy, dépannage (certificat Let's Encrypt).

- [ ] **Étape 1 :** copier et adapter les fichiers.
- [ ] **Étape 2 :** si Docker est disponible : `docker build --target server .` et `docker build --target web --build-arg NEXT_PUBLIC_SERVER_URL=http://localhost:3001 .` réussissent, puis `docker compose up -d --build` : `GET http://localhost:3001/health` → `{"ok":true}` et `http://localhost:3000/fr` répond ; arrêter avec `docker compose down`. Sans Docker, le dire dans le rapport.
- [ ] **Étape 3 :** `pnpm test`, `pnpm build`, `pnpm biome:check`, `pnpm check:styles` → propres ; le workflow CI est valide (relire sa syntaxe ; `act` si disponible).
- [ ] **Étape 4 :** commit `chore: Docker, CI and deployment guide`.

---

## Mise en ligne (avec Diego, après la fusion — hors exécution par sous-agents)

1. Diego crée l'enregistrement DNS **A `boom` → `51.15.97.17`** chez Vercel DNS.
2. Avec l'accord de Diego, création du projet Dokploy **boom** et de ses deux apps selon `DEPLOIEMENT.md` (l'outil Dokploy est disponible dans la session), puis premier déploiement.
3. Vérifications en ligne : accueil, partie solo, partie en ligne à deux appareils, `robots.txt`, `sitemap.xml`, aperçu de lien, installation sur téléphone.
4. Référencement à faire une fois (Search Console, Bing, IndexNow) par Diego.
