# WEB·SUITE

<p align="center">
  <img src="lanceur/docs/intro.webp" alt="Animation d'intro WEB·SUITE : WEB_CAO, WEB_ANTENNA, WEB_3D" width="800">
</p>

<p align="center"><sub><a href="https://raw.githack.com/pilou33620/web_suite/main/lanceur/websuite-intro.html">Voir l'intro interactive</a></sub></p>

Lanceur de trois outils web, utilisables depuis n'importe quel appareil avec un navigateur
(PC, tablette, téléphone) :

| Outil | Rôle |
|---|---|
| [**WEB_CAO**](https://github.com/pilou33620/WEB_CAO) | Schéma & routage PCB, bibliothèque, IPC-2581, simulation SI / PI / RF |
| [**WEB_ANTENNA**](https://github.com/pilou33620/WEB_ANTENNA) | Simulation d'antennes RF (openEMS) |
| [**WEB_3D**](https://github.com/pilou33620/WEB_3D) | Visionneuse 3D (STEP, IGES, STL…) avec mesure, et conception de pièces |

Une carte par outil : **Télécharger** s'il manque, **Lancer** s'il est là. Les projets sont
dans `PROJETS/`, synchronisé avec GitHub. Détails complets : [lanceur/docs/DETAILS.md](lanceur/docs/DETAILS.md).

## Installation

### Le plus simple : l'archive complète (sans git, sans rien installer)

Dans la [publication « binaires »](https://github.com/pilou33620/web_suite/releases/tag/binaires),
prendre **une seule archive**, celle du système :

| Système | Archive |
|---|---|
| Windows | `WEB_SUITE-complet-windows-x86_64.zip` |
| Linux x86_64 | `WEB_SUITE-complet-linux-x86_64.tar.gz` |
| Raspberry Pi (64 bits) | `WEB_SUITE-complet-linux-aarch64.tar.gz` |
| macOS (Apple Silicon) | `WEB_SUITE-macos-aarch64.dmg` (voir *Sur Mac* ci-dessous) ou `WEB_SUITE-complet-macos-aarch64.tar.gz` |

La décompresser où l'on veut : elle donne un seul dossier `WEB_SUITE/` (le lanceur et les trois
outils), puis double-cliquer sur `demarrer_WEB_SUITE.cmd` (Windows) ou `demarrer_WEB_SUITE.command` (Mac), ou lancer `./demarrer_WEB_SUITE.sh`.

**Sur Mac** (M1 et suivants), le `.dmg` est le plus simple : l'ouvrir, glisser **WEB SUITE** dans
Applications, puis l'ouvrir. L'application n'est pas signée par un compte développeur Apple : la
première fois, macOS refuse de l'ouvrir. On l'autorise une fois : *Réglages Système › Confidentialité
et sécurité › Ouvrir quand même* (macOS 15 et suivants), ou clic droit › *Ouvrir* (macOS 14 et
avant). Au premier lancement, elle s'installe dans `~/WEB_SUITE` (projets et mises à jour y vivent),
puis ouvre le Terminal (messages, code d'appairage) et le navigateur. Fermer le Terminal arrête tout.
Avec l'archive `.tar.gz` décompressée par Safari, les exécutables restent en quarantaine : les
débloquer par `xattr -dr com.apple.quarantine WEB_SUITE`. Mac Intel : pas d'exécutables publiés,
il faut installer Rust ([rustup.rs](https://rustup.rs)) et partir du dépôt git (ci-dessous).

- **Mises à jour sans git** : à chaque démarrage, le lanceur compare chaque partie (lui-même et
  chaque outil) à la dernière version publiée, télécharge ce qui a changé (empreinte SHA-256
  vérifiée), le recopie par-dessus et redémarre. `PROJETS/`, `openEMS/`, les réglages et les
  projets ne sont jamais touchés.
- **Projets synchronisés** : sous Windows sans git, le lanceur installe au premier démarrage Git
  portable dans `WEB_SUITE/git/` (environ 60 Mo, rien dans le système), avec sa fenêtre de connexion
  GitHub. Sous Linux, installer git (`sudo apt install git`) ; sur Mac, taper `git` dans le Terminal une fois : macOS propose d'installer les outils de développement d'Apple ; sans lui, `PROJETS/` reste local.

### Pour développer : le dépôt git

Prérequis : git. Le lanceur est en Rust : les scripts ci-dessous prennent ses exécutables dans
`bin/` — téléchargés depuis la publication « binaires » de GitHub (Windows x86_64, Linux x86_64 et
aarch64, macOS aarch64), ou compilés sur place si `cargo` est installé. Les trois outils sont livrés
de la même façon : rien d'autre à installer.

```
git clone https://github.com/pilou33620/WEB_SUITE.git WEB_TOOLS
```

| Système | Installer les outils | Démarrer |
|---|---|---|
| Windows | `scripts\installer.cmd` | `demarrer_WEB_SUITE.cmd` |
| Linux, Raspberry Pi | `./scripts/installer.sh` | `./demarrer_WEB_SUITE.sh` |

À la racine, seul le lanceur du système en cours reste visible : le premier lancement masque
l'autre (`.sh` sous Windows, `.cmd` sous Linux). Les autres scripts sont dans `scripts/`.

Les autres archives de la publication sont des rouages : `web_suite-<système>` (exécutables seuls,
pris par `scripts/binaires`) et `web_suite-prod-<système>` (le lanceur seul, sans les outils, qui sert
aux mises à jour de l'archive complète).

L'installateur demande quels outils télécharger (`1`, `1 3`, `4` = tous), ou directement :
`scripts\installer.cmd cao 3d` (`./scripts/installer.sh cao 3d`).

Dépendances des outils :

- **WEB_CAO**, **WEB_3D** : aucune.
- **WEB_ANTENNA** : openEMS pour lancer des simulations, c'est-à-dire ses deux exécutables
  `openEMS` et `nf2ff`. Sous Windows, l'installateur (ou le bouton **Installer openEMS**) pose
  l'archive binaire dans `WEB_ANTENNA/openEMS/`. Sous Linux, installe openEMS de sorte que ces
  deux exécutables soient dans le `PATH`. Sur Mac, il se compile : voir ci-dessous.

### openEMS sur Mac

openEMS n'est pas publié en binaire pour Mac, et sa formule Homebrew est abandonnée : il se compile,
une fois. Sans lui, WEB_ANTENNA marche entièrement sauf le bouton « Lancer ».

1. Installer les outils d'Apple et [Homebrew](https://brew.sh) :
   ```bash
   xcode-select --install
   ```
2. Depuis le dossier de WEB_ANTENNA (`WEB_SUITE/WEB_ANTENNA`, ou `~/WEB_SUITE/WEB_ANTENNA` avec le
   `.dmg`), compiler et brancher openEMS — 10 à 30 minutes :
   ```bash
   cd ~/WEB_SUITE/WEB_ANTENNA
   ./scripts/openems_mac.sh installer
   ```
3. Libérer la place prise par la compilation :
   ```bash
   ./scripts/openems_mac.sh nettoyer
   ```
4. Relancer WEB·SUITE : WEB_ANTENNA annonce « openEMS : prêt » et « Lancer » s'allume.

`installer` ajoute par Homebrew ce qui manque (`cmake`, `boost`, `hdf5`, un `bash` récent), met les
sources dans `~/openEMS-Project`, installe openEMS dans `~/opt/openEMS` et pose deux raccourcis dans
`WEB_ANTENNA/openEMS/`, que les mises à jour ne touchent pas. `nettoyer` pose une question par
suppression (sources, `bash`, téléchargements) et garde ce dont openEMS a besoin pour tourner.
`./scripts/openems_mac.sh desinstaller` retire tout, openEMS compris. Le détail, et la méthode à la
main, sont dans le README de WEB_ANTENNA, section « Installation d'openEMS ».

## Envoyer un projet d'un outil à l'autre

Chaque outil a ses boutons **Vers …** : l'outil cible s'ouvre dans un nouvel onglet avec le projet
déjà chargé (les outils doivent tourner, lancés depuis WEB·SUITE). Rien n'est écrit sur le disque :
on enregistre ensuite dans l'outil cible.

| De | Vers | Ce qui passe | Ce qu'il devient |
|---|---|---|---|
| WEB_CAO (PCB, onglet Fabriquer) | WEB_ANTENNA, mode expert ou mode client | la carte en IPC-2581 | la carte ouverte, prête pour y dessiner ou y chercher une antenne ; en mode client, l'étape 1 « La carte » est faite |
| WEB_CAO (PCB) | WEB_3D (conception) | la carte en STEP, composants compris | une référence, pour dessiner le boîtier autour |
| WEB_CAO (visionneuse IPC-2581) | WEB_ANTENNA, mode expert ou mode client | le modèle traduit (.json) | la carte ouverte |
| WEB_CAO (visionneuse IPC-2581) | WEB_3D (conception) | la carte en STEP, composants compris | une référence, pour dessiner le boîtier autour |
| WEB_ANTENNA | WEB_CAO (PCB) | le cuivre de l'antenne (motif de la recherche, ou carte dessinée sans ses plans de masse) et ses fentes | des zones, pistes, vias et découpes de zone sélectionnés, à l'origine des fichiers |
| WEB_ANTENNA | WEB_3D (conception) | une esquisse DXF : contour de la carte et cuivre de l'antenne | une esquisse, à extruder |
| WEB_3D (conception, menu Fichier) | WEB_CAO (PCB) | la pièce en STEP | le contour de la carte (sa plus grande face plane, découpes et trous) |
| WEB_3D (conception, menu Fichier) | WEB_ANTENNA | la pièce en STEP | une pièce à l'étape « Autour » (boîtier), ou l'antenne posée sur le port |
| WEB_3D (visionneuse, fenêtre Exporter) | WEB_CAO (PCB) / WEB_ANTENNA | les pièces cochées en STEP | le contour de la carte / une pièce à l'étape « Autour » |

Le fichier passe d'onglet à onglet (`postMessage`, code commun `lanceur/transfert.js`, recopié dans
chaque outil) ; l'onglet cible n'accepte qu'un fichier, de l'onglet qui l'a ouvert, sur le même
poste. Si le lanceur a dû donner à l'outil cible un autre port que d'habitude (port occupé), l'envoi
le retrouve sur les ports suivants.

## Utiliser depuis un autre appareil

Sur Raspberry Pi, le lanceur écoute sur le réseau local et n'ouvre pas de
navigateur (ailleurs : `--reseau`). Depuis la tablette, le téléphone ou le PC :

1. ouvrir l'adresse **Réseau** affichée dans le terminal (`https://<adresse>:8100/`) ;
2. saisir le **code d'appairage** à 6 chiffres affiché juste en dessous (une fois par
   appareil et par adresse du serveur).

En mode réseau, la connexion est **chiffrée (HTTPS)** quand la commande `openssl` est présente sur le poste (Raspberry Pi, Linux, macOS ; sous Windows, celle de Git) : une autorité propre au poste, créée une fois dans `~/.web_tools/tls/`, signe le certificat du serveur. Chaque appareil l'installe une fois, depuis le lien de la page du code (`/appairage/ca.pem`) ; sur iPad : Réglages › Profil téléchargé › Installer, puis Général › Informations › Réglages des certificats › activer. Comparer son empreinte SHA-256 avec celle du terminal. Sans `openssl` (ou avec `WEB_TOOLS_HTTP=1`), tout reste en HTTP et le terminal le dit.

## Projets et GitHub

`PROJETS/` est un dépôt git à part
([WEB_SUITE_PROJETS](https://github.com/pilou33620/WEB_SUITE_PROJETS)) :

```
PROJETS/
├── CAO/<projet>/
├── LIB_CAO/
├── ANTENNA/<projet>/
└── 3D/
```

- Le dépôt est **privé** : chaque poste doit être connecté une fois à votre compte GitHub.
  Sous Windows, une fenêtre de connexion s'ouvre toute seule. Sur un Raspberry Pi,
  le lanceur le propose dans son terminal au démarrage (ou, à tout moment :
  `bin/connexion_github --connecter`).
- Il est récupéré au démarrage et avant chaque lancement d'outil.
- À l'arrêt d'un outil, la page propose d'envoyer les modifications sur GitHub (message de
  commit demandé). Le bouton **⇧ Envoyer sur GitHub** reste tant que quelque chose attend.
- Dans WEB_CAO, **Enregistrer** (`Ctrl+S`) et **⇉ PCB** (exporter le schéma vers le PCB)
  écrivent seulement en local, dans `PROJETS/CAO/<projet>`. **Fichier → ☁ Sauvegarder le
  projet → GitHub** (`Ctrl+Maj+S`) enregistre puis envoie tout le projet en un seul commit,
  depuis n'importe quel appareil connecté.
- **Hors ligne**, l'envoi est enregistré localement et repart tout seul au retour de la connexion.
- **Conflit** : rien n'est fusionné automatiquement, le lanceur indique le dossier à régler.

**Connexion à GitHub** : sous Windows, Git Credential Manager s'en charge au premier envoi.
Sur Pi, le lanceur propose au démarrage de se connecter via `gh` : un code est à
saisir sur https://github.com/login/device, depuis n'importe quel appareil.

## Mises à jour

Au démarrage, puis toutes les 6 h, le lanceur **cherche** les mises à jour de WEB_SUITE et des outils ;
il n'en installe aucune tout seul. La page dit « 3 mises à jour disponibles » et propose
« Mettre à jour » sur la carte de l'outil (en haut de la page pour WEB_SUITE, qui redémarre ensuite) ; le
terminal l'affiche aussi. « Lancer » ouvre la version installée. Il faut arrêter l'outil avant de le
mettre à jour, et tous les outils avant de mettre à jour WEB_SUITE.
Un clic fait `git pull --ff-only` pour un clone git, ou prend la publication « binaires » pour l'archive
complète (voir *Installation*). Des fichiers modifiés sur le poste sont mis de côté, puis remis.
`PROJETS/` reste synchronisé automatiquement. Un outil lancé seul (`demarrer_<OUTIL>`) annonce ses mises
à jour dans son terminal, sans les installer.
`--sans-maj` : ne pas chercher les mises à jour.

## Options

```
bin/web_suite [--port 8100] [--racine DOSSIER] [--installer]
                    [--navigateur | --sans-navigateur] [--reseau | --local] [--sans-maj]
```

- `--port` : port du lanceur (8100 par défaut, le suivant s'il est pris).
- `--reseau` / `--local` : écouter sur le réseau local ou seulement sur ce poste.
- `--navigateur` / `--sans-navigateur` : forcer ou empêcher l'ouverture du navigateur.
- `--racine` : dossier des outils et de `PROJETS/`. `--installer` : menu de téléchargement seul.
- `?sans-intro` dans l'adresse saute l'animation.

## Claude Code (MCP)

L'ancien assistant IA intégré aux outils est retiré : Claude, par ce serveur MCP, fait son travail.

`bin/mcp_web_suite` branche Claude Code sur les outils du poste (serveur MCP, sans
dépendance). Les outils doivent déjà tourner. Sur le poste des outils :

```
claude mcp add -s user web_suite -- /chemin/vers/WEB_TOOLS/bin/mcp_web_suite
```

Depuis une autre machine, par SSH (clé SSH obligatoire, aucun port ouvert en plus) :

```
claude mcp add -s user web_suite -- ssh -T -o BatchMode=yes <utilisateur>@<poste> /chemin/vers/WEB_TOOLS/bin/mcp_web_suite
```

Puis `/mcp` dans Claude Code. Windows, clé SSH, dépannage : [DETAILS](lanceur/docs/DETAILS.md#claude-code-mcp).

**Depuis la page, sur n'importe quel appareil** : dans un outil lancé par WEB·SUITE, le bouton
« Claude » en bas à droite ouvre une zone « Demander à Claude ». Ce qu'on y écrit part au lanceur,
qui le passe à Claude Code **de ce poste**, avec le MCP web_suite seul (ni terminal ni fichiers) ;
la réponse s'affiche dans le panneau et les modifications arrivent en cartes. On peut joindre des
fichiers (bouton « Joindre », coller, glisser-déposer, bouton « Vue » pour l'image de l'onglet) : images,
PDF, fichiers texte (md, json, KiCad, csv…), 10 fichiers et 20 Mo par demande. Un menu choisit le
modèle (Opus, Sonnet, Haiku) et, à chaque ouverture, une ligne d'état dit si le lanceur et Claude
Code sont prêts (sans requête au modèle). Il suffit que Claude
Code soit installé sur le poste et connecté une fois (`claude` dans un terminal ; sur un Pi,
système 64 bits) : pas besoin de `claude mcp add` pour cela.
[SPEC-claude-pages](lanceur/docs/SPEC-claude-pages.md).

## Sécurité

- En mode réseau, tout autre appareil doit être appairé (jeton stocké dans un cookie).
  Le même appairage vaut pour les outils (WEB_CAO, WEB_ANTENNA, WEB_3D) : jeton et cookie
  sont partagés par les web tools du poste. Supprimer `~/.web_tools/jeton-reseau.txt`
  révoque tous les appareils.
- Le lanceur refuse les requêtes venant d'autres pages (en-tête `X-WebSuite`, contrôle du `Host`).
- Le serveur MCP n'appelle que `127.0.0.1` et refuse `/api/github`, `/api/envoyer`,
  `/api/identite`, `/api/ia` et `/api/appairer`, et ne fait que lire le lanceur : Claude ne
  publie rien sur GitHub, ne touche pas à la clé d'IA et ne lance ni n'arrête rien.
  Il ne fait que ce que tu peux faire à l'interface : il écrit dans une page par des gestes
  (clic, saisie, touche, souris), et ne lance aucun calcul openEMS. Seuls le routage, les paires,
  le dessin du schéma et l'ouverture d'un fichier 3D restent des outils qui écrivent.
- Dans les pages ouvertes, chaque écriture de Claude (une carte par geste) s'affiche dans le
  panneau « Claude » et n'est appliquée qu'à ton clic (sauf case « Appliquer directement » cochée
  dans l'onglet, décochée à chaque chargement, utile pour enchaîner). Seul le MCP de ce poste peut donner des
  ordres aux pages ; une page d'un autre site est refusée.

## Banc d'essai (web_bench)

`scripts\demarrer_web_bench.cmd` (Windows) ou `./scripts/demarrer_web_bench.sh` ouvre un banc d'essai visible.
Il fonctionne pour les trois outils : l'outil choisi s'ouvre en entier dans la page, un
**clic-partout** clique sur tous ses boutons et relève les erreurs JS, réseau et serveur, et
l'onglet **Bancs** lance ses bancs (scripts node `banc-*`, `cargo test`). L'outil tourne sur des dossiers temporaires :
tes projets et ta LIB ne sont pas touchés, et rien ne part sur GitHub ni dans openEMS. Chaque
rapport est gardé dans `web_bench/rapports/`, avec un `.md` détaillé à donner à Claude pour les
corrections. Détails : [web_bench/README.md](web_bench/README.md).

## Divers

- Journaux des outils : `lanceur/journaux/<outil>.log` (bouton **Journal**).
- `bin/maj_git` : état git de WEB_SUITE, des outils et de `PROJETS/`, avec
  commit / pull / push guidés.
- Tests : `cargo test --workspace` lance tout ce qui est en Rust — les tests unitaires (commun,
  ipc2581, lanceur, web_bench) et les bancs, qui pilotent les exécutables en boîte noire :
  `lanceur/tests/` (`banc_serveur`, `banc_dependances`, `banc_mcp`, `banc_savoir`, `banc_traces_ia` ;
  les deux derniers lisent aussi les dépôts des outils, quand ils sont clonés) et
  `web_bench/tests/banc_web_bench.rs`. Un seul banc : `cargo test -p web_suite_lanceur --test banc_mcp`.
  Reste `node lanceur/banc_pilote.js` (la page). La CI lance le tout.
