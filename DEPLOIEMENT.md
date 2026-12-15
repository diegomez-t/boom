# Boom en ligne (Dokploy)

Le jeu tourne sur le serveur perso (Scaleway, `<IP du serveur>`), géré par **Dokploy**, dans le projet **boom**.
Les deux apps sont construites depuis ce dépôt GitHub avec le [Dockerfile](Dockerfile) et partagent un seul domaine :

| App Dokploy | Route | Port | Rôle |
| --- | --- | --- | --- |
| `web` | **https://boom.gomezdiego.dev/** | 3000 | Le site (Next.js) : c'est l'adresse à partager |
| `server` | https://boom.gomezdiego.dev/socket.io | 3001 | Serveur de jeu (Hono + Socket.IO) |

Comme le site et le serveur sont sur la même adresse, le navigateur ne fait aucune requête vers une autre origine.

## Mettre à jour le jeu

**Il suffit de merger ou de pousser sur `main`.** Dokploy reconstruit et redéploie tout seul (déclencheur `push`) :

- le site, si `apps/web`, `packages` ou un fichier de build de la racine changent ;
- le serveur, si `apps/server`, `packages` ou un fichier de build de la racine changent.

Les fichiers de build de la racine : `Dockerfile`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`,
`turbo.json`.

En parallèle, GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) lance `pnpm biome:check`,
`pnpm check:styles`, `pnpm build` et `pnpm test` sur chaque PR, et construit les deux images Docker (`--target server`
et `--target web`) pour que le `Dockerfile` reste valide. Merge seulement quand c'est vert.

Pour suivre un déploiement : Dokploy → projet **boom** → l'app → onglet **Deployments** (journaux du build).

## Comment c'est configuré

| Réglage | `web` | `server` |
| --- | --- | --- |
| Source | GitHub `diegomez-t/boom`, branche `main` | idem |
| Build | Dockerfile, contexte `.`, cible `web` | Dockerfile, contexte `.`, cible `server` |
| Variables | `PORT=3000` | `PORT=3001`, `WEB_ORIGIN=https://boom.gomezdiego.dev` |
| Build args | `NEXT_PUBLIC_SERVER_URL`, `NEXT_PUBLIC_SITE_URL` (tous deux `https://boom.gomezdiego.dev`), `NEXT_PUBLIC_CONTACT_EMAIL`, `INDEXNOW_KEY`, et `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` une fois connus | — |
| Domaine | `boom.gomezdiego.dev`, chemin `/`, port 3000, HTTPS Let's Encrypt | `boom.gomezdiego.dev`, chemin `/socket.io`, port 3001, HTTPS Let's Encrypt, **« Strip path » désactivé** |
| Chemins surveillés | `apps/web/**`, `packages/**`, `Dockerfile`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `turbo.json` | `apps/server/**`, `packages/**`, `Dockerfile`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `turbo.json` |

- **Domaine `/socket.io` : laisser « Strip path » décoché.** Socket.IO attend ses requêtes sur `/socket.io/…` ; si
  Traefik retire le préfixe, le serveur ne les reconnaît plus et aucune partie en ligne ne se connecte.

- **Les `NEXT_PUBLIC_*`** sont figées dans le site **au moment du build** (build args). Après les avoir changées,
  redéploie le site.
- **`NEXT_PUBLIC_CONTACT_EMAIL`** est l'adresse de contact du footer et des pages légales. Vide, les pages affichent
  « adresse de contact bientôt disponible ». Les infos de l'éditeur et de l'hébergeur sont dans
  [apps/web/lib/site.ts](apps/web/lib/site.ts) (et les textes `site.host` des messages).
- **`WEB_ORIGIN`** doit correspondre exactement à l'adresse du site (CORS + Socket.IO). Pour plusieurs adresses,
  sépare-les par des virgules.
- **Pas de base de données** : les parties en ligne sont gardées en mémoire et perdues si le serveur redémarre
  (déploiement, plantage). Les parties solo sont dans le navigateur.
- **Limiter les connexions par adresse IP** : le serveur limite le débit de messages par connexion (par socket), pas
  par adresse IP. Une seule machine peut donc ouvrir beaucoup de connexions. Il est recommandé de plafonner les
  connexions par IP au proxy, avec un middleware Traefik (`inFlightReq` avec `sourceCriterion.ipStrategy`, ou
  `rateLimit`) attaché au routeur du domaine `/socket.io` de l'app `server` (Dokploy → app `server` → **Advanced** →
  **Traefik**).
