# WEB·SUITE — détails

Compléments au [README](../../README.md).

## Arborescence

```
WEB_TOOLS/                  <- ce dépôt
├── demarrer_WEB_SUITE.cmd / .sh  <- lance WEB·SUITE (seul celui du système reste visible)
├── scripts/                <- installer, demarrer_web_bench, binaires (.cmd / .sh)
├── bin/                    <- les exécutables (web_suite, installer, maj_git, mcp_web_suite, web_bench…)
├── lanceur/                <- src/ (lanceur, installateur, serveur MCP de Claude Code), pages
├── WEB_CAO/                <- clonés par l'installateur, chacun avec son dépôt git,
├── WEB_ANTENNA/               ignorés par le .gitignore de WEB_SUITE
├── WEB_3D/
└── PROJETS/                <- dépôt WEB_SUITE_PROJETS (cloné au démarrage)
    ├── projets.txt         <- liste des projets par outil, réécrite à chaque envoi
    ├── CAO/<projet>/       <- WEB_CAO --projets
    ├── LIB_CAO/            <- WEB_CAO --lib (catalogue, empreintes, symboles, modèles)
    ├── ANTENNA/<projet>/   <- WEB_ANTENNA --projets (les calculs openEMS ne sont pas envoyés)
    └── 3D/                 <- WEB_3D --projets
```

Au premier démarrage sans aucun outil, le lanceur pose la question de l'installateur
en console. La page propose aussi **Télécharger** sur chaque carte et un bouton pour tout
télécharger d'un coup. Sans git, les outils sont téléchargés en zip.

## Installation selon le système

- **Linux / Raspberry Pi** : `sudo apt install git`. Le lanceur et les outils sont des
  exécutables, téléchargés (ou compilés sur place avec `cargo`) par leurs scripts de démarrage.
- **openEMS (WEB_ANTENNA)** : l'outil lance les deux exécutables `openEMS` et `nf2ff`. Sous
  Windows, l'installateur (`scripts\installer.cmd antenna`, ou le bouton **Installer openEMS** de la
  carte) télécharge l'archive binaire openEMS v0.0.36 (~50 Mo) dans `WEB_ANTENNA/openEMS/`.
  Ailleurs, ces deux exécutables doivent être dans le `PATH`.

## Appairage d'un appareil

En mode réseau, le lanceur exige un jeton de tout appareil autre que le serveur.

- L'appareil ouvre `https://<adresse>:8100/` (`http://` sans openssl) et saisit le **code d'appairage** à 6 chiffres
  affiché dans le terminal du serveur. Le bon code lui donne le jeton, rangé dans un cookie
  valable un an.
- Le code sert une fois et vit 10 minutes ; 5 erreurs l'annulent avec une minute
  d'attente. Chaque nouveau code s'affiche dans le terminal, une série d'essais s'y voit.
- Le cookie vaut pour une adresse : si celle du serveur change (partage de connexion, 4G,
  autre Wi-Fi), on ressaisit un code.