- **Même chose pour l'aperçu des parties** (`/<langue>/game/<code>/opengraph-image`) : l'image est dessinée à la
  demande pour n'importe quel code. Elle est gardée un jour (`Cache-Control: public, max-age=86400, immutable`), mais
  un robot qui varie les codes la fait redessiner à chaque fois : un middleware `rateLimit` par IP sur le routeur de
  l'app `web` (même écran, app `web`) limite ce coût.

## DNS

`gomezdiego.dev` est géré par **Vercel DNS**. Un enregistrement `*` y pointe vers Vercel : chaque jeu hébergé sur le
serveur a donc besoin de **son propre enregistrement A** vers `<IP du serveur>`.

| Type | Nom | Valeur |
| --- | --- | --- |
| A | `boom` | `<IP du serveur>` |

Let's Encrypt délivre le certificat HTTPS dès que le nom pointe vers le serveur. Crée l'enregistrement **avant** le
premier déploiement : sinon la demande de certificat échoue (voir le dépannage).

## Référencement (SEO, GEO, aperçus de liens)

Le site publie tout seul ce que lisent les moteurs de recherche (SEO), les assistants IA (GEO : ChatGPT, Claude,
Perplexity, Copilot, Gemini) et les réseaux sociaux :

| Adresse | Rôle |
| --- | --- |
| `/robots.txt` | Autorise tous les robots, dont ceux des IA. |
| `/sitemap.xml` | Les pages publiques dans les 4 langues, avec leurs liens `hreflang`. |
| `/llms.txt` | Résumé du jeu pour les IA ([llmstxt.org](https://llmstxt.org)) : quand le recommander, règles, pages. |
| `/llms-full.txt` | Règles complètes, « comment jouer » et FAQ dans les 4 langues, générés depuis les messages du site. |
| `/indexnow.txt` | Clé IndexNow (si `INDEXNOW_KEY` est définie). |
| `/manifest.webmanifest` | Rend le jeu installable (voir « Application installable »). |
| `/fr/faq` (et `/en`, `/es`, `/it`) | Questions fréquentes, publiées aussi en `FAQPage`. |

- **Langues** : chaque page existe en `/fr`, `/en`, `/es` et `/it`, avec son URL canonique et ses liens `hreflang`.
- Les parties (`/game/…`) sont en `noindex`, mais leur lien affiche un aperçu avec le code de la partie (image
  générée à la demande par le site). Les adresses inconnues renvoient une vraie 404 traduite.
- En-têtes de sécurité (HSTS, `nosniff`, `Referrer-Policy`…) sur toutes les réponses.

### Variables (build args de l'app `web`, figées au build)

| Variable | Rôle |
| --- | --- |
| `GOOGLE_SITE_VERIFICATION` | Code de la balise HTML de Google Search Console (seulement la valeur `content="…"`). |
| `BING_SITE_VERIFICATION` | Code de la balise HTML de Bing Webmaster Tools (`msvalidate.01`). |
| `INDEXNOW_KEY` | Clé IndexNow (8 à 128 lettres, chiffres ou tirets), servie sur `/indexnow.txt`. |

Après les avoir changées, redéploie l'app `web`.

### À faire une fois, à la main

1. [Google Search Console](https://search.google.com/search-console) : ajouter la propriété **préfixe d'URL**
   `https://boom.gomezdiego.dev/`, choisir la méthode **Balise HTML**, copier la valeur `content` dans
   `GOOGLE_SITE_VERIFICATION`, redéployer `web`, cliquer **Valider**, puis soumettre `sitemap.xml` dans **Sitemaps**.
   (Autre méthode : un enregistrement TXT chez Vercel DNS, sans redéployer.)
2. [Bing Webmaster Tools](https://www.bing.com/webmasters) : **importer depuis Search Console** (le plus simple), ou
   balise HTML dans `BING_SITE_VERIFICATION`. Bing alimente aussi ChatGPT Search, Copilot et DuckDuckGo.
3. **IndexNow** (Bing, Yandex, Seznam, Naver…) : après chaque déploiement qui ajoute ou change des pages,
   `INDEXNOW_KEY=<la clé> pnpm indexnow` annonce toutes les pages du sitemap.
4. Vérifier l'aperçu des liens avec le [Sharing Debugger de Facebook](https://developers.facebook.com/tools/debug/)
   et les données structurées avec le [Rich Results Test](https://search.google.com/test/rich-results).

## Application installable (PWA)

Boom s'installe comme une application, en plein écran, avec son icône :

- **Android, Chrome, Edge (ordinateur)** : bouton d'installation sur l'accueil (il n'apparaît que si le navigateur le
  permet), ou menu du navigateur.
- **iPhone, iPad** : Safari ne le propose jamais seul, donc l'accueil explique « Partager → Sur l'écran d'accueil ».
  L'aide disparaît une fois fermée (`boom:installDismissed` en stockage local) ou dans l'application installée.
- **Service worker** ([apps/web/public/sw.js](apps/web/public/sw.js), écrit à la main, sans dépendance) :
  - `/_next/static/*` depuis le cache d'abord (les noms changent avec le contenu) ;
  - avatars et icônes depuis le cache, rafraîchis en arrière-plan ;
  - pages depuis le réseau d'abord, la dernière copie de chaque page visitée étant gardée ;
  - dès la première visite, la page demande au worker de garder l'accueil et la partie solo de sa langue (`/fr` et
    `/fr/solo`, etc.) avec leurs fichiers : **la partie solo s'ouvre hors connexion** sans avoir été visitée. Le worker
    n'accepte que ces adresses (`/fr`, `/en`, `/es`, `/it`, suivies ou non de `/solo`) ;
  - hors connexion, `/` renvoie vers l'accueil gardé (langue du cookie, sinon le dernier gardé) ; les autres pages
    affichent [offline.html](apps/web/public/offline.html) (4 langues, lien « Jouer seul ») et se rechargent au
    retour de la connexion ;
  - `/socket.io` et les autres domaines ne sont jamais touchés.
- `sw.js` est servi en `no-cache` : un déploiement est pris en compte à la visite suivante. **Augmenter `VERSION`
  dans `sw.js` quand sa logique de cache ou `offline.html` change** (sinon l'ancienne copie d'`offline.html` reste en
  cache) ; inutile pour un simple déploiement.
- Le manifest (`/manifest.webmanifest`) donne le nom, les icônes, la couleur et des raccourcis (Jouer seul, Parties
  publiques, Règles).

## En local avec Docker

```bash
cp .env.example .env
docker compose up -d --build
```

Site sur http://localhost:3000, serveur sur http://localhost:3001.

L'image `web` doit démarrer avec `/app/apps/web` comme dossier courant : les images générées (aperçu des parties,
icônes) y lisent les polices IM Fell dans `node_modules/@fontsource`. Le `Dockerfile` s'en charge (`WORKDIR`).

## Dépannage

| Symptôme | Solution |
| --- | --- |
| Erreur de certificat ou site Vercel à la place du jeu | L'enregistrement A `boom` → `<IP du serveur>` manque ou ne s'est pas encore propagé. |
| Certificat « TRAEFIK DEFAULT CERT » (le navigateur refuse la connexion) alors que le DNS pointe bien vers le serveur | Let's Encrypt a échoué quand le nom ne pointait pas encore vers le serveur, et Traefik ne réessaie pas tout seul. Dokploy → app `web` → **Domains** → modifier `boom.gomezdiego.dev` : décocher HTTPS, enregistrer, puis le recocher (certificat Let's Encrypt) et enregistrer. Réenregistrer sans rien changer ne suffit pas. Le certificat arrive en moins d'une minute ; vérifier avec `echo \| openssl s_client -connect <IP du serveur>:443 -servername boom.gomezdiego.dev 2>/dev/null \| openssl x509 -noout -issuer` (doit afficher Let's Encrypt). |
| Le site s'affiche mais « Partie introuvable » ou rien ne se passe en ligne | Vérifie que l'app `server` tourne (Dokploy → **Logs**) et que le domaine `/socket.io` existe sur le port 3001. `https://boom.gomezdiego.dev/socket.io/?EIO=4&transport=polling` doit répondre `0{"sid":…}` (`/health` n'est pas exposé : seul `/socket.io` mène au serveur). |
| Erreur CORS ou websocket refusé dans la console | `WEB_ORIGIN` du serveur ne correspond pas exactement à l'adresse du site. |
| Parties en ligne disparues | Normal après un redémarrage ou un déploiement du serveur : il n'y a pas de base de données. |
| Déploiement en échec | Dokploy → l'app → **Deployments** → le déploiement en erreur → journal du build. |