- L'adresse complète `?jeton=…`, toujours affichée, marche aussi sans code.
- Le jeton est **partagé par tous les web tools du poste** (`~/.web_tools/jeton-reseau.txt`,
  caisse `commun` (module `appairage`), prise par WEB_CAO, WEB_ANTENNA et WEB_3D) et le
  cookie porte le même nom partout : un appareil appairé au lanceur l'est aussi pour les
  outils (un navigateur envoie le cookie à tous les ports de l'adresse), et inversement.
  L'ancien `lanceur/jeton-reseau.txt` est repris une fois. Supprimer le fichier partagé en
  crée un neuf au prochain démarrage et oblige à réappairer tous les appareils.
- WEB_CAO y est lancé avec `--projets-reseau` pour que ses projets et la LIB restent
  accessibles depuis l'autre appareil (confinés à `PROJETS/`).

## Mises à jour

Chaque dépôt garde son propre git. Le lanceur cherche les mises à jour (`git fetch`) au démarrage puis
toutes les 6 h, en parallèle et en fond ; rien n'est installé sans un clic.

- **« Mettre à jour » sur une carte** (`POST /api/maj {"id": "web_cao"}`) : `git pull --ff-only
  --autostash`. Des fichiers modifiés sont mis de côté puis remis ; en conflit, ils restent dans
  `git stash list` et la carte le dit. Refusé tant que l'outil tourne. L'exécutable suit au prochain
  « Lancer » (`scripts/binaires`).
- **« Mettre à jour WEB·SUITE »**, en haut de la page (`"id": "web_suite"`) : même chose, puis le lanceur
  sort en 75 et `demarrer_WEB_SUITE` le relance ; la page se recharge seule. Refusé tant qu'un outil
  tourne : le redémarrage l'arrêterait.
- **Les outils** sont toujours lancés avec `--sans-maj` : c'est le lanceur qui cherche. Lancés seuls,
  ils annoncent leurs mises à jour dans leur terminal, sans les installer.
- **`scripts/binaires`** ne télécharge un exécutable que si celui du poste est plus ancien que les pages.
  L'exécutable publié est toujours le dernier de `main` : il peut être plus récent que les pages.
- **Terminal** : une ligne pour WEB_SUITE et une par outil, par exemple
  `WEB_CAO  installé · 2 mises à jour disponibles.`, `installé · À jour.` ou
  `GitHub injoignable : mise à jour ignorée.`. Un outil qui dépasse 30 s s'affiche plus bas
  dès qu'il a fini.

## Synchronisation de PROJETS

- **Au démarrage**, le lanceur clone `PROJETS/` (ou le crée en local si GitHub est vide ou
  injoignable), puis le met à jour (`pull --rebase`). Un `PROJETS/` déjà rempli mais sans
  git est cloné à côté : ses fichiers absents de GitHub y sont ajoutés, et l'ancien dossier
  reste en sauvegarde (`PROJETS.avant-git-<date>`).
- **Dépôt privé** : WEB_SUITE_PROJETS est privé, git doit donc être connecté au compte
  GitHub pour le cloner, le tirer et l'envoyer. Sous Windows, Git Credential Manager ouvre
  sa fenêtre de connexion. Sur un Pi, le lanceur le propose dans son terminal au
  démarrage (`gh auth login` + `gh auth setup-git`), ou à tout moment avec
  `bin/connexion_github --connecter`. Tant que le poste n'est pas
  connecté, `PROJETS/` reste un simple dossier (pas de dépôt local sans lien avec GitHub) et
  la page l'indique ; il est cloné dès la connexion, ce qui a été créé entre-temps est gardé.
- **Avant chaque lancement d'outil**, il tire à nouveau. L'outil est lancé pointé sur ses
  dossiers de `PROJETS/`.
- **À l'arrêt d'un outil**, s'il a des modifications, la page demande un message de commit
  puis envoie (commit + pull + push) ses seuls dossiers. Annuler remet à plus tard : le
  bouton **⇧ Envoyer sur GitHub** reste tant qu'une modification ou un commit attend.
- **Fins de ligne et zip** : `.gitattributes` (`* text=auto`) normalise le dépôt entre
  systèmes ; les `.zip` de `LIB_CAO` ne sont pas envoyés (leur contenu déballé, si).
- **Identité git** : si git ne connaît ni nom ni e-mail, la page les demande au premier
  envoi et les enregistre dans la config du dépôt `PROJETS` seulement.
- **Conflit** : le lanceur annule le rebase et indique le dossier où régler la situation
  à la main. git y tourne en `LC_ALL=C` (un git traduit ne trompe pas la détection), et
  PROJETS n'est jamais laissé en plein rebase.
- **Hors ligne** : le commit est fait sur le poste et rien n'est perdu. Le lanceur renvoie
  ce qui attend dès son démarrage, puis toutes les minutes (jusqu'à 5 minutes d'intervalle
  si la connexion tarde). La page affiche « ⏳ n enregistrement(s) pas encore sur
  GitHub », puis confirme l'envoi. Seuls les enregistrements déjà commités partent ainsi :
  des modifications jamais envoyées attendent le prochain envoi.

## Enregistrer depuis un autre appareil

Cas typique : le serveur est un Raspberry Pi ou un PC, et l'on
travaille depuis une tablette, un téléphone ou un autre poste.

**Une fois, sur le serveur** : connecter git à GitHub. Sous Windows, Git Credential Manager
s'en charge au premier envoi. Sur le Pi, le lanceur le propose au démarrage :

```
  GitHub : ce serveur n'est pas encore connecté à votre compte.
  Se connecter maintenant ? [O/n, j = ne plus demander] :
```

Entrée : il installe `gh` s'il manque (`pkg install gh` ou `sudo apt-get install gh`),
lance `gh auth login` (code à 8 caractères à saisir sur https://github.com/login/device
depuis n'importe quel appareil), puis `gh auth setup-git`. Le nom et l'e-mail des commits
sont pris au compte GitHub. `n` remet la question au prochain démarrage, `j` ne la pose
plus (supprimer `PROJETS/.git/websuite-sans-github` pour la retrouver). Le terminal peut
être une session SSH. À la main : `gh auth login` puis `gh auth setup-git`.

**Ensuite, depuis l'appareil** :

1. ouvrir l'adresse **Réseau** du lanceur et, si besoin, saisir le code d'appairage ;
   lancer WEB_CAO ;
2. ouvrir ou créer le projet : il vit sur le serveur, dans `PROJETS/CAO/<projet>/` ;
3. dans l'éditeur, **Fichier → ☁ Sauvegarder le projet → GitHub** (`Ctrl+Maj+S`, ou
   « Projet → GitHub » ajouté à la roulette tactile) : le document ouvert est enregistré,
   puis tout le projet part en un seul commit.

C'est le lanceur qui envoie (`CAO/` et `LIB_CAO/`) : WEB_CAO lui relaie la demande. Le
relai exige le même jeton que le lanceur (porté par le cookie d'appairage) ; un appareil
non appairé ne peut donc pas pousser avec les identifiants du serveur. **Enregistrer**
seul (Ctrl+S, ou 💾 de la roulette) et l'export du schéma vers le PCB (**⇉ PCB**) écrivent
sur le serveur sans rien envoyer : une retouche de dernière minute ne fait pas de commit.

## Fonctionnement du lanceur

- Il n'écoute que sur `127.0.0.1` (sauf `--reseau`, défaut sur Pi) et refuse les
  requêtes d'action sans l'en-tête `X-WebSuite`. Il refuse aussi tout en-tête `Host` qui
  n'est ni une adresse IP, ni `localhost`, ni le nom du poste (protection contre le DNS
  rebinding).
- Les outils sont démarrés avec `--local --sans-navigateur`, plus `--sans-pause` pour WEB_CAO et
  WEB_3D (sans `--local` en mode réseau) sur leur port habituel (CAO 8000, ANTENNA 8732, 3D 8139) ou le suivant s'il est
  pris, avec `--projets` / `--lib` vers `PROJETS/`.
- La page ne rejoue pas l'intro quand on recharge l'onglet ; le bouton **↻ Intro** la relance.
- Fermer la fenêtre de WEB_SUITE (ou Ctrl+C) arrête les outils lancés depuis elle. Sous
  Linux, fermer le terminal (SIGHUP) ou `kill` (SIGTERM) aussi.

## Claude Code (MCP)

L'exécutable `bin/mcp_web_suite` (Rust, `lanceur/src/mcp/`) est un serveur MCP stdio :
Claude Code le lance lui-même et lui parle sur stdin/stdout. Il appelle les outils sur
`127.0.0.1`, à leur port du catalogue (CAO 8000, ANTENNA 8732, 3D 8139, lanceur 8100),
ou au port décalé que le lanceur annonce dans `/api/etat` quand le premier était pris ;
depuis la boucle locale, aucun jeton n'est demandé. La suite est décrite dans
[SPEC-mcp.md](SPEC-mcp.md).

Outils MCP (`etat` dans `lanceur/src/mcp/mod.rs`, les autres dans `api_outils.rs`, voir
[SPEC-mcp-api-outils.md](SPEC-mcp-api-outils.md)) :

- `etat` : qui tourne, sur quel port.
- WEB_CAO, lecture : `cao_projets`, `cao_projet_lire`, `cao_doc_lire` (schéma, PCB,
  IPC-2581 ; `parties` pour n'en lire qu'un morceau), `cao_ressource_lire` (image, PDF ou texte
  rangé dans `ressources/` ou `datasheets/` du projet, que `cao_projet_lire` liste), `cao_solveurs` (état des solveurs que la page lit : EM, œil, IPC-2581),
  `cao_profils`, `cao_profil_lire`.
- LIB, lecture : `lib_composants` (recherche et pagination dans le catalogue),
  `lib_fichiers`, `lib_fichier_lire`, `lib_parasites`.
- pcbparts.dev, par le relais de WEB_CAO : `pcbparts_outils`, `pcbparts_appeler` (seulement
  la liste blanche de WEB_CAO).
- WEB_ANTENNA : `antenna_projets`, `antenna_calculs`, `antenna_projet_lire` (le projet
  ouvert, s'il a un onglet ; `GET /api/projet/lire`, qui ne change pas le projet courant),
  `antenna_openems_etat`, `antenna_openems_suivre`, `antenna_openems_champs`.
- WEB_3D : `web3d_projets` (comme la page : sans les annexes `.mtl` et images).
- Pages ouvertes (canal de pilotage, `pilote.rs`, voir
  [SPEC-mcp-canal-pilote.md](SPEC-mcp-canal-pilote.md)) : `pilote_onglets` (onglets ouverts sur
  ce poste et les appareils appairés), `pilote_capture` (image du canevas), `pilote_suivre`,
  `pilote_interface_lire` et `pilote_interface` (l'écriture dans une page, comme Claude in Chrome :
  liste des contrôles visibles, puis clic, saisie, raccourci clavier ou geste souris au canevas ; un geste
  est une écriture à carte, directe interrupteur allumé, le mode pratique pour enchaîner des gestes),
  `cao_calcul` (lance une analyse dans la page PCB ou la visionneuse et rend son rapport).
  Décision du 2026-11-04 : Claude ne fait que ce que l'utilisateur peut faire à l'interface. Seuls le
  routage, les paires, le dessin du schéma et `web3d_ouvrir` restent des outils qui écrivent ; le reste
  passe par des gestes (la fiche `SKILL` du skill web-suite dit lesquels).
- Page WEB_3D (`registre_3d.rs`, voir [SPEC-mcp-registre-3d.md](SPEC-mcp-registre-3d.md)) :
  `web3d_scene` (fichiers et pièces : uuid, chemin, nom), `web3d_vue` (vue standard, cadrage,
  capture), `web3d_visibilite`, `web3d_coupe`, `web3d_mesurer` (dimensions d'une pièce ou d'un fichier, volume et
  surface jusqu'à 800 000 triangles comme la fiche ; distance avec cote, que l'effacement de la mesure
  ou la fermeture retirent aussi ; faces, ce que montre la fiche de la mesure), `web3d_collisions` ; en
  carte : `web3d_ouvrir` (fichiers de PROJETS/3D, annulable). Distance, faces et coupe sur une face
  refusent une pièce masquée. Deux préférences s'écrivent, comme par les contrôles de la page : la
  projection (`web3d_vue`) et la tolérance des collisions affichées (`web3d_collisions` avec `afficher`).
  Ranger le STEP d'une pièce dans PROJETS est un geste : `#bRangerPiece` et son champ de nom, dans
  « Exporter une pièce » (`#bExportPiece`).
- Pages WEB_CAO (`registre_cao.rs`, voir [SPEC-mcp-registre-cao.md](SPEC-mcp-registre-cao.md)) :
  `cao_schema_lire` (feuilles, composants, composant, nets, net : tout le document),
  `cao_pcb_lire` (empilage, classes, composants, composant, nets, net, drc), `cao_ipc_lire`
  (visionneuse), `cao_sim_lire` (simulations, une partie d'un rapport), `cao_thermique` (échauffement estimé des
  composants), `cao_vue` (cadrer,
  surligner, feuille, couches, ajuster, capture), `cao_drc` (lance le DRC). Lectures et vue
  seulement : rien n'est écrit dans le projet. Les lectures sont celles de
  `WEB_CAO/commun/lecture-cao.js`, reprises de l'ancien assistant IA de la page. Seule exception : la visibilité des couches du PCB
  fait partie du fichier, comme l'œil du panneau ; elle part avec le prochain Enregistrer.
  Surligner un net le met en avant sans sélectionner son routage.
- Dessin du schéma (`ecriture_cao.rs`, `cao_schema_dessiner`, voir [SPEC-mcp-dessin-schema.md](SPEC-mcp-dessin-schema.md)) :
  une liste de 40 opérations au plus, en une carte. Les opérations : poser (symbole intégré
  ou ligne du catalogue), relier broche à broche, étiqueter (local, global, VCC, GND),
  déplacer, tourner, miroir, supprimer, supprimer_fil, feuille (créer, renommer), renuméroter.
  La page joue le lot puis le défait avant de montrer la carte ; elle refuse un fil qui
  relierait d'autres broches que celles demandées. Une étape Ctrl+Z. Code de page :
  `WEB_CAO/editeur-schematique/js/28-dessin-pilote.js`, sur le socle `WEB_CAO/commun/ecriture-cao.js`.
- Page WEB_ANTENNA (`registre_antenna.rs`, voir [SPEC-mcp-registre-antenna.md](SPEC-mcp-registre-antenna.md)) :
  `antenna_lire` (conception, résultats, courbe, balayage, audit avec ses corrections, que le bouton
  Contrôles `#bAudit` du panneau Assistant montre aussi, réglages, carte importée), `antenna_vue` (2D/3D,
  maillage, onglet de résultats, point de balayage, étape, panneau ; capture de la carte, de la 3D ou
  des courbes) et `antenna_openems_chiffrer` (`quoi` : modèle, balayage, tableau S, script ; le modèle de
  la page, sans argument `document`, par les routes de ses devis). Rien n'est
  écrit, aucune préférence, jamais de calcul lancé : écrire se fait par des gestes. Lectures de la page : `WEB_ANTENNA/js/29-lecture-antenna.js`.
- Routage (`routage.rs`, voir [SPEC-mcp-routage.md](SPEC-mcp-routage.md)) : `cao_router` (routes
  par points de passage, changement de couche par via, vias seules ; 20 routes par carte),
  `cao_paire` (paire différentielle déclarée) et `cao_score` (routage, placement). `cao_pcb_lire` donne aussi `liaisons` et `zone` pour
  préparer les points ; `cao_chemin` (module chemin-auto, `40-chemin-auto.js`) les propose,
  par un chercheur A* sur grille, sans rien écrire (une paire aussi, vias de paire comprises). La page joue le lot puis le défait, montre un aperçu en pointillés et,
  au clic, charge le résultat vu en une étape Ctrl+Z. Une route bloquée ne laisse rien.
  Code de page : `WEB_CAO/editeur-pcb/js/37-routage-pilote.js`.
- Composants de la LIB (`composants.rs`, voir [SPEC-mcp-composants.md](SPEC-mcp-composants.md)),
  dans la page Gestion LIB ouverte : `lib_empreinte_generer` (IPC-7351B : chip, SOT, SOIC,
  TSSOP, MSOP, QFN, DFN, DIP, barrette), `lib_empreinte_verifier`, `lib_kicad_convertir`
  (kicad_mod de 200 Ko au plus) et `lib_brochage_verifier` calculent sans rien écrire ; la LIB
  s'écrit à l'interface de Gestion LIB.
  Code de page : `WEB_CAO/gestion-lib/js/08-pilote-lib.js`, `WEB_CAO/commun/composants-lib.js`.

**L'ancien assistant IA.** Les assistants IA intégrés aux pages de WEB_CAO
(schéma, PCB, visionneuse, Gestion LIB) et de WEB_ANTENNA sont retirés : Claude, par ce MCP, fait leur
travail. Les deux serveurs n'ont plus de route de clé ; le MCP continue de refuser `/api/ia`.
`lanceur/tests/banc_traces_ia.rs` vérifie en CI qu'il n'en reste aucune trace.

**Le savoir métier.** Le skill `web-suite` (`.claude/skills/web-suite/`, voir
[SPEC-mcp-savoir-metier.md](SPEC-mcp-savoir-metier.md)) dit quel outil prendre pour quelle tâche.
Il a une fiche par métier : PCB (IPC-2152, classes, paires, retour), simulation depuis une
datasheet, composants (IPC-7351B, pcbfp-1, brochage), schéma, routage et antennes. Claude
Code le charge dans le dépôt web_suite ; ailleurs (Windows en SSH), le serveur MCP envoie un
résumé dans sa réponse `initialize` (`instructions`) et sert les fiches par l'outil `savoir_lire`. Les règles des anciennes consignes de l'assistant IA
y sont suivies une à une dans [savoir-trace.md](savoir-trace.md), et `lanceur/tests/banc_savoir.rs`
vérifie que ce que les fiches citent existe.

Les règles de conception d'une pièce 3D sont un seul fichier, `WEB_3D/regles-conception.md` : `savoir_lire`
le sert comme fiche `conception-3d`, et la page de conception le montre par son lien *Règles*, pour Claude in Chrome.
Cette page est sur le canal de pilotage (page `conception`) : gestes et capture, comme les autres pages ; `web3d_regles` y lance le
contrôle des règles vérifiables (bouton Règles de l'onglet Inspecter), les autres outils `web3d_*` ne visent que la visionneuse.

Les règles de conception électronique (schéma et PCB, base IPC CID/CID+) sont les chapitres de `WEB_CAO/docs/regles/` :
`savoir_lire` les sert, `index.md` d'abord, comme fiche `conception-electronique`, et la consigne de session impose de les lire
avant de concevoir un schéma ou un PCB. WEB_CAO en tire la page `docs/regles/regles.html`, que l'Éditeur schématique et l'Éditeur PCB
montrent par leur lien 📏 Règles, pour Claude in Chrome. `cao_regles` lance le contrôle des règles vérifiables sur l'onglet schéma ou PCB.

**Le panneau « Claude ».** Chaque page des outils a, en bas à droite, un bouton « Claude ».
Une écriture proposée par Claude s'y affiche en carte, avant → après, avec Appliquer et
Refuser : rien ne change avant le clic. La case « Appliquer directement (cet onglet) »
saute la carte ; elle est éteinte à chaque chargement de la page. Une écriture appliquée
se défait par Ctrl+Z dans l'éditeur qui a un historique (schéma), sinon par le bouton
Annuler de la carte, qui refuse si quelque chose a changé depuis. Un seul onglet par outil
et par navigateur tient la connexion au serveur et relaie les autres.

Au-delà de 100 Ko, une réponse devient un résumé (clés, tailles, extrait). Le MCP ne
supprime rien, ne lance aucun calcul hors de la page (`cao_calcul` lance une analyse dans la page
PCB ou la visionneuse, comme son bouton), n'ouvre ni ne ferme de projet ANTENNA, ne touche
ni aux racines de projets ni au catalogue LIB entier.

**Sur le poste des outils** (Linux, Pi) :

```
claude mcp add -s user web_suite -- /home/pilou/Documents/web_suite/bin/mcp_web_suite
```

Windows, outils sur le même PC : `claude mcp add -s user web_suite -- C:\chemin\WEB_TOOLS\bin\mcp_web_suite.exe`.

**Depuis Windows vers le Pi, par SSH** : le MCP tourne sur le Pi, SSH ne fait que
transporter stdin/stdout. Aucun port à ouvrir, et le trafic est chiffré.

1. Client OpenSSH présent ? `ssh -V` dans PowerShell. Sinon : Paramètres → Applications →
   Fonctionnalités facultatives → **Client OpenSSH**.
2. Clé SSH (une fois) : `ssh-keygen -t ed25519`, puis copier la clé publique sur le Pi :
   `type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh pilou@<pi> "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"`.
3. Vérifier : `ssh -T -o BatchMode=yes pilou@<pi> echo ok` doit afficher `ok` **sans
   demander de mot de passe**. Le MCP passe par stdin : une invite de mot de passe le
   bloquerait, `BatchMode=yes` le fait échouer net à la place.
4. Ajouter :
   `claude mcp add -s user web_suite -- ssh -T -o BatchMode=yes pilou@<pi> /home/pilou/Documents/web_suite/bin/mcp_web_suite`

**Depuis la page** (zone « Demander à Claude » du panneau) : le lanceur lance lui-même
`claude -p` avec le MCP web_suite, dans le dépôt web_suite ; rien à ajouter. Si la page répond
« Claude Code n'est pas installé », donner son chemin au lanceur par `WEB_SUITE_CLAUDE`. Si elle
répond « Aucun lanceur WEB·SUITE ne répond », l'outil a été lancé seul, sans WEB·SUITE. Voir
[SPEC-claude-pages.md](SPEC-claude-pages.md). Une pièce jointe refusée dit pourquoi dans le
panneau : fichier binaire (zip, docx…), image que le navigateur ne sait pas lire, plus de
10 fichiers, 20 Mo ou 400 000 caractères de texte. La ligne d'état en haut du panneau, testée à
chaque ouverture, dit ce qui manque (lanceur, installation, connexion). Sous Windows,
l'installeur officiel (`irm https://claude.ai/install.ps1 | iex`) met `claude.exe` dans
`%USERPROFILE%\.local\bin`, que le lanceur cherche même hors de son PATH.

**Dépannage** : `/mcp` affiche l'état de la connexion. Si elle échoue par SSH, un
`.bashrc` du Pi qui écrit quelque chose (un `echo`) pollue stdout : le déplacer dans
`.profile` ou le limiter aux shells interactifs. Essai à la main :
`printf '{"jsonrpc":"2.0","id":1,"method":"ping"}\n' | bin/mcp_web_suite`
doit rendre `{"jsonrpc": "2.0", "id": 1, "result": {}}`.

## Tests

Tout est en Rust, sauf le banc de la page : `cargo test --workspace` lance les tests unitaires et
les bancs. Les bancs sont les tests d'intégration de `lanceur/tests/` : ils pilotent les exécutables
en boîte noire, dans un dossier temporaire (`tests/commun/` : lancer un exécutable, requêtes HTTP,
dialogue JSON-RPC sur stdio, faux outil HTTP). Un seul banc :
`cargo test -p web_suite_lanceur --test banc_mcp` (`-- --nocapture` pour voir son bilan).

Tests unitaires (dans `src/`) :

- `lanceur/src/projets/essais.rs` : deux postes et un faux GitHub (dépôt nu) — création,
  identité git manquante, envoi, clonage sur l'autre poste, `projets.txt`.
- `lanceur/src/connexion_github.rs` : la connexion à GitHub au démarrage, sans réseau.
- `commun/src/appairage/essais.rs` : code, jeton et cookie partagés par les web tools.
- `commun/src/pilote/essais.rs` : le serveur du canal de pilotage (file, long-poll, ciblage par
  dernier focus, redistribution, ordres réservés à ce poste, autre origine refusée).
- `lanceur/src/mcp/mod.rs`, `lanceur/src/claude_pages.rs`, `lanceur/src/outils/essais.rs` : la porte
  du MCP vers les outils, le panneau « Claude » des pages et ses demandes passées à Claude Code,
  les journaux et openEMS.

Bancs (`lanceur/tests/`) :

- `banc_serveur` : `Host` étranger, `X-WebSuite`, taille des requêtes,
  jeton du mode réseau (refus, cookie, poste local exempté), code d'appairage (usage
  unique, cinq erreurs puis pause), HTTPS, mise à jour de WEB_SUITE annoncée puis demandée.
- `banc_dependances` : un outil dont le `demarrer_<NOM>` est là est installé, sans rien d'autre
  à installer, et aucune question openEMS n'est posée hors Windows.
- `banc_traces_ia` : plus aucune trace de l'ancien assistant IA, ici et dans les clones des outils.
- `banc_savoir` : ce que citent les fiches du skill existe, et le relevé des consignes est relu
  dans les clones des outils (dans web_suite, ou à côté de lui comme en CI ; sans clone, non relu).
- `banc_mcp` : serveur MCP en sous-processus — protocole (initialize,
  ping, erreurs), outil `etat` face à un faux WEB_CAO, outil arrêté signalé ; outils d'`api-outils` face
  à un faux outil qui note chaque requête (bonne route et bonne méthode, garde-fous qui
  refusent sans écrire, résumé sous 100 Ko, jamais `…/lancer`) ; outils du canal de pilotage
  face à un faux outil (commande déposée, en attente, refusée, capture en image). Les routes
  `/api/github`, `/api/envoyer`, `/api/identite`, `/api/ia`, `/api/appairer` refusées et le lanceur
  en lecture seule : tests unitaires de `lanceur/src/mcp/mod.rs`.

Hors Rust :

- `node lanceur/banc_pilote.js` : la page (un seul relais, changement de relais sans perte,
  cartes, interrupteur, Annuler si rien n'a bougé, aucun texte de Claude lu comme du HTML).
  Il affiche `OK` si tout passe.
