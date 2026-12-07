# Backlog Fanal

Chaque ticket est une tranche verticale : il livre quelque chose qui marche de bout en bout (base, API, écran, tests). On les traite dans l'ordre, un par session.

Statuts : `à faire`, `en cours`, `fait`. L'agent met à jour le statut et coche les critères à la fin du ticket.

Rappel pour chaque ticket qui touche un écran : textes repris des maquettes, jetons du design system, versions ordinateur d'abord (tablette et mobile au T22 sauf mention contraire), test axe sans violation sérieuse.

## Phase 1 : socle

### T01 Monorepo et outillage
Statut : fait
Architecture : « Organisation du code, tests et CI ».
- [x] `git init`, `.gitignore`, `.editorconfig`, `.nvmrc`, `README.md` minimal.
- [x] Workspaces pnpm : `apps/web` (Vite React TS), `packages/ui`, `packages/tokens`, tous `private: true` avec une version.
- [x] `apps/api` : projet uv, FastAPI, route `GET /health` qui renvoie `{"status":"ok"}`, test pytest.
- [x] ESLint, Prettier, tsc strict, Ruff, mypy configurés ; scripts racine `lint`, `typecheck`, `test`, `dev`.
- [x] `docker-compose.yml` avec Postgres 16 ; `.env.example` pour web et api.
- [x] La section « Commandes » de `CLAUDE.md` est à jour.
- [x] Premier commit local. Ne pas créer le dépôt distant sans accord.

### T02 Intégration continue
Statut : fait
- [x] Workflow GitHub Actions sur les PR : install avec cache, lint, typecheck, tests web, tests api avec un service Postgres.
- [x] Workflow release-please (Node et Python) prêt mais sans publication npm.
- [x] Badge CI dans le README.
- [x] Le workflow passe sur une PR de test (une fois le dépôt distant créé par Adam).

### T03 Jetons, thème et kit UI avec Storybook
Statut : fait, découpé en quatre sous-étapes (une par session)
Design system : `tokens.json`, `components/*/README.md`, `components/reference-classes.css`.

#### T03a Thème et polices
Statut : fait
- [x] Script qui génère depuis `tokens.json` le contrat de thème vanilla-extract (`createThemeContract`) et les thèmes clair et sombre. Le script tourne en `prebuild` ; un test échoue si un jeton manque. (Le module généré est commité ; `pnpm build` le régénère en premier, et un test échoue s'il n'est plus à jour.)
- [x] Polices Space Grotesk et Inter chargées (auto hébergées).

#### T03b Storybook, styles globaux, icônes et logos
Statut : fait
- [x] Storybook 11 (ADR 0007) : bascule clair et sombre, addon a11y, page des jetons. (Chaque story passe aussi axe dans Vitest.)
- [x] Reset et styles globaux (polices, fond, focus visible).
- [x] Icônes de `assets/Icons` et logos exposés en composants React. (Contour du logo sur fond sombre : jeton `on-nav`, la teinte #E4E6E2 des maquettes n'ayant pas de jeton dédié.)

#### T03c Composants d'affichage
Statut : fait
- [x] Button, IconButton, TextField, NetworkBadge, StatusPill, Card, NavItem dans `@fanal/ui`. (Les deux formes de TextField et de StatusPill sont deux composants : TextField et TextArea, StatusPill et CalendarEvent ; Card a son CardStat.)
- [x] Une story par variante et par état, addon a11y sans violation ; tests Vitest (clavier, désactivé).

#### T03d Composants interactifs
Statut : fait
- [x] AccountChip, SegmentedControl, CharCounter, plus Dialog (fenêtre modale accessible) et Toast. (Les deux formes de CharCounter sont deux composants : CharCounter, la pastille, et CharMeter, la jauge. Dialog repose sur le `<dialog>` natif.)
- [x] Une story par variante et par état, addon a11y sans violation ; tests Vitest (clavier, désactivé, compteur qui passe en erreur au delà de la limite).

### T04 Coquille de l'application
Statut : fait, découpé en quatre sous-étapes (une par session)
Maquettes : Sidebar, TabletRail, MobileTabBar, NotFound, ServerError, SystemFeedback.

#### T04a Routes et navigation
Statut : fait
- [x] TanStack Router avec la table des routes de `docs/maquettes/README.md` ; pages vides avec titre pour celles qui ne sont pas encore faites. (Route `/menu` ajoutée à la table pour l'onglet Menu, avec l'accord d'Adam.)
- [x] Mise en page connectée : barre latérale (lien actif, bouton Nouvelle publication, carte espace de travail), rail tablette et barre d'onglets mobile selon la largeur. (Session de démo de la maquette tant que l'API ne la sert pas.)

#### T04b Pages d'erreur et messages système
Statut : fait
- [x] Page introuvable, page d'erreur serveur (frontière d'erreur React), toasts et bannières de SystemFeedback. (Bannière réseau sans « Réessayer » ni nombre de modifications synchronisées jusqu'au T04c, avec l'accord d'Adam.)

#### T04c Données et client API
Statut : fait
- [x] TanStack Query configuré, client API typé branché (`pnpm api:types`), MSW actif en développement et en test. (Client openapi-fetch, ajouté avec l'accord d'Adam. Le service worker de MSW est servi par son plugin Vite et absent du build de production. Seule route de l'API pour l'instant : `GET /health`.)
- [x] Bannière réseau branchée sur TanStack Query : « Réessayer » relance les requêtes en pause, et le retour en ligne compte les modifications synchronisées (« De nouveau en ligne. 2 modifications synchronisées. »). Une erreur 5xx de l'API ouvre la page d'erreur serveur. (« Réessayer » interroge `GET /health` : si l'API répond, les requêtes en pause repartent. Singulier « 1 modification synchronisée. » absent de la maquette. Une erreur 5xx sur une écriture n'ouvre pas cette page : l'écran l'annoncera dans un toast, avec l'accord d'Adam.)

#### T04d Parcours Playwright
Statut : fait
- [x] Test Playwright : navigation entre toutes les entrées de la barre latérale. (Chromium en taille ordinateur, sur le build de production servi par `vite preview`, avec axe sur chaque page et un job E2E dans la CI. Le lien du profil de la carte se nomme « Camille Roux, Mon profil », dans l'ordre affiché, au lieu du « Mon profil, Camille Roux » de la maquette (WCAG 2.5.3), avec l'accord d'Adam. La marque des pages d'erreur passe dans un repère `banner`.)

### T05 Premier déploiement
Statut : fait, découpé en cinq sous-étapes : les deux premières se font sans compte en ligne, les suivantes attendent `docs/setup-comptes.md`
Architecture : « Hébergement et coûts ».

#### T05a Image de l'API et scripts d'infrastructure
Statut : fait
- [x] Dockerfile de l'API (image légère, utilisateur non root), script `infra/deploy-api.sh` pour Cloud Run en europe-west1. (Image construite et démarrée dans la CI, qui vérifie `/health` et l'utilisateur. `infra/setup-wif.sh` est prêt pour Adam. Les deux scripts ont un mode `--dry-run` ; aucun n'a été lancé sur un compte.)

#### T05b Sentry et santé de l'API
Statut : fait
- [x] Sentry branché sur le front et l'API (DSN en secret), inactif sans DSN. (Le front charge le SDK à part, seulement avec un DSN : 31 ko compressés, rien sans DSN. Une erreur de page part avec la référence affichée à l'utilisateur. Aucune donnée personnelle ni trace de performance, pour rester dans l'offre gratuite.)
- [x] Le front affiche la réponse de `GET /health` dans la console de développement. (Le CORS de l'API, prévu au T07, arrive ici : sans lui, le navigateur ne laisse pas le front lire la réponse en production. `CORS_ORIGINS` liste les origines permises, aucune par défaut.)

#### T05c Déploiements
Statut : fait
Prérequis : `docs/setup-comptes.md` fait par Adam, `infra/setup-wif.sh` lancé par Adam.
- [x] Front et Storybook déployés sur Cloudflare Pages, sous domaines fanal et storybook. (PR #110 ; fanal.issoufi.fr et storybook.issoufi.fr répondent.)
- [x] Workflow de déploiement sur `main` avec Workload Identity Federation ; prévisualisations par PR. (`deploy.yml` après une CI verte de `main`, `preview.yml` sur chaque PR, vérifiés sur les PR #112 et #114.)
- [x] `GET /health` répond en production. (Sur l'adresse Cloud Run, vérifiée par `infra/deploy-api.sh` à chaque déploiement, et sur api.fanal.issoufi.fr depuis le 6 décembre 2026 : `infra/map-api-domain.sh` a demandé issoufi.fr vérifié pour le compte Google de gcloud, puis un CNAME `api.fanal` vers `ghs.googlehosted.com` sur Cloudflare.)
- [x] E-mails envoyés par Resend (clé dans Secret Manager) au lieu d'être écrits dans les logs (T08a). Aucun e-mail aux adresses de la démo (`@maisonlumen.fr`) : voir `docs/demo.md`, « No real delivery » (T21a).
- [x] Tâche Cloud Scheduler chaque minute sur `POST /internal/dispatch`, avec un jeton OIDC d'un compte de service dédié ; `SCHEDULER_AUDIENCE` et `SCHEDULER_SERVICE_ACCOUNT` sur Cloud Run (ajouté au T13b, voir `docs/deployment.md`, à valider par Adam). (Avec l'accord d'Adam, toutes les 15 minutes puis toutes les heures depuis le T05d, Cloud Tasks réveillant le répartiteur à l'heure de chaque tâche : ADR 0009. Compte `fanal-scheduler`.)
- [x] Tâches Cloud Scheduler chaque matin sur `POST /internal/collect-stats` (T19a) et chaque nuit sur `POST /internal/demo-reset` (T21a), avec le même compte de service ; trois tâches en tout, la limite de l'offre gratuite. (`fanal-collect-stats` à 6 h et `fanal-demo-reset` à 3 h, heure de Paris.)
- [x] Aucune commande cloud lancée sans accord d'Adam dans la session.
- Écarts notés dans `docs/maquettes/ecarts.md` : aucun (pas d'écran touché).

#### T05d Réveil du répartiteur par Cloud Tasks
Statut : fait
Architecture : ADR 0009. Prérequis : T05c.
- [x] Quand une tâche entre dans la file (programmation, publication immédiate, nouvelle tentative, e-mail, publication quotidienne, démo de la nuit), l'API demande à Cloud Tasks un appel de `POST /internal/dispatch` à son heure, avec le jeton OIDC de `fanal-scheduler`. Une tâche Cloud Tasks par minute due, nommée d'après elle, pour écarter les doublons ; un échec de Cloud Tasks laisse la tâche au passage de secours. Aucun réveil en local ni en CI. (Voir `docs/queue.md`, « Wake-ups ». Les heures dues sont notées dans la session SQLAlchemy et ne partent qu'une fois la transaction validée ; la session de la requête réveille avant l'envoi de la réponse. Chaque passage du répartiteur réarme les tâches dues dans les 70 minutes, ce qui couvre celles au-delà des 30 jours de Cloud Tasks. Les tâches appellent l'adresse Cloud Run, `DISPATCH_URL`, en attendant le domaine de l'API.)
- [x] File Cloud Tasks et droits du compte `fanal-api-runtime` (`roles/cloudtasks.enqueuer`, agir en tant que `fanal-scheduler`) dans les scripts de `infra/`.
- [x] Passage de secours de Cloud Scheduler toutes les heures au lieu de toutes les 15 minutes.
- [x] Aucune commande cloud lancée sans accord d'Adam dans la session.

#### T05e Fiabilité de la CI, des releases et des logs
Statut : fait
Prérequis : T05d. Trois problèmes antérieurs relevés au T05d, le 6 décembre 2026.
- [x] Le parcours E2E `apps/web/e2e/publishing.spec.ts` ne casse plus par intermittence : il a échoué sur 4 pushes de `main` depuis le 5 décembre (dialogue « Publication programmée » absent, alors que l'API répond 201 puis 200), et chaque échec bloque le déploiement. (Cause, lue dans les traces des cinq échecs : l'enregistrement automatique crée la publication et passe l'adresse de `/publier` à `/publier/<id>`, deux routes aux composants différents, ce qui remontait l'éditeur ; « Programmer », cliqué à ce moment, ouvrait son dialogue dans l'éditeur retiré. Le même remontage faisait perdre le focus du texte après la première seconde de saisie. Les deux routes rendent désormais `ComposeRoute`, dont la clé ne change que pour une autre publication : l'éditeur reste monté quand le brouillon prend son adresse, et repart à neuf pour toute autre publication. Tests Vitest du focus gardé et du clic pendant l'enregistrement, qui échouaient avant le correctif.)
- [x] La pull request de release-please passe la CI : `apps/api/openapi.json` reste celui de `pnpm api:types` après la montée de version (release-please réécrit `0.0` en `0`), et les `CHANGELOG.md` générés passent `prettier --check`. (L'API écrit ses nombres entiers comme `JSON.stringify` ; vérifié en rejouant la réécriture de release-please, qui ne change plus que la version. Les `CHANGELOG.md` sont écartés de Prettier, comme les autres fichiers générés.)
- [x] L'API publie ses logs INFO en production, dont les e-mails de la démo écartés (`adapters/email/demo_filter.py`) : aujourd'hui seuls les avertissements et les erreurs sortent. (Dans l'image, Uvicorn lit `apps/api/logging.json` : une ligne JSON par log avec sa `severity`, que Cloud Logging lit ; l'API à partir d'INFO, les bibliothèques à partir de WARNING, pour ne pas écrire chaque requête SQL. `infra/check-api-image.sh` vérifie ces lignes. Rien ne change en local, en test ni en CI. Voir `docs/deployment.md`, « Logs ».)
- Écarts notés dans `docs/maquettes/ecarts.md` : aucun (aucun écran ne change d'aspect).

### T06 Base de données, migrations et données de démo
Statut : fait, découpé en trois sous-étapes : les deux premières sans compte en ligne, la dernière avec le compte Neon de `docs/setup-comptes.md`
Architecture : « Base de données ».

#### T06a Schéma, migrations et machine à états
Statut : fait
- [x] Modèles SQLAlchemy et première migration Alembic pour les 13 tables, index compris. (14 tables : media et post_media partagent une ligne de l'architecture. Index sur chaque clé étrangère en plus des deux de l'architecture ; valeurs des énumérations en texte avec contrainte `CHECK`, voir `docs/database.md`.)
- [x] Machine à états des publications dans `domain`, testée (transitions permises et refusées). (Neuf transitions ; une publication publiée est finale.)
- [x] Tests d'intégration sur Postgres en conteneur. (Le schéma migré est comparé à celui des modèles, contraintes `CHECK` comprises ; aller-retour des migrations ; contraintes et suppressions en cascade. Sautés en local sans `DATABASE_URL`, obligatoires en CI.)

#### T06b Données de démo
Statut : fait
- [x] Script de seed idempotent : espace Maison Lumen, trois membres (admin, editor avec validation requise, viewer), comptes réseaux simulés, une trentaine de publications réparties sur le mois en cours (brouillons, programmées, publiées, une en échec) cohérentes avec les maquettes. (`pnpm api:seed`, voir `docs/database.md`. Avec l'accord d'Adam : 30 publications sur les quatre semaines passées et les quatre à venir plutôt que sur le seul mois en cours, comptées depuis le lundi de la semaine du seed ; lancé le 3 décembre 2026, le seed redonne les dates des maquettes et les 38 publications sur 30 jours des statistiques. Migration `posts.title`, facultatif, pour les titres des maquettes. Le lecteur, Paul Garnier, et les publications de novembre sont inventés. Deux publications attendent une validation, comme sur le tableau de bord, alors que le calendrier les montre programmées.)

#### T06c Branche Neon par PR
Statut : fait
Prérequis : compte Neon de `docs/setup-comptes.md`, clé d'API en secret GitHub, accord d'Adam.
- [x] Branche Neon par PR dans la CI, migrée puis supprimée à la fermeture de la PR. (Workflow `neon-branch.yml` et script `infra/neon-branch.sh` : branche `pr-<numéro>` copiée de `main`, données comprises, recopiée à chaque push, puis migrations et `alembic check` ; supprimée à la fermeture. L’adresse de la branche, qui porte le mot de passe de production, est masquée dans les logs du dépôt public : l’action officielle de Neon ne la masquait pas. Avec l’accord d’Adam, « Neon migrations » est un contrôle obligatoire pour fusionner dans `main`, comme Web, API et E2E ; voir `docs/database.md`.)

## Phase 2 : comptes et publications

### T07 Inscription et connexion
Statut : fait, découpé en trois sous-étapes (une par session)
Maquettes : Login, Signup, SessionExpired, MobileLogin (structure seulement). Doc : `docs/authentication.md`.

#### T07a API d'authentification
Statut : fait
- [x] API : signup (crée utilisateur, espace et rôle admin), login, refresh tournant, logout ; Argon2id ; limite de tentatives. (Avec l'accord d'Adam : limites comptées dans Postgres, table `auth_attempts`, pour tenir entre les instances de Cloud Run : 5 échecs par adresse et 20 par IP en 15 minutes, 5 inscriptions par IP par heure, puis 429 avec `Retry-After`. « Rester connecté » : session de 30 jours sans activité, sinon cookie de navigateur et 12 heures ; l'inscription ouvre une session de navigateur. Un jeton déjà remplacé qui revient ferme toutes les sessions de l'utilisateur ; un jeton fermé par une déconnexion est seulement refusé. Erreurs au format problem details, `type` en `https://fanal.issoufi.fr/problems/<code>`.)
- [x] JWT d'accès de 15 minutes, cookie de renouvellement `fanal_refresh` httpOnly, Secure, SameSite=Lax, chemin `/auth`, stocké haché. (Sans `JWT_SECRET`, l'API tire une clé à chaque démarrage : réservé au poste de développement. Le secret de Secret Manager est branché au T05c avec les autres.)
- [x] Règles de l'adresse e-mail, du mot de passe et des noms dans `domain`, identiques à celles du formulaire Signup. (Avec l'accord d'Adam : expression de l'adresse de la maquette plutôt que `EmailStr` ; mot de passe de 256 caractères au plus.)
- [x] Tests : unitaires sur les règles de mot de passe, cas d'usage sur des doublures en mémoire, routes sur les mêmes doublures, intégration sur le cycle complet avec Postgres. (`pnpm api:types` régénéré.)

#### T07b Écrans connexion et inscription
Statut : fait
- [x] Écrans connexion et inscription avec validation Zod identique aux règles de l'API (`docs/authentication.md`), messages d'erreur des maquettes ; « Rester connecté sur cet ordinateur » envoie `remember`. (Avec l'accord d'Adam : « Continuer avec Google » et son séparateur cachés jusqu'au T25 ; après l'inscription, l'app ouvre `/comptes` ; conditions d'utilisation et politique de confidentialité sans lien jusqu'au T23 ; le #F2F3F1 de l'illustration pris comme `ground`. Autres écarts : champs et boutons de 44 px au lieu de 48 (composants du kit) ; liens texte sous 44 px de haut ; bouton désactivé de l'inscription en `borderStrong` et `inkSoft` pour #C4C8C2 et #2B3035. Sur téléphone, structure de MobileLogin : le panneau de marque laisse place à la lanterne et à « Fanal », mais « Mot de passe oublié ? » reste au-dessus du champ et « Rester connecté » reste affiché, finitions au T22. Comme la maquette, l'inscription garde son bouton désactivé tant qu'une règle manque et dit laquelle dessous ; les champs ne montrent que les erreurs de l'API.)
- [x] JWT d'accès en mémoire ; renouvellement silencieux dans le client API, un seul à la fois, y compris entre onglets (un jeton remplacé qui revient ferme toutes les sessions). (Store Zustand ; renouvellement une minute avant l'expiration, ou une fois après un 401 ; Web Lock `fanal-session-renewal` entre les onglets ; client à part pour les routes `/auth`. L'API expose `Retry-After` en CORS pour le message du 429. Voir `docs/authentication.md`, « Web app ».)
- [x] Gestionnaires MSW des routes `/auth` ; tests Vitest des formulaires et du renouvellement. (Compte de démo `camille@maisonlumen.fr`, mot de passe `Lanterne2026` ; les mocks gardent leurs comptes et leur session dans la page, qu'un rechargement efface, et ne comptent pas les tentatives.)
- [x] Textes absents des maquettes (mauvais mot de passe, adresse déjà utilisée, trop de tentatives) proposés à Adam avant d'être écrits. (Validés par Adam le 4 décembre 2026, sauf « Trop de tentatives. Réessayez dans quelques minutes. », pour un 429 sans `Retry-After`, ajouté en cours de route et soumis à Adam à la fin du ticket.)

#### T07c Routes protégées et session expirée
Statut : fait
- [x] Routes protégées : sans session, renvoi vers `/connexion` puis retour à la page demandée ; la barre latérale montre l'utilisateur et l'espace de la session. (Avant chaque page, la session du cookie est restaurée, ou renouvelée si son jeton expire dans la minute. Page demandée dans `?retour=`, chemins de l'app seulement. Avec l'accord d'Adam : compteurs « Brouillons » et « Comptes » cachés jusqu'au T09 et au T17, la session de l'API ne les donnant pas.)
- [x] Écran session expirée quand le renouvellement échoue en cours d'usage ; « Changer de compte » mène à la connexion. (Dialogue du kit en alerte, que rien ne ferme sans réponse ; « Se reconnecter » reprend l'adresse et le choix « Rester connecté » de la connexion de l'onglet, `false` après un rechargement, puis relance les lectures de la page. Aucun texte nouveau : erreurs de la connexion. Avec l'accord d'Adam : prop `icon` ajoutée au Dialog de `@fanal/ui` ; pastille en `ground` et `warning`, #FDF3DF et #6B4A00 n'ayant pas de jeton ; titre du kit en 24 px au lieu de 22 ; « Changer de compte » en bouton fantôme du kit, à gauche. Pastille de 44 px au lieu de 48, le jeton de taille le plus proche.)
- [x] Tests : Playwright inscription puis connexion, sur l'API et Postgres lancés dans le job E2E de la CI ; le parcours de navigation se connecte d'abord. (Chaque passage vide puis migre la base `fanal_e2e`, à côté de celle de `docker compose` en local ou du service Postgres de la CI, avec `uv run fanal recreate-database`, qui ne vide qu'une base finissant par `_e2e`. Le compte des parcours de navigation est créé par l'API dans un projet `setup` ; chaque parcours ouvre sa propre session.)

### T08 Mot de passe oublié, profil, déconnexion
Statut : fait, découpé en trois sous-étapes (une par session)
Maquettes : ForgotPassword, Profile.

#### T08a API du mot de passe oublié et du profil
Statut : fait
- [x] Demande de réinitialisation (réponse identique que l'e-mail existe ou non), lien à usage unique valable une heure, envoi par la file `send_email` (en local : e-mail écrit dans les logs). (Avec l'accord d'Adam : 3 demandes par adresse et 10 par IP en une heure, comptées que le compte existe ou non ; une nouvelle demande remplace les liens encore valides ; `POST /auth/password-reset/check` ajoutée pour que la page nomme le compte ; lien `<WEB_APP_URL>/mot-de-passe-oublie?jeton=…`. `uv run fanal dispatch`, avancé du T13, envoie les tâches `send_email` dues en un seul essai et retire le jeton de la tâche une fois l'e-mail envoyé. Texte de l'e-mail validé par Adam le 4 décembre 2026.)
- [x] API du profil : `GET` et `PATCH /me` (nom, e-mail, fuseau), `POST /me/password` qui ferme les autres sessions et garde celle en cours. (Avec l'accord d'Adam : identifiant de session `sid` dans le jeton d'accès, seul moyen pour `/me/password` de reconnaître la session de l'appel ; dates de début de session et de dernier changement de mot de passe pour les textes du profil ; adresse changée sans confirmation par e-mail ; mauvais mot de passe actuel en 422 sur `current_password`, pas en 401. Un mauvais mot de passe actuel compte aussi comme un échec de connexion, contre les mêmes limites.)
- [x] Tests : cas d'usage sur des doublures en mémoire, routes sur les mêmes doublures, intégration sur Postgres de la réinitialisation, de l'envoi et du changement de mot de passe. (`pnpm api:types` régénéré.)

#### T08b Écrans du mot de passe oublié
Statut : fait
- [x] Écrans de ForgotPassword : demande, « Vérifiez votre boîte mail » avec « Renvoyer le lien », nouveau mot de passe, mot de passe modifié. (Une seule page, `/mot-de-passe-oublie` : avec le `jeton` du lien, elle nomme le compte puis demande le nouveau mot de passe. Avec l'accord d'Adam : un lien qui ne marche plus ramène à la demande, avec « Ce lien n’est plus valable : il a expiré ou a déjà servi. Demandez-en un nouveau. » ; bouton « Maquette : ouvrir le lien reçu » non reproduit ; pastille de 64 px en 44 px, le jeton de taille le plus proche, et icône en 24 px ; boutons de 44 px au lieu de 48 ; icône `mail` de la maquette ajoutée à `@fanal/ui` ; la carte de l'inscription devient `AuthCardPage`, partagée avec cette page. Comme dans la maquette, « Renvoyer le lien » reste actif une fois devenu « Lien renvoyé ». Le titre de chaque étape qui en remplace une autre prend le focus ; le mot de passe changé, la session de l'onglet est oubliée.)
- [x] Gestionnaires MSW des routes de réinitialisation ; tests Vitest des formulaires. (Ouvrir un lien recharge la page, ce qui vide les mocks : plutôt que d'écrire le lien dans la console, comme prévu au plan, les mocks donnent au compte de démo le lien `/mot-de-passe-oublie?jeton=mock-reset-demo`. Un lien sert une fois, n'expire pas, un plus récent le remplace, et le nouveau mot de passe ferme les sessions du compte. Tests des schémas, des erreurs, des hooks, de chaque étape et des parcours complets, axe compris.)

#### T08c Profil et déconnexion
Statut : fait
- [x] Profil : nom, e-mail, fuseau, changement de mot de passe qui ferme les autres sessions. (`/profil` lit `GET /me` dans le chargeur de sa route ; une lecture échouée mène à la page d'erreur serveur. Le nom enregistré apparaît aussitôt dans la barre latérale. Menu des fuseaux : les trois de la maquette, plus celui de l'utilisateur s'il est autre, avec le décalage du jour. Avec l'accord d'Adam : « Langue », « Changer la photo » et la carte « Notifications par e-mail » cachés ; avatar de 64 px en 44 px, la taille du kit la plus proche ; « Connectée sur cet ordinateur » devient « Session ouverte sur cet ordinateur depuis le 1er décembre. », qui ne suppose pas de genre. Textes absents de la maquette validés par Adam : « Renseignez votre prénom et votre nom. », « Raccourcissez votre nom : 120 caractères au plus. », « Un autre compte utilise déjà cette adresse. Choisissez-en une autre. », « Saisissez votre mot de passe actuel. », « Mot de passe actuel incorrect. », « Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule. » ; les autres reprennent des textes déjà validés. Mocks des routes `/me`, qui reconnaissent la session de chaque jeton d'accès. Tests Vitest des schémas, des hooks, des cartes et de la page, axe compris ; parcours Playwright : renommage et fuseau gardés après un rechargement, mauvais mot de passe actuel, changement qui renvoie un autre navigateur à la connexion, puis reconnexion avec le nouveau mot de passe seulement.)
- [x] Déconnexion depuis le profil et la barre latérale. (`POST /auth/logout`, puis `/connexion`, session de l'onglet oubliée et cache vidé. Avec l'accord d'Adam : bouton icône « Se déconnecter » à droite de « Mon profil » dans la carte du bas de la barre latérale, absent de la maquette Sidebar ; bouton du profil bordé en `danger-strong`, texte en `danger`, le #E3A58C n'ayant pas de jeton. Si l'API ne répond pas, la session reste et un toast propose « Réessayer ». Les autres onglets restent connectés jusqu'à leur prochain renouvellement, que l'API refuse. Sur tablette et téléphone, la déconnexion passe par le profil jusqu'au menu mobile du T22. Parcours Playwright depuis la carte « Session » et depuis la barre latérale.)

### T09 Brouillons
Statut : fait, découpé en deux sous-étapes (une par session)
Maquettes : Drafts, DeleteDraft. Doc : `docs/posts.md`.

#### T09a API des publications
Statut : fait
- [x] API posts : liste filtrable (statut, réseau, recherche), création, modification, suppression. (`GET /posts?status=&network=&q=&sort=updated|scheduled`, `POST /posts`, `PATCH` et `DELETE /posts/{post_id}`, voir `docs/posts.md`. Choix à valider par Adam : réponse `{"items": [...]}` sans pagination ; recherche `ILIKE` sur le titre, le texte et les messages du fil, sensible aux accents ; `POST` crée toujours un brouillon, qui garde sa date prévue sans être programmé ; seuls les brouillons et les publications à corriger (`changes_requested`) se modifient ou se suppriment, les autres en 409 ; tout admin ou éditeur modifie les brouillons de l'équipe, un lecteur reçoit 403 ; dans `PATCH`, `title` ou `scheduled_at` à null les efface, `body` ou `account_ids` à null les gardent ; texte limité à 63 206 caractères, la limite de Facebook, les limites par réseau venant au T10 ; 50 comptes au plus par requête. Édition du fil et de la répétition laissée au T11 et au T10.)
- [x] Test d'isolation : un autre espace ne voit pas ces publications. (Publication d'un autre espace en 404 `post-not-found`, comme une inconnue ; compte d'un autre espace en 422 `unknown_account` ; dépôt et routes testés sur Postgres, cas d'usage et routes sur des doublures en mémoire. `pnpm api:types` régénéré.)

#### T09b Écran Brouillons
Statut : fait
- [x] Écran Brouillons conforme ; suppression avec confirmation et message court. (`/brouillons` lit `GET /posts?status=draft` dans le chargeur de sa route ; recherche envoyée à l'API 300 ms après la dernière touche, tri « Modifiés récemment » ou « Par date prévue », liste précédente estompée pendant la lecture ; « Reprendre » mène à `/publier/{id}`. Suppression après le dialogue de la maquette DeleteDraft, puis toast et focus sur le titre de la page ; un brouillon déjà supprimé par un autre membre compte comme supprimé ; échec réseau ou serveur : toast d'erreur avec « Réessayer ». En-tête de page partagé avec le profil (`PageHeader`). Textes absents des maquettes, tranchés le 6 décembre : « Sans titre », « Supprimer ce brouillon ? » (brouillon sans titre), « Brouillon supprimé. », « Ce brouillon ne peut plus être supprimé : il a été envoyé en validation ou programmé. » et le nom accessible « Trier les brouillons » du sélecteur de tri. À valider par Adam : icône `trash` ajoutée à `@fanal/ui` ; réseaux dans l'ordre du design system (« YouTube, TikTok ») plutôt que celui de la maquette (« TikTok, YouTube ») ; année affichée pour une date prévue d'une autre année ; « il y a 2 h », « hier », « il y a 3 jours » écrits par `Intl` ; texte coupé à deux lignes par la hauteur, sans points de suspension (`-webkit-box-orient` de la maquette est déprécié et refusé par le lint) ; pastille de l'icône du dialogue en 44 px au lieu de 48 ; boutons « Nouvelle publication », « Reprendre » et « Supprimer » cachés pour un lecteur, qui lit seulement.)
- [x] Compteur « Brouillons » de la barre latérale, caché depuis le T07. (Partage le cache de la liste de l'écran, mis à jour après une suppression ; absent tant que l'API n'a pas répondu ou si elle échoue, sans page d'erreur. Un espace sans brouillon affiche 0.)
- [x] Gestionnaires MSW des routes `/posts` ; tests Vitest ; parcours Playwright. (Mocks `GET` et `DELETE /posts` : les quatre brouillons de la maquette et une publication programmée ; les jetons de `openTestSession` sont connus des mocks. Les lectures du fuseau, du compteur et de la liste attendent une session ouverte : derrière le dialogue de session expirée, elles ne relancent plus de renouvellement. Tests Vitest des utilitaires, des hooks, des composants et de la page, axe compris ; parcours Playwright : liste, recherche, tri, suppression et rechargement sur la vraie API.)

### T10 Éditeur de publication
Statut : fait, découpé en six sous-étapes (une par session) ; la recherche de comptes à mentionner passe au T17
Maquettes : Main (trois modes : brouillon, maintenant, programmer), FullPreview. Doc : `docs/posts.md`.

#### T10a API de l'éditeur
Statut : fait
- [x] Limites de caractères par réseau dans `domain` (celles de la maquette Main : Facebook 63 206, LinkedIn 3 000, YouTube 5 000, TikTok 2 200, X 280, où un lien compte pour 23 caractères). (`domain/networks.py` et `domain/publishing.py`, voir `docs/posts.md`. Choix à valider par Adam : un caractère est un point de code, sans la pondération de X (un emoji de deux points de code compte 2) ; sur X, seuls les liens `http://` et `https://` comptent 23 caractères, jusqu'au blanc suivant, un `maisonlumen.fr` nu compte en entier.)
- [x] `GET /accounts` : comptes de l'espace, pour le choix des cibles ; `GET /posts/{id}` pour reprendre un brouillon ; répétition quotidienne à la création et à la modification. (`repeat_rule` : `daily` ou null, effacé par null dans `PATCH`. Choix à valider par Adam : `GET /accounts` liste tous les comptes, expirés compris, avec leur statut, triés par réseau puis par nom ; tout membre les lit, lecteurs compris.)
- [x] `POST /posts/{id}/schedule` et `POST /posts/{id}/publish-now` : la publication passe en scheduled, à sa date prévue ou tout de suite (la publication réelle arrive au T13). Refus sans compte, sans texte, avec une date passée ou un texte trop long pour un réseau choisi ; tests sur Postgres, isolation comprise. (422 `invalid-request` avec un problème par manque : `no_text`, `no_account`, `too_long` par message et par réseau, `no_date`, `past_date` ; 409 `post-not-schedulable` hors brouillon. Choix à valider par Adam : admins et éditeurs programment sans relecture, la relecture venant au T16 ; une publication à corriger (`changes_requested`) ne se programme pas, elle repasse par la relecture ; `publish-now` met la date prévue à l'heure de la requête ; un compte expiré n'est pas refusé à la programmation, l'envoi échouera au T13 ; la date doit être strictement future.)

#### T10b Éditeur, mode brouillon
Statut : fait
- [x] Choix des comptes cibles, texte avec compteur par réseau (limites dans `domain`), aperçu par réseau. (`features/compose/`, voir `docs/posts.md`. Le compteur suit la règle de l'API : un point de code par caractère, 23 par lien `http(s)` sur X. La section Programmation et « Aperçu plein écran » arrivent au T10c, le fil au T11, les médias et « [VOTRE PHOTO] » au T12, la barre d'outils au T10d. Écarts à valider par Adam : les onglets de l'aperçu font 44 px de haut, contre 36 px dans la maquette, pour la cible tactile ; le titre reste « Nouvelle publication » pour un brouillon repris ; un lecteur, ou une publication sortie des brouillons, s'affiche en lecture seule, sans le bouton « Enregistrer le brouillon » ; les comptes expirés restent sélectionnables ; les noms des comptes des mocks suivent désormais la maquette Main.)
- [x] Brouillon en cours conservé dans un store Zustand persistant ; enregistrement automatique côté API. (Une seconde après la dernière modification, `POST /posts` puis `PATCH /posts/{id}`, l'un après l'autre ; une fois créé, le brouillon prend l'adresse `/publier/{id}`. Textes repris de SystemFeedback : « Brouillon enregistré », « Impossible d’enregistrer le brouillon. » avec « Réessayer ». Choix à valider par Adam : le store vit dans le `sessionStorage` de l'onglet, pas le `localStorage`, et une déconnexion l'efface ; aucun indicateur d'enregistrement automatique à l'écran, la maquette n'en montre pas ; « Nouvelle publication » repart d'une page blanche quand le brouillon en cours est déjà enregistré, il se retrouve dans les brouillons ; une adresse `/publier/{id}` qui ne désigne aucune publication, identifiant mal formé compris, affiche la page introuvable.)

#### T10c Publier et programmer
Statut : fait (découpé au T10c, à valider par Adam : l'aperçu en grand passe au T10e)
- [x] Mode programmer : date, heure, option « répéter chaque jour ». (Section « Programmation » de la maquette Main : « Publier maintenant », « Programmer », « Brouillon » ; date, heure, fuseau du profil avec son décalage à la date choisie, case « Répéter cette publication chaque jour », phrase de résumé ; l'aperçu dit quand part la publication. La date et l'heure partent en UTC avec l'enregistrement automatique ; le mode n'est pas envoyé, l'API ne le garde pas. Choix à valider par Adam : mode « Programmer » par défaut et heure par défaut 09:00 ; résumé sans date « Sera publiée à une date à choisir… », la maquette n'écrit pas ce cas ; case et icône de l'horloge en `size.badgeXs` (18 px).)
- [x] Les boutons d'action mènent aux écrans indiqués par les liens de la maquette (la publication réelle arrive au T13 ; en attendant, le statut passe à scheduled en base). (Le bouton principal suit le mode. « Programmer » et « Publier maintenant » vérifient d'abord ce qui manque, comme l'API, l'écrivent sous le champ et placent le focus sur le premier ; puis enregistrent le brouillon et appellent `schedule` ou `publish-now`. Ensuite, le dialogue des maquettes Scheduled ou Published : « Voir dans le calendrier » ou « Voir les statistiques », et « Nouvelle publication ». Une nouvelle publication repart d'une page blanche derrière le dialogue, une publication enregistrée s'affiche en lecture seule. Textes absents des maquettes, tranchés le 6 décembre : « Choisissez au moins un compte. », « Écrivez le texte de la publication. », « Choisissez une date et une heure. », « Choisissez une date et une heure à venir. », le préfixe « Sur X, » du message de longueur de SystemFeedback, « Ce texte est trop long pour un des réseaux choisis. » et le toast « Impossible d’envoyer la publication. » avec « Réessayer ». Écarts à valider par Adam : « Annuler la programmation » attend la file du T13 ; le dialogue Published s'affiche alors que rien n'est encore envoyé avant le T13 ; chaque compte publié est écrit par son nom, la maquette écrit l'identifiant pour X ; pastille de l'icône du dialogue en 44 px au lieu de 64, et pastilles réseau en 24 px au lieu de 22 et 28 ; en-tête du dialogue aligné à gauche avec un bouton de fermeture, comme les autres dialogues du kit, la maquette le centre sans croix ; texte du dialogue coupé à deux lignes par la hauteur, sans points de suspension ; sur téléphone, le choix du mode passe sur deux lignes.)

#### T10e Aperçu en grand
Statut : fait (sorti du T10c, à valider par Adam)
Maquette : FullPreview.
- [x] Aperçu en grand, ouvert par « Aperçu plein écran », retour à l'édition et action principale du mode choisi. (`FullPreview` couvre toute la fenêtre : une colonne par réseau de la publication, sur ordinateur ou sur mobile, avec le compteur, le texte coupé après les lignes que le réseau affiche, puis « … voir plus » quand il est coupé, et la note de la maquette sous Facebook, LinkedIn et X. « Retour à l’édition » et Échap ramènent à l’éditeur, le focus revient sur « Aperçu plein écran » ; l’action principale du mode ferme l’aperçu puis agit comme dans l’éditeur, ce qui manque s’affiche sous les champs. Un lecteur ouvre l’aperçu sans l’action. Le post est partagé avec la carte « Aperçu » (`PreviewPost`). Choix et écarts à valider par Adam : nom accessible « Affichage » du choix de l’appareil, absent de la maquette ; YouTube et TikTok, absents de la maquette, coupent le texte comme X (20 lignes) et n’ont pas de note ; sur X, la phrase du fil attend le T11, et un texte trop long remplace la note par la phrase de dépassement de SystemFeedback ; sans date complète ou hors du mode programmer, la ligne sous le titre ne donne que les comptes ; le moment du post garde l’heure (« 10 déc. à 09 h 30 »), la maquette n’écrit que le jour ; fond `surfaceSunken` (#EEEFEC) au lieu de #E9EBE7 et titre en 24 px au lieu de 20 ; le texte est coupé par la hauteur, sans points de suspension ; « [VOTRE PHOTO] » attend les médias du T12.)

#### T10d Barre d'outils du texte
Statut : fait (ajouté au T10b, à valider par Adam : la maquette Main la montre, aucun ticket ne la couvrait ; hashtags et mentions sortis au T10f)
- [x] Emojis fréquents et lien inséré dans le texte (« Sur X, chaque lien compte pour 23 caractères quelle que soit sa longueur. »). (`TextToolbar` dans la carte « Contenu » : les douze emojis de la maquette, nommés pour les lecteurs d'écran, et le champ « Adresse du lien » avec « Insérer le lien » et « Annuler ». L'insertion se fait au curseur, à la place de la sélection, séparée par une espace d'un mot collé ; le focus revient dans le texte après l'insertion. Échap et « Annuler » ferment le panneau et rendent le focus à son bouton. Choix à valider par Adam : insertion au curseur, alors que la maquette ajoute à la fin du texte ; champ du lien vide au départ, avec « https:// » en exemple, la maquette le préremplit ; adresse insérée telle que tapée, sans `https://` ajouté ; le bouton « Ajouter une image ou une vidéo » attend les médias du T12 ; un texte verrouillé n'a pas de barre ; italique sans la police à empattements de la maquette, absente des jetons.)
- [x] Gras, italique et souligné : comportement à définir, les réseaux ne publient que du texte brut. (Décision d'Adam du 4 décembre 2026 : les laisser désactivés, plutôt que les retirer ou les simuler avec des lettres Unicode stylées. Ils restent dans l'ordre de tabulation (`aria-disabled`, nouveau dans `IconButton` de `@fanal/ui`), ignorent les clics et disent pourquoi au survol et aux lecteurs d'écran. Texte absent des maquettes, tranché le 6 décembre : « Les réseaux ne publient que du texte brut : la mise en forme n’est pas disponible. ».)

#### T10f Hashtags et mentions
Statut : fait (sorti du T10d ; décision d'Adam du 4 décembre 2026 : les hashtags maintenant, les mentions au T17)
- [x] Hashtags déjà utilisés par l'équipe, avec leur nombre d'usages (données à fournir par l'API, calculées depuis les publications de l'espace). (Voir `docs/posts.md`, « Hashtags ». `GET /hashtags` compte les publications de l'espace, de tout statut, qui utilisent chaque hashtag dans leur texte ou leur fil, chacune une fois ; « # » ouvre les six plus utilisés, « #artisanat · 24 », et un clic l'insère au curseur. Les mocks donnent les six hashtags de la maquette. Choix à valider par Adam : un hashtag est un « # » suivi d'un mot qui contient une lettre, accents compris, sans `C#`, `#2026` ni l'ancre d'un lien ; la casse ne compte pas et l'orthographe la plus utilisée est affichée ; les brouillons comptent comme les publications parties ; le titre, interne à l'équipe, ne compte pas. Textes absents des maquettes : « Aucun hashtag pour l’instant : ceux de vos publications apparaîtront ici. », « Impossible de charger les hashtags. » avec « Réessayer ».)
- [x] Bouton « Rechercher un compte à mentionner » désactivé jusqu'au T17, qui fournit les comptes à mentionner. (« Mentionner un compte » reste dans l'ordre de tabulation, sans effet, comme la mise en forme. Texte absent des maquettes, tranché le 6 décembre : « La recherche de comptes à mentionner arrive bientôt. ».)

### T11 Fils de messages
Statut : fait, découpé en deux sous-étapes (une par session)
Maquette : Thread.

#### T11a Écriture du fil par l'API
Statut : fait
- [x] `POST /posts` et `PATCH /posts/{id}` écrivent les messages suivants (`thread`, table `thread_items`) dans leur ordre ; un nouveau fil remplace l'ancien, un fil vide fait une publication simple, `null` garde le fil dans `PATCH`. (24 messages suivants au plus, soit 25 avec le texte, chacun aussi long qu'un texte ; les messages vides sont retirés. La programmation vérifiait déjà chaque message du fil contre la limite de chaque réseau. Choix à valider par Adam : la limite de 25 messages et le retrait des messages vides.)

#### T11b Fenêtre « Créer un fil »
Statut : fait
- [x] Ajout, suppression et réordonnancement des messages suivants (`thread_items`), compteur par message. (Carte « Fil de publications » de la maquette Main et fenêtre « Créer un fil » de la maquette Thread : jauge du compte sur X sous chaque message, « Ajouter une réponse » jusqu'à 25 messages, « Retirer », ligne du bas « 3 messages dans le fil » ou « 1 message trop long pour X », « Insérer le fil » qui écrit le texte et le fil dans le brouillon, enregistré par la sauvegarde automatique. Un message trop long pour un réseau du post bloque l'envoi sous la carte, et l'aperçu plein écran ajoute sur X « Le fil de 3 messages sera publié juste après. ».)
- [x] Réordonnancement au clavier possible. (« Monter » et « Descendre » sur chaque message, le focus reste sur le message déplacé ; un ajout met le focus dans la nouvelle réponse, un retrait dans le message d'avant. Textes absents de la maquette, tranchés le 6 décembre : « Monter » et « Descendre », noms accessibles « Monter : Réponse 1 » et « Retirer : Réponse 1 ». Choix et écarts à valider par Adam : le texte de la publication se déplace aussi, et le premier message s'appelle toujours « Message principal » ; sans fil, la carte affiche le conseil de la maquette « Sur X, un texte long passe mieux découpé en fil. » et le bouton « Créer un fil », et la fenêtre s'ouvre avec une « Réponse 1 » vide ; singuliers « 1 message dans le fil » et pluriel « 2 messages trop longs pour X », écrits par moi ; les messages vides sont retirés à l'insertion ; les compteurs comptent pour X (280) quels que soient les comptes, comme la maquette ; la maquette Main écrit 112 et 131 pour des textes qui comptent 110 et 129, l'écran donne le vrai compte ; pastilles de 32 px au lieu de 28 et 30 ; un post verrouillé sans fil n'a pas de carte.)

### T12 Médias
Statut : fait, découpé en cinq sous-étapes : les quatre premières sans compte en ligne, la dernière avec le compte Cloudflare de `docs/setup-comptes.md`
Maquette : MediaPicker. Architecture : envoi direct vers R2.

#### T12a API des médias et stockage local
Statut : fait
- [x] `POST /media/upload-url` renvoie une URL signée ; contrôle du type et de la taille. (Voir `docs/media.md`. Le média entre dans la bibliothèque, nommé d'après son fichier, et la réponse donne l'adresse `PUT` signée pour son type et sa taille, valable 15 minutes. Choix à valider par Adam : images JPEG, PNG, WebP et GIF jusqu'à 10 Mio, vidéos MP4 et QuickTime jusqu'à 200 Mio ; le média est écrit dès la signature, donc un envoi qui échoue laisse un média sans fichier tant qu'aucune route ne supprime les médias ; un lecteur voit la bibliothèque sans pouvoir importer ni décrire.)
- [x] En local, un adaptateur de stockage sur disque remplace R2. (Fichiers dans `MEDIA_FOLDER`, `apps/api/uploads` par défaut, ignoré par git. L'API reçoit l'envoi sur `PUT /media/files/{clé}` et sert le fichier sur `GET /media/files/{clé}`, hors du document OpenAPI ; signature dérivée de `JWT_SECRET`. À valider par Adam : la lecture d'un fichier ne demande pas de jeton, comme un bucket R2 public, la clé tirée au hasard faisant office de secret.)
- [x] Bibliothèque `GET /media`, le dernier importé en premier, et texte alternatif `PATCH /media/{id}`, 1000 caractères au plus comme sur X, vide ou `null` pour l'effacer. (Migration `media.name` : le nom de la bibliothèque de la maquette, absent du schéma de l'architecture, complété.)

#### T12b Médias d'une publication
Statut : fait
- [x] `POST /posts` et `PATCH /posts/{id}` écrivent les médias d'une publication dans leur ordre (`post_media`), jusqu'à 4, et la publication les renvoie. (`media_ids`, chaque média compté une fois ; un média d'un autre espace répond 422 `unknown_media` ; `null` garde les médias dans `PATCH`, une liste vide les retire. Chaque publication renvoie `media`, avec l'adresse de chaque fichier. Les mocks du front renvoient une liste vide jusqu'au T12c.)
- [x] Une image sans texte alternatif bloque la programmation. (`schedule` et `publish-now` répondent 422 `no_alt_text` sur `media.<rang>`, rang compté depuis 0. Choix à valider par Adam : une vidéo n'en demande pas, aucun réseau ne prenant de description pour une vidéo ; la limite de 4 médias vient de la maquette, « Choisissez jusqu'à 4 médias ».)

#### T12c Fenêtre « Ajouter un média » : bibliothèque
Statut : fait
- [x] Bibliothèque de médias, ajout à une publication, ordre, texte alternatif obligatoire pour les images. (Le bouton « Ajouter une image ou une vidéo » de la barre d'outils et la case « Ajouter un média » sous le texte ouvrent la fenêtre ; les médias de la publication y sont déjà choisis, numérotés dans leur ordre, jusqu'à 4 ; « Ajouter le média » enregistre les descriptions modifiées puis donne les médias au brouillon, enregistré avec `media_ids`. Les médias suivent le texte et le premier s'affiche dans l'aperçu. Une image sans description bloque « Programmer » et « Publier maintenant » avec un message sous les médias. À valider par Adam : un champ de description par image choisie, nommé par l'image quand il y en a plusieurs, la maquette n'en montrant qu'un ; la durée des vidéos absente de « Vidéo · 24 nov. », l'API ne la connaissant pas ; les médias grisés une fois 4 choisis ; un média se retire en le décochant dans la fenêtre, la maquette Main n'ayant pas de bouton de retrait ; l'onglet « Importer » arrive avec le T12d ; textes absents des maquettes : bibliothèque vide, échec du chargement, échec de l'enregistrement d'une description, « Décrivez chaque image pour les personnes malvoyantes. ».)

#### T12d Import depuis l'ordinateur
Statut : fait
- [x] Onglet « Importer » de la fenêtre : glisser-déposer et « Parcourir les fichiers », envoi à l'adresse signée, le média rejoint la bibliothèque et la sélection. (Chaque fichier est vérifié comme l'API le fait, type et taille, puis envoyé : `POST /media/upload-url`, puis `PUT` à l'adresse signée, sans jeton. Les médias reçus passent en tête de la bibliothèque, choisis après les autres jusqu'à 4, et la fenêtre revient sur « Bibliothèque » pour les décrire ; un fichier refusé laisse la fenêtre sur « Importer » avec son message. Les mocks signent des adresses et reçoivent les fichiers ; un parcours Playwright envoie une image à la vraie API. À valider par Adam : le retour sur « Bibliothèque » après l'envoi, la maquette ne montrant pas la suite ; la teinte d'accent de la zone quand des fichiers la survolent ; textes absents des maquettes : « Envoi en cours… » et les messages d'un fichier refusé, qui commencent par son nom entre guillemets : « n’est pas une image ou une vidéo acceptée : JPEG, PNG, WebP, GIF, MP4 ou MOV. », « est vide. », « dépasse la taille permise : 10 Mo pour une image, 200 Mo pour une vidéo. », « n’a pas pu être envoyé. Réessayez. ».)

#### T12e Stockage R2
Statut : fait
Prérequis : compte Cloudflare, bucket `fanal-media` et clés de `docs/setup-comptes.md`, accord d'Adam.
- [x] Adaptateur R2 en ligne : URL signée de R2, lecture publique des fichiers ; le disque reste en local et en CI. (Voir `docs/media.md`, « R2 ». Les cinq réglages `R2_` choisissent R2, sans eux le disque ; une partie seulement arrête l'API au démarrage. L'adresse `PUT` de l'API S3 de R2 est signée par l'API (Signature Version 4, sans SDK d'AWS, vérifiée sur l'exemple de la documentation de S3) pour le type et la taille du fichier, 15 minutes. Lecture sur `https://media.fanal.issoufi.fr`, domaine du bucket choisi par Adam le 7 décembre 2026, à connecter dans Cloudflare (`docs/deployment.md`, « First deployment », étape 6). `R2_ENDPOINT` construit depuis le secret GitHub `CLOUDFLARE_ACCOUNT_ID`, les clés lues dans Secret Manager.)

### T13 File de tâches, répartiteur et Simulateur
Statut : fait, découpé en six sous-étapes (une par session)
Maquettes : Scheduled, Published, PublishFailed. Architecture : « Programmation et connecteurs ».

#### T13a Répartiteur et Simulateur
Statut : fait
- [x] Table `jobs`, prise des tâches dues avec `FOR UPDATE SKIP LOCKED`, nouvelles tentatives à 1, 5 et 15 minutes, échec définitif après 5 essais. (Voir `docs/queue.md`. Le répartiteur prend 20 tâches au plus par passage, une transaction par tâche ; une tâche illisible échoue tout de suite. Choix à valider par Adam : la 4e nouvelle tentative attend encore 15 minutes, soit 5 essais en 36 minutes, alors que la maquette PublishFailed écrit « 5 tentatives entre 10 h 00 et 10 h 21 » ; les e-mails suivent les mêmes nouvelles tentatives, alors qu'un échec d'envoi était définitif.)
- [x] Interface `Publisher` et connecteur Simulateur (latence et échec aléatoire réglables, identifiant externe fictif). (`SIMULATOR_LATENCY_MS` et `SIMULATOR_FAILURE_RATE`, 0 par défaut ; identifiant `sim-<réseau>-…` tiré de la clé d'idempotence, le même à chaque essai. À valider par Adam : la réponse d'un refus simulé, « Refus simulé : le réseau n’a pas accepté la publication. Fanal réessaie. », que l'écran d'échec affichera au T13c.)
- [x] Programmer et publier maintenant créent une tâche par cible ; clé d'idempotence par cible ; commande locale `uv run fanal dispatch` pour tester. (Une cible publiée n'est jamais renvoyée, une publication supprimée ou repassée en brouillon est sautée. La publication passe à « publiée » quand toutes ses cibles le sont, à « en échec » quand toutes sont réglées et qu'une a échoué. Le jeu de démo crée les tâches de ses publications programmées. Choix à valider par Adam : un compte expiré n'est pas encore refusé à l'envoi, le Simulateur publie partout jusqu'au T17.)
- [x] Tests : double appel du répartiteur sans double publication, reprise après échec. (Sur Postgres : deux répartiteurs en même temps publient une cible une seule fois, et règlent ensemble une publication à deux cibles grâce au verrou de la publication ; une cible refusée repart une minute plus tard.)

#### T13b Route du répartiteur et répétition
Statut : fait
- [x] `POST /internal/dispatch` protégé (jeton OIDC en production, secret partagé en local). (Voir `docs/queue.md`, « Route ». Jeton de Google vérifié hors ligne avec les clés publiques de Google, gardées une heure : signature RS256, émetteur, audience `SCHEDULER_AUDIENCE`, expiration et compte de service `SCHEDULER_SERVICE_ACCOUNT` à l'e-mail vérifié ; secret `INTERNAL_SECRET` en local ; 401 sinon, avant tout accès à la base ; 503 si les clés de Google sont injoignables. Dépendance : l'extra `crypto` de PyJWT, déjà utilisé, qui apporte `cryptography` pour vérifier RS256. La tâche Cloud Scheduler et les réglages de Cloud Run sont ajoutés au T05c.)
- [x] Répétition quotidienne : la réussite crée la publication du lendemain. (Voir `docs/queue.md`, « Daily posts ». Une fois publiée, la publication quotidienne crée sa copie programmée le lendemain à la même heure dans le fuseau de son auteur, changements d'heure compris, avec ses tâches. Choix à valider par Adam : une publication en échec ne revient pas tant qu'elle n'est pas publiée ; une publication publiée en retard revient au premier jour à venir, sans rattraper les jours passés ; la copie part sans nouvelle validation, son contenu étant celui déjà approuvé ; la publication publiée garde sa répétition, la copie la porte pour la suite ; une série ne peut être arrêtée qu'à partir du T13c, avec « Annuler la programmation » sur la publication suivante.)

#### T13c Annulation, relance et e-mail d'échec (API)
Statut : fait (sorti de l'ancien T13c, trop gros pour une session)
- [x] `POST /posts/{id}/unschedule` : une publication programmée, ou en échec pour « Modifier pour X », repasse en brouillon ; ses tâches en attente sont retirées de la file. (Voir `docs/posts.md`, « Back to the drafts ». 409 `post-not-unschedulable` pour tout autre statut. Une tâche qu'un répartiteur exécute à ce moment est sautée plutôt qu'attendue, et trouve ensuite un brouillon. Les cibles en échec redeviennent en attente avec la dernière réponse du réseau, les cibles publiées le restent : reprogrammée, la publication ne part que là où elle a échoué. Annuler la publication suivante d'une série quotidienne arrête la série. Choix à valider par Adam : la publication garde sa date, ses comptes et sa répétition ; tout rédacteur de l'équipe peut annuler la publication d'un autre, comme il peut la programmer.)
- [x] `POST /posts/{id}/retry` (« Réessayer tel quel ») : les cibles en échec d'une publication en échec repartent tout de suite, les cibles publiées ne sont jamais renvoyées. (Une tâche par cible en échec, due tout de suite, pour 5 nouveaux essais ; la publication repasse à « programmée » et garde sa date. 409 `post-not-retryable` pour une publication qui n'a pas échoué, ou dont aucun compte en échec ne reste. Choix à valider par Adam : le contenu n'est pas revérifié, puisqu'il est parti tel quel sur les autres comptes ; la relance n'est pas limitée en nombre ; une cible relancée garde la réponse du réseau jusqu'à sa publication.)
- [x] E-mail à l'auteur quand une publication échoue, avec le lien vers son écran d'échec. (Voir `docs/queue.md`, « Failed posts ». Une tâche `send_email` mise en file dans la transaction qui fait échouer la publication, donc un e-mail par échec ; aucun quand l'auteur a supprimé son compte. Lien `<WEB_APP_URL>/publier/<id>`, la page que le T13d complétera de l'écran d'échec. Écrit dans les logs jusqu'au T05c. Textes absents des maquettes, tranchés le 6 décembre : objet « Votre publication n’est pas partie sur X » (plusieurs réseaux : « sur Facebook et X ») ; texte « Bonjour Camille Roux, / Fanal n’a pas pu publier « Arrivage du jeudi » sur X, malgré 5 tentatives. / Pour lire la réponse du réseau et réessayer, ouvrez ce lien : <lien> / Fanal » ; une publication sans titre est nommée par ses 50 premiers caractères, coupés entre deux mots et suivis de « … ».)

#### T13d Annulation de la programmation (web)
Statut : fait (sorti de l'ancien T13c ; l'écran d'échec passe aux T13e et T13f, qui demande d'abord des données à l'API)
Maquette : Scheduled.
- [x] Écran « Publication programmée » : « Annuler la programmation », puis « Remise en brouillon » avec « Reprogrammer » et « Voir les brouillons ». (Voir `docs/posts.md`, « Annuler la programmation ». Le bouton, à gauche des actions, appelle `POST /posts/{id}/unschedule` ; le dialogue passe à « Remise en brouillon », avec le crayon, la carte en pointillés et le statut « Brouillon », sans la note sur les refus. « Reprogrammer » reprogramme à la même date ; le bouton garde le focus d'un état à l'autre. Choix à valider par Adam : un échec s'affiche dans le dialogue plutôt qu'en toast, puisque la page derrière est inerte. Textes absents des maquettes : « Impossible d’annuler la programmation. Réessayez dans un instant. », « La programmation ne peut plus être annulée : la publication est peut-être déjà partie. », « Impossible de reprogrammer la publication. Réessayez dans un instant. », « Ce brouillon ne peut plus partir tel quel, par exemple si son heure est passée : ouvrez-le depuis vos brouillons. ».)

#### T13e Essais des cibles (API)
Statut : fait (sorti du T13d)
Maquette : PublishFailed.
- [x] L'API donne, pour chaque cible, la réponse du réseau, l'heure de publication, le nombre d'essais et les heures du premier et du dernier (« 5 tentatives entre 10 h 00 et 10 h 21 ») ; aujourd'hui `PostTargetResponse` n'en donne aucune. (Voir `docs/posts.md`, « How it went on each account », et `docs/queue.md`, « Tries ». Migration `14d3570225f4` : `attempts`, `first_attempt_at` et `last_attempt_at` sur `post_targets`, comptés par le répartiteur à chaque essai, au moment où il prend la tâche ; `PostTargetResponse` gagne `published_at`, `network_answer`, `attempts`, `first_attempt_at` et `last_attempt_at`. Choix à valider par Adam : « Réessayer tel quel » et la remise en brouillon remettent les essais à zéro, la réponse du réseau restant jusqu'à la publication ; une cible essayée avant la migration garde 0 essai. Avec les délais du T13a, le 5e essai part 36 minutes après le premier, et non 21 comme dans la maquette.)

#### T13f Écran d'échec
Statut : fait (sorti du T13d)
Maquette : PublishFailed.
- [x] Écran d'échec (PublishFailed) sur une publication en échec : réponse du réseau, tentatives, « Réessayer tel quel » et « Modifier pour X ». (Voir `docs/posts.md`, « Failure screen ». Le lien de l'e-mail, `/publier/<id>`, ouvre le dialogue par-dessus l'éditeur ; « Réessayer tel quel » appelle `retry` et suit la publication jusqu'à « Tout est en ligne » ; « Modifier pour X » appelle `unschedule` et rend la publication modifiable dans l'éditeur ; fermer le dialogue ouvre le tableau de bord. Les mocks gagnent la publication en échec de la maquette et la route `retry`, qui publie tout de suite. Le libellé d'un compte X passe par son identifiant, « X · @maisonlumen », dans ce dialogue et dans « Publication envoyée », comme les maquettes Published et PublishFailed. Écarts à valider par Adam : le fond #FDF6F3 de la ligne en échec prend `surfaceMuted` et la bordure #F1C9B8 de la réponse `dangerTint` ; la publication en échec des mocks reprend le titre de la publication programmée « Ouverture du week-end », comme la maquette. Textes absents des maquettes, tranchés le 6 décembre : le pluriel « Échec sur 2 réseaux » ; « 1 tentative à 10 h 00 » ; « Nouvel essai en cours », en badge et sous le compte, pendant le nouvel essai ; « Impossible de relancer la publication. Réessayez dans un instant. », « Cette publication ne peut plus être relancée telle quelle : elle n’est plus en échec. », « Impossible de remettre la publication en brouillon. Réessayez dans un instant. », « Cette publication ne peut plus être modifiée : elle n’est plus en échec. ».)

### T14 Calendrier
Statut : fait, découpé en quatre sous-étapes (une par session)
Maquettes : Calendar, CalendarWeek (TabletCalendar et MobileCalendar au T22).

#### T14a Route du calendrier
Statut : fait
- [x] `GET /calendar` sur une période, filtres par réseau. (Voir `docs/posts.md`, « Calendar ». `from` inclus et `to` exclu, avec leur décalage horaire, 62 jours au plus ; `networks` répété garde les publications qui partent sur l'un d'eux. Toutes les publications datées de la période, quel que soit leur statut, la plus proche d'abord ; un brouillon sans date n'y figure jamais ; une publication publiée garde la date prévue. Même réponse que `GET /posts`. Client `listCalendar` et route des mocks. Choix à valider par Adam : la limite de 62 jours, deux mois, au-delà des six semaines d'une grille ; le filtre `network` de `GET /posts` passe par le même filtre de plusieurs réseaux.)

#### T14b Calendrier, vue mois
Statut : fait
Maquette : Calendar.
- [x] Vue mois : grille du lundi au dimanche, aujourd'hui mis en avant, publications colorées par statut, navigation mois précédent et suivant, « Aujourd’hui », filtres par réseau, compteurs et « À venir ». (Voir `docs/posts.md`, « Calendar » de « Web app ». Le mois vient de `?jour=` ou du jour de l'utilisateur ; une lecture de `GET /calendar` par mois ; une publication ouvre la semaine de son jour, `?vue=semaine&jour=…`, qui reste une page d'attente jusqu'au T14c. Les mocks gagnent les autres publications de la maquette, reprises de la démo de l'API. Choix à valider par Adam : le kit apprend l'état « Échec » (`CalendarEvent`, `StatusPill`, sur `dangerTint`), absent de la maquette ; une publication à valider s'affiche « Programmée », comme « Nouvelles suspensions » dans la maquette, et une publication renvoyée par une relecture « Brouillon » ; « À venir » laisse de côté les publications en échec ; les filtres agissent dans le navigateur, sans relire l'API ; aujourd'hui reste mis en avant dans les semaines autour du mois. Écarts à valider par Adam : le gris #8A9097 des jours hors du mois prend `inkMuted` et la bordure #C4C8C2 des filtres `borderStrong` ; les filtres passent de 36 à 44 px de haut pour le tactile ; la colonne de droite part de 320 px au lieu de 280 pour que les trois compteurs ne se touchent pas, même rendu à 1440 px, et passe sous la grille quand la page n'a pas la place des deux (à 1280 px). Textes absents des maquettes, tranchés le 6 décembre : « Vue du calendrier », nom de la bascule Semaine et Mois lu par les lecteurs d'écran ; « Rien de prévu d’ici la fin du mois. » quand « À venir » est vide.)

#### T14c Calendrier, vue semaine
Statut : fait
Maquette : CalendarWeek.
- [x] Vue semaine : heures de 8 h à 20 h, publication choisie détaillée à droite, bascule Semaine et Mois. (Voir `docs/posts.md`, « Calendar » de « Web app ». La semaine vient de `?jour=`, la publication détaillée de `?publication=`, ou à défaut la prochaine à partir, comme « Portrait de verrier » dans la maquette ; un clic sur une publication du mois ouvre sa semaine avec elle en détail. L'en-tête est partagé avec la vue mois ; le kit gagne la forme courte de `CalendarEvent`, l'heure et le titre sur une ligne, l'état lu par les lecteurs d'écran. Choix à valider par Adam : une publication avant 8 h se place à 8 h, une après 19 h à 19 h, avec son heure exacte ; deux publications à moins d'une heure se partagent la largeur du jour, côte à côte ; la ligne de l'heure suit l'heure de l'utilisateur, en `dangerStrong` ; pendant le chargement d'une autre semaine, le détail attend, vide. Écarts à valider par Adam : les lignes des heures #F1F2EF prennent `surfaceSunken` ; la bordure de 2 px de la publication choisie prend l'épaisseur forte de 1,5 px ; le disque du jour de 30 px prend `badgeMd` (32 px) et le titre de 18 px la taille `title` (16 px) ; la colonne de droite passe sous la semaine quand la page n'a pas la place des deux (à 1280 px). Texte absent des maquettes, tranché le 6 décembre : « Aucune publication cette semaine. ».)
- [x] Clic sur une publication : ouverture dans l'éditeur. (Un clic détaille la publication à droite, comme dans la maquette ; « Modifier » l'ouvre dans l'éditeur, `/publier/<id>`, pour les administrateurs et les éditeurs, sauf une publication publiée. Une publication en échec y ouvre l'écran d'échec.)

#### T14d Calendrier, actions du détail
Statut : fait (sorti du T14c)
Maquette : CalendarWeek.
- [x] « Voir l’aperçu » : aperçu en grand de la publication choisie, sans quitter le calendrier. (Voir `docs/posts.md`, « Calendar » de « Web app ». Le bouton ouvre l'aperçu plein écran de l'éditeur, comme le lien vers FullPreview de la maquette, pour tous les rôles : la publication sur chacun de ses comptes, à sa date prévue, sans action principale. Choix à valider par Adam : le calendrier réutilise le composant de l'éditeur, qui apprend le libellé de son bouton de retour. Texte absent des maquettes, tranché le 6 décembre : « Retour au calendrier », à la place de « Retour à l’édition ».)
- [x] « Dupliquer » : nouveau brouillon copié de la publication choisie, ouvert dans l'éditeur. (Un `POST /posts` enregistre la copie, puis l'éditeur l'ouvre à sa propre adresse ; aucune route nouvelle dans l'API. Choix à valider par Adam : la copie garde le titre, le texte, le fil, les comptes et les médias, mais ni la date prévue ni la répétition, pour ne pas partir dans le passé ; le titre reste le même, sans « Copie de » ; le bouton est réservé aux administrateurs et aux éditeurs, quel que soit l'état de la publication, publiée comprise ; un échec reprend le message de l'éditeur, « Impossible d’enregistrer le brouillon. », avec « Réessayer ».)
- Les chiffres « Impressions » et « Interactions » d'une publication publiée viennent avec les statistiques du T19.

## Phase 3 : équipe et réseaux

### T15 Équipe, invitations et droits
Statut : fait, découpé en sept sous-étapes
Maquettes : Accounts (partie équipe), InviteMember, AccessDenied, Signup (page de l'invitation). Doc : `docs/team.md`.
- [x] Invitation par e-mail avec lien valable 7 jours, acceptation avec création de compte ou connexion. (API au T15a, dialogue au T15b, page du lien au T15c.)
- [x] Changement de rôle et de « validation requise » par un admin. (API au T15a, « validation requise » au T15b, rôle au T15e.)
- [x] Droits vérifiés dans les cas d'usage ; écran accès refusé sur 403 ; tests par rôle. (Cas d'usage et tests par rôle de l'API au T15a, demande d'accès au T15d, écran au T15f.)

#### T15a API de l'équipe
Statut : fait
- [x] Membres : `GET /members`, `PATCH /members/{user_id}` ; invitations : `POST /invitations`, `GET /invitations/{token}`, `POST /invitations/{token}/accept`. (Voir `docs/team.md`. Aucune migration : les tables `memberships` et `invitations` existaient. `GET /invitations/{token}` rejoint la table des routes de `docs/architecture.md`, pour que la page du lien affiche l'espace et l'adresse avant l'acceptation. Les droits sont vérifiés dans les cas d'usage, testés par rôle et sur Postgres, avec un test d'isolation des espaces. Choix à valider par Adam : un compte ne travaille que dans un espace, puisque la session s'ouvre toujours dans le premier et qu'aucune maquette ne montre de sélecteur d'espace ; inviter ou faire accepter l'adresse d'un membre répond 409 `already-member`, celle d'un compte d'un autre espace 409 `member-elsewhere` ; un compte sans espace accepte avec son mot de passe, une adresse nouvelle crée son compte (nom et mot de passe, règles de l'inscription) ; la session ouverte par l'acceptation se ferme avec le navigateur, comme une connexion sans « Rester connecté » ; une nouvelle invitation de la même adresse remplace celle en attente ; les invitations en attente ne sont pas listées, la maquette ne montrant que les membres ; seule la publication d'un éditeur passe par une relecture, l'API garde `requires_review` à `false` pour un admin ou un lecteur ; l'espace garde au moins un admin (409 `last-admin`) ; tous les membres lisent l'équipe, lecteurs compris ; le lien de l'e-mail mène à `/invitation?jeton=`, route à ajouter à la table des routes de `docs/maquettes/README.md` avec l'accord d'Adam au T15c. Texte absent des maquettes, tranché le 6 décembre : l'e-mail d'invitation, objet « Camille Roux vous invite sur Fanal », texte dans `docs/team.md`.)

#### T15b Écran de l'équipe
Statut : fait
Maquettes : Accounts (partie équipe), InviteMember.
- [x] Section « Équipe » de `/comptes` : membres, rôles, « validation requise » ; dialogue « Inviter un membre » et son état « C’est envoyé ». (Voir `docs/team.md`, « Web app ». La page lit `GET /members` dans le chargeur de sa route ; le dialogue envoie `POST /invitations`, et l'équipe ne change qu'à l'acceptation du lien (T15c). Parcours e2e sur la vraie API : `e2e/team.spec.ts`. Choix à valider par Adam : les rôles gardent un libellé unique, « Administrateur », « Rédacteur », « Lecteur », là où la maquette écrit « Administratrice » pour Camille Roux ; les initiales de l'utilisateur prennent la couleur signal, celles des autres la teinte ; la case de relecture d'un lecteur reste vide ; un rédacteur ou un lecteur lit l'équipe sans case ni bouton « Inviter un membre » ; le champ de l'adresse part vide, sans l'adresse préremplie de la maquette ; l'adresse prend le focus à l'ouverture du dialogue, plutôt que le bouton de fermeture ; un échec reprend le message des brouillons, « Le serveur ne répond pas. Vérifiez votre connexion puis réessayez. » ; « Connecter un compte » et la liste des comptes viennent au T17. Écarts à valider par Adam : le dialogue prend la largeur `md` (560 px) au lieu de 600 ; la pastille du rôle passe de 28 à 24 px de haut ; les marges de 14 px prennent `space[4]` ; le fond #F7F8F6 des cartes de rôle prend `surfaceMuted`. Textes absents des maquettes, tranchés le 6 décembre : « Cette personne fait déjà partie de l’équipe. » et « Cette adresse a déjà un compte dans un autre espace de travail. », sous l'adresse.)
- [x] Changement de « validation requise » par un admin : case d'un rédacteur dans sa ligne, qui suit le clic tout de suite et revient en arrière sur un échec, avec « Réessayer ».

#### T15c Page de l'invitation
Statut : fait
Maquette : Signup (structure).
- [x] Page `/invitation?jeton=` : espace, rôle et personne qui invite ; création du compte ou mot de passe du compte existant ; session ouverte dans l'espace. (Voir `docs/team.md`, « Web app ». Le chargeur de la route lit `GET /invitations/{token}` ; l'acceptation ouvre la session comme une connexion sans « Rester connecté », oublie les données et le brouillon d'un autre compte dans l'onglet, puis ouvre le tableau de bord. Les mocks partent d'une invitation de `lea@maisonlumen.fr`, `/invitation?jeton=mock-invitation-demo`. Les libellés des rôles passent dans `src/constants/roles.ts` et `src/utils/roles.ts`, partagés avec l'équipe ; les champs de mot de passe et l'étape de statut du mot de passe oublié remontent à la racine de `features/auth`. Choix à valider par Adam : la page reprend la structure de Signup, carte large, adresse de l'invitation en lecture seule sous l'intitulé « E-mail professionnel » ; une adresse sans compte donne son nom, un nouveau mot de passe et accepte les conditions ; l'adresse d'un compte donne son seul mot de passe, avec « Mot de passe oublié ? » et le bouton « Se connecter » de la maquette Login ; la route `/invitation` reste à ajouter à la table des routes de `docs/maquettes/README.md`, avec l'accord d'Adam. Textes absents des maquettes, tranchés le 6 décembre : le titre « Rejoindre Maison Lumen » (« Rejoindre l’équipe » sans nom), « Camille Roux vous invite avec le rôle rédacteur. » (« Camille Roux vous invite. » pour un rôle inconnu, « Votre rôle dans l’équipe : rédacteur. » sans la personne qui invite), « Renseignez votre nom. », « Raccourcissez votre nom : 120 caractères au plus. », « Mot de passe incorrect. », « Vous faites déjà partie de cet espace de travail. Connectez-vous pour y accéder. », « Votre compte travaille déjà dans un autre espace de travail. », « Ce lien d’invitation n’est plus valable : il a expiré, a déjà servi ou a été remplacé. », et le titre de l'onglet « Fanal, invitation ».)
- [x] Lien inconnu, accepté ou expiré : message et retour à la connexion. (Un lien sans jeton, ou que l'API refuse à l'ouverture comme à l'envoi, affiche l'étape de statut du mot de passe oublié avec l'icône `link`. Parcours e2e sur la vraie API : `e2e/auth.spec.ts`, un lien inconnu ; l'acceptation, qui demande le jeton de l'e-mail, est couverte avec les mocks. Écart à valider par Adam : l'icône `link`, aucune maquette ne montrant cette étape. Textes absents des maquettes, tranchés le 6 décembre : « Ce lien d’invitation ne fonctionne plus » et « Il a expiré, a déjà servi ou une invitation plus récente l’a remplacé. Demandez-en une nouvelle à un administrateur de l’équipe. » ; « Retour à la connexion » vient de la maquette ForgotPassword.)

#### T15d API de la demande d'accès
Statut : fait
Maquette : AccessDenied (« Demander l’accès rédacteur » et « Demande envoyée à Camille Roux, administratrice. Vous recevrez un e-mail dès qu’elle aura répondu. »).
- [x] `POST /access-requests` : un lecteur demande l'accès rédacteur ; l'API envoie un e-mail au premier admin de l'espace et répond son nom ; demandes limitées par membre. (Voir `docs/team.md`, « Access requests ». Réponse 202 `{"admin_name": "Camille Roux"}` ; un admin ou un rédacteur reçoit 409 `access-not-needed`, un espace sans admin 409 `no-admin` ; 3 demandes par jour et par membre, puis 429. Migration : le type de tentative `access_request_by_user` rejoint la contrainte de `auth_attempts`. Choix à valider par Adam : la demande part au seul admin entré le premier dans l'espace, celui que nomme la maquette ; elle ne laisse aucune trace dans l'équipe, l'admin y répond en changeant le rôle (liste déroulante du T15e, en attente de sa décision) ; 3 demandes par jour. Textes absents des maquettes, tranchés le 6 décembre : l'e-mail à l'admin, objet « Inès Leroy demande l’accès rédacteur sur Fanal », texte dans `docs/team.md`.)
- [x] E-mail au membre dont un admin change le rôle, pour la réponse promise par la maquette. (Pas d'e-mail pour un admin qui change son propre rôle, ni pour un changement de la seule relecture. Texte absent des maquettes, tranché le 6 décembre : objet « Votre rôle sur Fanal a changé », texte dans `docs/team.md`. Un refus de l'admin n'envoie rien : aucune maquette ne le prévoit.)

#### T15f Écran accès refusé
Statut : fait
Maquette : AccessDenied.
- [x] Écran accès refusé sur un 403 `role-not-allowed`, avec « Demander l’accès rédacteur » (API au T15d). (Voir `docs/team.md`, « Web app ». `components/AccessDeniedPage/` remplace l'éditeur de `/publier` pour un lecteur, dans la mise en page de l'app ; « Demander l’accès rédacteur » envoie `POST /access-requests`, puis le message de la maquette remplace les boutons et prend le focus ; un échec s'affiche sous les boutons. Un 403 `role-not-allowed` renouvelle la session (`api/session/authorizedFetch.ts`), qui rapporte le rôle donné depuis par un admin ; un 409 `access-not-needed` aussi. Les mocks gagnent `POST /access-requests` et une invitation de lecteur, `/invitation?jeton=mock-invitation-lecteur` (`ines@maisonlumen.fr`). Pas de parcours e2e sur la vraie API : une session de lecteur demande le jeton de l'e-mail d'invitation, le parcours est couvert avec les mocks. Choix à valider par Adam : l'écran s'affiche d'après le rôle de la session, avant tout 403, sur `/publier` seulement ; `/publier/{id}` garde l'éditeur en lecture seule du T10, où le lecteur lit la publication, ce que la maquette lui permet (« permet de consulter ») ; un rédacteur devenu lecteur voit l'écran à son premier changement refusé, après le toast de l'échec ; un lecteur devenu rédacteur obtient l'éditeur en cliquant sur le bouton ; la barre latérale marque « Publications », comme sur l'éditeur ; « Voir le calendrier » mène à `/calendrier`. Écarts à valider par Adam : « Demande envoyée à Camille Roux, administrateur. Vous recevrez un e-mail dès sa réponse. » au lieu de « administratrice » et « dès qu’elle aura répondu », l'API ne connaissant pas le genre de l'admin ; le rond du cadenas fait 44 px au lieu de 56 ; le titre 24 px (`display-md`) au lieu de 26 ; la marge du bas 40 px (`space[10]`) au lieu de 48 ; icône `lock` ajoutée à `@fanal/ui`. Textes absents des maquettes, tranchés le 6 décembre : « Votre rôle de lecteur permet de consulter le calendrier et les statistiques, mais pas de créer de publication. » sans nom d'espace ; « Demande envoyée. Vous recevrez un e-mail dès sa réponse. » sans nom d'admin ; « Votre rôle vous permet déjà de créer des publications : rechargez la page. » ; « Votre espace de travail n’a plus d’administrateur pour recevoir la demande. » ; « Vous avez déjà envoyé plusieurs demandes aujourd’hui. Réessayez demain. » ; un serveur qui ne répond pas reprend le message des brouillons, « Le serveur ne répond pas. Vérifiez votre connexion puis réessayez. » ; le titre de l'onglet « Fanal, accès refusé » vient du `<title>` de la maquette.)

#### T15e Changement de rôle
Statut : fait (sorti du T15b) ; maquettes livrées le 5 décembre 2026, critères détaillés dans `docs/maquettes/complements-5-decembre.md`
Maquettes : TeamRoles, MobileTeamRoles.
- [x] Changement de rôle d'un membre par un admin (`PATCH /members/{user_id}`, prêt au T15a) : liste déroulante Admin / Rédacteur / Lecteur à la place de la pastille, pour un admin (décision d'Adam du 5 décembre 2026). (Voir `docs/team.md`, « Web app », « Roles ».)
- [x] Liste native stylée comme un champ, « Rôle de <nom> » lu par les lecteurs d'écran, visible au-dessus de la liste sur téléphone, où la liste prend toute la largeur (`TeamSection/MemberRow/RoleSelect/`).
- [x] Envoi immédiat, sans confirmation ; liste en attente, grisée avec l'indicateur ; toast « <Nom> est maintenant <rôle>. Un e-mail l’en informe. » ; échec réseau ou 5xx : ancienne valeur et toast « Le rôle de <Nom> n’a pas pu être changé. » avec « Réessayer » (`hooks/useMemberRole/`).
- [x] Case « Validation requise avant publication » d'un rédacteur selon la réponse de l'API ; « Lit les publications, sans en créer » pour un lecteur ; « Publie sans validation » pour un admin.
- [x] Sa propre ligne : pastille fixe et aide pour le seul admin ; sinon liste, et « Ne plus être administrateur ? » avec « Annuler » et « Devenir rédacteur » ou « Devenir lecteur » ; après confirmation, session renouvelée et page au nouveau rôle.
- [x] 409 `last-admin` : la liste reprend « Administrateur », encadré d'erreur sous la ligne.
- [x] Rédacteurs et lecteurs : pastilles en lecture seule ; état vide « Vous êtes seul dans l’équipe » avec « Inviter un membre ».
- [x] Tests : libellés, hook (succès, échec, 5xx, 409, son propre rôle), liste, ligne, confirmation, état vide, section avec les mocks de `PATCH /members`, axe ; parcours `e2e/roles.spec.ts` (un admin passe un lecteur en rédacteur), lancé dans le projet `roles` après celui de la validation, qui lit aussi les e-mails de la file.

À valider par Adam :
- Ajout au kit `@fanal/ui` : l'icône `chevronDown` de la liste des rôles. La fenêtre « Ne plus être administrateur ? » et celle de la démo partagent le style du panneau depuis le bas sur téléphone (`styles/dialogs.css.ts`).
- Pendant l'envoi, la liste est `aria-disabled` plutôt que `disabled`, comme les boutons en attente du kit : elle garde le focus du clavier et refuse un autre choix ; l'aspect grisé est celui de la maquette.
- Textes dérivés de la maquette : « Vous deviendrez lecteur. » et « Devenir lecteur », pour un admin qui choisit Lecteur (la maquette montre Rédacteur) ; « Rôle de Camille Roux (vous) » sur sa propre ligne, comme la maquette ; aucun toast quand l'admin change son propre rôle, puisqu'aucun e-mail ne part (l'API ne prévient pas l'auteur du changement).
- Téléphone : les membres restent des lignes dans la carte « Équipe » de `/comptes`, sans la page « Équipe » à part ni le lien « ‹ Menu » de MobileTeamRoles ; la liste fait 44 px de haut (48 px sur la maquette, jeton le plus proche).
- Le chargement de l'équipe reste celui de la route (lecture avant l'affichage de la page) : pas de squelette de la liste, que la page n'affiche jamais.
- La marque de l'état vide fait 44 px (48 px) et son icône 24 px (22 px), jetons les plus proches.
- Le message 409 `last-admin` reste sous la ligne jusqu'au changement suivant d'un rôle.
- Les mocks gardent l'équipe de la maquette Accounts (Camille Roux, Hugo Martin) ; Paul Garnier, lecteur de TeamRoles, n'y est pas ajouté : l'invitation `mock-invitation-lecteur` donne un lecteur.

#### T15g Page d'invitation alignée sur sa maquette
Statut : fait ; critères dans `docs/maquettes/complements-5-decembre.md`
Maquettes : Invitation, MobileInvitation.
- [x] Résumé de l'invitation, textes, états d'erreur et de chargement, toast de bienvenue de la maquette ; `requires_review` et `expires_at` dans `GET /invitations/{token}`. (Voir `docs/team.md`, « Page of the link ». Le kit gagne un titre de `Toast` et un contenu sous le message de `Callout` ; `Avatar` de l'app gagne la forme carrée ; la pulsation des squelettes passe du tableau de bord à `src/styles/skeleton.css.ts`. Le chargeur de la route n'attend plus la lecture, pour montrer le squelette. Le parcours e2e de la validation vérifie le résumé, la date de validité et le toast.)
- À valider par Adam :
  - les liens « conditions d'utilisation » et « politique de confidentialité » de la case restent du texte jusqu'au T23d, qui crée leurs pages ;
  - sur un téléphone, les champs et le bouton de 48 px et le texte de 16 px de MobileInvitation prennent les jetons les plus proches, `control-lg` (44 px) et les tailles du bureau ; le carré de l'espace de 44 px et de rayon 11 prend `radius.md` (10) ; la marque ronde de 48 px de l'erreur de chargement prend `control-lg` ;
  - la phrase du rôle sort de la liste de définitions (`<p>` après le `<dl>`), la maquette la mettant en `<dd>` sans `<dt>`, ce qu'axe refuse ;
  - la date de validité suit l'horloge du navigateur, le visiteur n'ayant pas encore de fuseau ;
  - « Réessayer » garde la carte d'erreur, bouton occupé, pendant la nouvelle lecture, au lieu de revenir au squelette.
- Textes absents des maquettes, tranchés le 6 décembre : les phrases du rôle d'un admin (« Vous gérez les comptes et l’équipe, et publiez sans validation. »), d'un rédacteur sans validation (« Vous écrivez et programmez des publications sur tous les comptes. ») et d'un lecteur (« Vous consultez le calendrier et les statistiques, sans rien modifier. ») ; « Connexion… » pendant l'envoi d'un compte existant ; « Fanal ne permet qu’un espace par compte. Demandez une invitation pour une autre adresse. » quand l'admin a supprimé son compte ; « Bienvenue » et « Vous avez rejoint l’équipe » sans prénom ni nom d'espace.

### T16 Validation des publications
Statut : fait, découpé en cinq sous-étapes
Maquette : Review. Doc : `docs/posts.md`, « Reviews ».
- [x] Un editor avec validation requise soumet au lieu de programmer ; un admin approuve ou demande des modifications avec commentaire. (API au T16a, soumission dans l'éditeur au T16b, décision sur l'écran Review au T16c, « Annuler ma décision » au T16e.)
- [x] Liste des publications à valider, badge dans la navigation, e-mail à l'auteur. (E-mails au T16a, liste et badge au T16d.)

#### T16a API de la validation
Statut : fait
- [x] `POST /posts/{id}/submit`, `POST /posts/{id}/approve`, `POST /posts/{id}/request-changes` avec un commentaire ; e-mail de la décision au membre qui a soumis. (Voir `docs/posts.md`, « Reviews ». La liste des publications à valider existait : `GET /posts?status=pending_review`. Tests des cas d'usage, des routes et du parcours entier sur Postgres, isolation des espaces comprise.)
- [x] Historique d'une publication pour l'écran Review : `GET /posts/{id}/history` ; `requires_review` dans l'espace de la session. (Migration : table `submissions`, qui garde chaque soumission, son membre et son heure ; la démo soumet les publications de Hugo, pour « Hugo Martin a soumis la publication ».)
- Choix à valider par Adam : une table `submissions` et la route `GET /posts/{id}/history` rejoignent les tables et les routes de `docs/architecture.md` ; seul un rédacteur avec validation requise soumet, un admin ou un rédacteur sans validation reçoit 409 `review-not-required` ; ce rédacteur reçoit 403 `review-required` sur `schedule` et `publish-now` ; la soumission vérifie la publication comme la programmation, date à venir comprise, pour qu'un admin ne valide que ce qui peut partir ; la validation la vérifie de nouveau et refuse une date passée entre-temps (422 `past_date`), l'admin demande alors des modifications ; le commentaire est obligatoire et tient en 2 000 caractères ; l'e-mail de la décision part au dernier membre qui a soumis, ou à défaut à l'auteur, sauf s'il est l'admin qui décide ou a quitté l'espace ; aucun e-mail aux admins à la soumission, la liste et le badge du T16c les préviennent ; tous les membres lisent l'historique, lecteurs compris ; « Réessayer tel quel » et « Annuler la programmation » restent permis à ce rédacteur, une publication renvoyée aux brouillons repassant par la soumission. Textes absents des maquettes, tranchés le 6 décembre : les deux e-mails, objets « Votre publication est validée » et « Des modifications sont demandées sur votre publication », textes dans `docs/posts.md`.

#### T16b Soumission dans l'éditeur
Statut : fait
Maquette : aucune pour le bouton, l'éditeur de la maquette Main ne montrant que « Programmer ».
- [x] Un rédacteur avec validation requise soumet sa publication (`POST /posts/{id}/submit`) à la place de la programmer ; l'éditeur lit `requires_review` dans la session. (Voir `docs/posts.md`, « Editor » de « Web app ». « Programmation » perd « Publier maintenant », refusé par l'API ; le bouton principal, dans la page et l'aperçu plein écran, vérifie la publication comme « Programmer », date à venir comprise, puis la soumet et ouvre « Publication soumise ». Les mocks gagnent `submit` et `GET /posts/{id}/history`, et l'invitation `/invitation?jeton=mock-invitation-demo` ouvre une session de rédacteur avec validation. `StatusPill` du kit apprend « À valider » et « Modifications demandées », textes de la maquette Review.)
- [x] Une publication renvoyée par une relecture affiche le commentaire de l'admin dans l'éditeur, puis se soumet de nouveau. (Bandeau au-dessus des cartes, lu dans l'historique de la publication ; la publication renvoyée revient dans les brouillons et leur compteur, avec « Modifications demandées ». Pas de parcours e2e sur la vraie API : une session de rédacteur avec validation demande le jeton de l'e-mail d'invitation, le parcours est couvert avec les mocks.)
- Choix à valider par Adam : « Publier maintenant » disparaît pour ce rédacteur ; le libellé « Soumettre pour validation » ; la confirmation reprend le dialogue de la maquette Scheduled, sous une horloge, sans « Annuler la programmation » (aucune route ne retire une soumission) ; le commentaire s'affiche dans le bandeau du kit (`Banner`), pour tous les rôles ; les publications renvoyées rejoignent les brouillons et leur compteur dans la barre latérale. Écart à valider par Adam : le fond ambré #FDF3DF et le texte #6B4A00 de « À valider » dans la maquette Review n'ont pas de jeton, la pastille prend `signal` et `onSignal`. Textes absents des maquettes, tranchés le 6 décembre : « Soumettre pour validation » ; « Publication soumise », « Un administrateur la relira. Une fois validée, elle partira à l’heure prévue. » et « Vous recevrez un e-mail dès sa décision. » ; « Camille Roux demande des modifications : « … » », « Un administrateur » quand l'admin a supprimé son compte.

#### T16c Écran Review
Statut : fait
Maquette : Review (`/validation`).
- [x] Écran `/validation` : publication soumise, aperçu par réseau, « Valider et programmer », « Demander des modifications » avec « Commentaire pour Hugo », historique (`GET /posts/{id}/history`). (Voir `docs/posts.md`, « Review screen ». L'écran d'une publication s'ouvre sur `/validation?publication=<id>`, comme `?publication=` du calendrier, sans toucher à la table des routes ; sans id, `/validation` reste la page des publications à valider du T16d. `approve` prend un commentaire facultatif, gardé dans l'historique et cité dans l'e-mail, car la maquette le dit « Facultatif pour valider ». Les mocks gagnent `approve` et `request-changes`. `NetworkList` et `PostPreview` passent dans `src/components`, partagés avec la semaine du calendrier. Choix à valider par Adam : l'adresse `/validation?publication=<id>` ; l'écran s'ouvre à tous les membres, la décision aux seuls admins sur une publication qui attend ; le commentaire de validation dans l'e-mail ; une décision refusée (publication déjà décidée, date passée, publication incomplète) relit l'API sous un message court. Écarts à valider par Adam : « À valider » prend `signal` et `onSignal`, comme au T16b ; les compteurs viennent du texte de la publication, 228 caractères pour celle des mocks là où la maquette en montre 236 ; « Hugo est prévenu » reste au masculin pour tous, comme « Administrateur ». Textes absents des maquettes, tranchés le 6 décembre : « Son commentaire : » dans l'e-mail ; « Retour à la validation » dans l'aperçu ; « aujourd’hui à 09 h 05 » et « aujourd’hui 09 h 05 », « le lundi 30 novembre à 17 h 42 » pour un jour plus ancien que la veille, l'année d'un autre jour ; « l’auteur » et « L’auteur » sans nom de membre, « Un ancien membre » pour un compte supprimé, « Soumise hier à … » sans nom ; « Elle partira à l’heure prévue. » sans date ; « Cette publication a déjà reçu une décision. », « Sa date prévue est passée : demandez des modifications pour la replanifier. », « Cette publication ne peut pas partir telle quelle : demandez des modifications. ».)

#### T16d Publications à valider
Statut : fait
Maquette : Dashboard (« À valider », « Valider », « Relire ») et MobileMenu (« Publications à valider »).
- [x] Page `/validation` sans publication : liste des publications à valider (`GET /posts?status=pending_review`), « Relire » ouvre l'écran du T16c ; état vide. (Voir `docs/posts.md`, « Posts to review ». Chaque publication reprend la carte « À valider » du Dashboard : initiales et nom de l'auteur, nom de la publication, « Hugo Martin · prévue le 10 déc. sur 3 comptes », « Valider » et « Relire ». Liste triée par date prévue, en grille de cartes d'au moins 340 px ; « 2 publications », « 1 publication » ou « Aucune » au-dessus, « Tout est validé. Rien en attente. » sans publication. La carte « À valider » du tableau de bord reste au T20, qui pourra reprendre `PendingPostCard`. Choix à valider par Adam : « Valider » approuve sans commentaire, comme la maquette ; la page s'ouvre à tous les membres, « Valider » aux seuls admins ; boutons de 44 px au lieu de 40, comme ailleurs. Textes absents des maquettes, tranchés le 6 décembre : le titre d'onglet « Fanal, publications à valider » ; le toast « Publication validée », repris de la maquette Review, après « Valider », avec le focus rendu au titre.)
- [x] Badge du nombre de publications à valider dans la navigation, pour les admins. (Entrée « Publications à valider » de la maquette MobileMenu, avec son compteur, dans la barre latérale d'un admin, après « Brouillons » ; elle partage le cache de la liste, qu'une décision relit. Écart à valider par Adam : la maquette Sidebar n'a pas cette entrée. Le rail de la tablette et le menu du téléphone l'auront au T22.)

#### T16e Annuler ma décision
Statut : fait (route de l'API, puis bouton de l'écran Review)
Maquettes : Review (« Annuler ma décision »), ReviewUndo, MobileReviewUndo ; critères dans `docs/maquettes/complements-5-decembre.md`. Doc : `docs/posts.md`, « Reviews » et « Review screen ».
- [x] « Annuler ma décision » de la maquette demande une route de l'API qui remet la publication en attente. Décision d'Adam du 5 décembre 2026 : ajouter la route. (`POST /posts/{post_id}/cancel-decision`.)
- [x] Après une décision sur l'écran Review, « Annuler ma décision » (bouton discret, icône d'annulation) pour l'admin qui l'a prise seulement : l'historique dit `can_cancel_decision`, calculé par la règle du domaine.
- [x] Pendant l'appel : « Annulation… », bouton en attente.
- [x] Succès : statut « À valider », panneau « Votre décision » vide, toast « Décision annulée : la publication est de nouveau à valider. », focus sur « Votre décision » ; listes, badge et historique relus.
- [x] 409 `decision-not-cancellable` : « Trop tard pour annuler » avec la phrase de la maquette (publication partie avec « Voir la publication », publication reprise par l'auteur avec « Retour au tableau de bord »), sinon la phrase sans nom.
- [x] Erreur réseau : toast « Impossible d’annuler la décision. Réessayez dans un instant. » avec « Réessayer ».
- [x] Tests : composants, hook, mocks de `cancel-decision`, parcours `e2e/review.spec.ts` (valider puis annuler), axe.

À valider par Adam :
- Seul l'admin qui a pris la dernière décision l'annule (« ma décision ») ; un autre admin reçoit 409 `decision-not-cancellable`.
- L'annulation n'est possible que tant que la publication n'a pas bougé depuis la décision : pas modifiée ni soumise de nouveau par son auteur, pas déprogrammée puis reprogrammée, et, une fois validée, avant sa date prévue.
- La décision annulée disparaît de l'historique, plutôt qu'un nouvel événement « a annulé sa décision », qui demanderait un texte absent des maquettes.
- L'e-mail de la décision est retiré de la file s'il n'est pas encore parti ; parti, aucun e-mail ne prévient de l'annulation, faute de texte dans les maquettes.
- `can_cancel_decision` est un champ de la réponse de l'historique (`GET /posts/{post_id}/history`), que l'écran lit déjà, plutôt que de la publication.
- Le bouton n'apparaît qu'après une décision prise sur l'écran ; un admin qui rouvre plus tard une publication décidée voit, comme avant, la publication et son historique sans panneau.
- Pas d'étiquette « De retour » dans « À valider » : l'API ne garde aucune trace d'une décision annulée (elle quitte l'historique) ; il faudrait une nouvelle donnée.
- « La publication est partie le … » dès que la date prévue d'une publication validée est passée, même si l'envoi n'a pas encore eu lieu ou a échoué ; la date est la date prévue.
- « Hugo Martin a déjà repris la publication. » pour toute publication renvoyée dont l'annulation est refusée, avec le nom de qui l'a soumise ; sans nom, ou pour une publication validée puis déprogrammée et reprogrammée, la phrase des critères « La publication a changé depuis votre décision. Votre décision ne peut plus être annulée. », absente des maquettes.
- « Voir la publication » ouvre la publication dans l'éditeur (`/publier/<id>`, en lecture seule une fois partie), faute de page dédiée.
- Après un 409, le focus va sur la sortie de l’encadré (« Voir la publication » ou « Retour au tableau de bord »), puisque le bouton disparaît ; l’encadré, `role="alert"`, est annoncé.
- Icône `undo` ajoutée au kit, dessinée d'après la maquette ReviewUndo.

### T17 Comptes réseaux
Statut : fait, découpé en dix sous-étapes
Maquettes : Accounts (partie comptes), ConnectAccount, Reconnect, AccountSettings.
- [x] Connexion d'un compte simulé pour chaque réseau ; parcours OAuth prêt (state, PKCE) avec le Simulateur comme fournisseur. (API au T17a, écran au T17b.)
- [x] Jetons chiffrés en base (clé hors base) ; statut expiré et parcours de reconnexion. (Chiffrement et route de reconnexion au T17a, expiration et écran Reconnect au T17c.)
- [x] Paramètres d'un compte : nom affiché, réglages, déconnexion. (API au T17e, écran au T17f, déconnexion depuis l'écran au T17h ; effets des réglages : validation au T17g, signature au T17i, créneaux habituels au T17j.)
- [x] « Rechercher un compte à mentionner » dans la barre d'outils du texte : annuaire fictif de comptes fourni par le Simulateur, recherche par nom ou identifiant, mention insérée au curseur (sorti du T10f, décision d'Adam du 4 décembre 2026). (T17d.)

#### T17a API de connexion des comptes
Statut : fait
- [x] `POST /accounts/connect/{network}` et `POST /accounts/{id}/reconnect`, pour les admins : adresse d'autorisation du fournisseur, avec state et défi PKCE (S256) ; connexion en cours gardée dix minutes en base, state haché, vérificateur chiffré. (Table `account_connections` ; les connexions expirées sont effacées à chaque nouvelle connexion.)
- [x] `GET /accounts/callback/{network}` : vérifie le state, échange le code avec le vérificateur, enregistre le compte et son jeton chiffré, puis renvoie vers `/comptes` de l'app web. (Un state ne sert qu'une fois ; l'admin qui a lancé la connexion doit l'être encore. Une reconnexion renouvelle son compte, une nouvelle connexion renouvelle le compte de même réseau et même identifiant, ou en ajoute un.)
- [x] Le Simulateur comme fournisseur OAuth de chaque réseau : page d'autorisation de l'API qui accepte et renvoie un code signé, échange qui vérifie le défi PKCE. (`GET /simulator/{network}/authorize`, hors du document OpenAPI ; code JWT de cinq minutes signé d'une clé dérivée de `JWT_SECRET` ; compte au nom de l'espace, jeton de 60 jours.)
- [x] Jetons chiffrés avec Fernet (`cryptography`, déjà installé par `pyjwt[crypto]` et utilisé par l'API : aucune dépendance nouvelle), clé `TOKEN_ENCRYPTION_KEY` hors base. (`uv run fanal token-key` en tire une ; sans clé, l'API en tire une à chaque démarrage, comme pour `JWT_SECRET`. Voir `docs/accounts.md`.)

À valider par Adam :
- Les adresses de retour vers l'app web : `/comptes?connecte=<id du compte>`, ou `/comptes?echec=refus` (refus sur le réseau), `echec=expire` (state inconnu, déjà servi ou de plus de dix minutes), `echec=erreur` (autre cas). Le T17b les lira pour afficher la confirmation ou l'erreur.
- La page d'autorisation du Simulateur accepte aussitôt, sans écran : le parcours de la maquette ConnectAccount (choix du réseau, permissions) se fait dans l'app web au T17b, avant le départ vers le fournisseur.
- Le compte simulé prend le nom de l'espace (« Maison Lumen ») et un identifiant tiré de ce nom (`@maisonlumen`, « Page entreprise » sur LinkedIn), comme les comptes de démo.
- Une reconnexion garde le nom et l'identifiant du compte, même si le réseau renvoie un autre compte.
- Le secret `TOKEN_ENCRYPTION_KEY` de Secret Manager est à créer au T05c avec les autres (déjà listé dans `docs/setup-comptes.md`).

#### T17b Écran des comptes et connexion
Statut : fait
Maquettes : Accounts (partie comptes), ConnectAccount.
- [x] Liste des comptes de `/comptes` ; parcours « Connecter un compte » : choix du réseau, permissions, départ vers le fournisseur, retour et confirmation. (Section « Comptes connectés » au-dessus de l'équipe : une carte par compte, avec son réseau, son identifiant, son statut, « Publiées en déc. » et « Programmées », que `GET /accounts` donne désormais, et « Paramètres » vers `/comptes/<id>` ; tuile « Ajouter un compte » et bouton « Connecter un compte » pour les admins. Dialogue ConnectAccount en deux étapes, puis départ vers le Simulateur ; au retour, `?connecte=<id>` ouvre « C’est fait » et `?echec=<raison>` un toast. Voir `docs/accounts.md`, « Web app ». Parcours Playwright de bout en bout par le Simulateur.)

Écarts à valider par Adam :
- L'étape « Choisir les comptes » de la maquette est sautée : une connexion apporte un compte ; le dialogue compte donc « ÉTAPE 1 SUR 2 » et « ÉTAPE 2 SUR 2 ».
- Les chiffres des cartes viennent de `GET /accounts` : publications parties ce mois-ci, dans le fuseau du profil, et cibles en attente des publications programmées.
- Les pastilles de réseau gardent les 32 px du design system au lieu des 40, 36 et 44 px des maquettes Accounts et ConnectAccount.
- « Reconnecter » de la maquette attend le T17c ; « Paramètres » mène pour l'instant à la page provisoire de `/comptes/<id>`.
- Le bouton « Connecter un compte » et la tuile « Ajouter un compte » ne s'affichent qu'aux admins, seuls à pouvoir connecter un compte.
- Le pied du dialogue aligne ses boutons à droite, comme les autres dialogues de l'app, au lieu de les écarter.
- Avec les mocks, la connexion revient aussitôt sur `/comptes?connecte=<id>` sans quitter la page, pour garder la session des mocks.

Textes absents des maquettes, tranchés le 6 décembre :
- « Connexion expirée », sur la carte d'un compte expiré.
- Les décomptes « 1 compte, à jour », « 1 compte, 1 à reconnecter » et « Aucun compte ».
- Les toasts d'échec : « Connexion annulée : le réseau n’a pas autorisé Fanal. », « La connexion a pris trop de temps. Recommencez depuis « Connecter un compte ». » et « Le compte n’a pas pu être connecté. Réessayez. ».
- « Compte ajouté », quand la liste ne connaît pas encore le compte ; le texte final au singulier : « Il apparaît maintenant dans la liste des comptes et dans le choix des comptes lors d’une nouvelle publication. ».
- « Choisissez le réseau du compte à ajouter à l’espace de travail. », quand la session ne donne pas le nom de l'espace.

#### T17c Expiration et reconnexion d'un compte
Statut : fait
Maquettes : Accounts (compte à reconnecter), Reconnect.
- [x] Statut expiré d'après la date d'expiration du jeton, donnée par `GET /accounts` ; une publication sur un compte expiré échoue comme un refus du réseau. (`expires_at` dans `GET /accounts` ; un compte est `expired` dès la fin de son jeton, fin comprise ; une cible due sur un compte expiré échoue sans appeler le réseau et repart comme un refus. Voir `docs/accounts.md`, « Expiry of an account ».)
- [x] Carte d'un compte qui expire bientôt ou a expiré, avec « Reconnecter » ; écran Reconnect : publications concernées, départ vers le fournisseur, retour et confirmation. (État compté en jours du calendrier de l'utilisateur ; dialogue Reconnect avec « Publications concernées » lues dans `GET /posts`, départ par `POST /accounts/{id}/reconnect`, retour sur `/comptes?reconnecte=<id>` et « Compte reconnecté ». Voir `docs/accounts.md`, « Web app ».)

À valider par Adam :
- Une carte annonce l'expiration à partir de 7 jours avant la fin du jeton ; avant, elle reste « Connecté ».
- Une publication due sur un compte expiré échoue avec la réponse « La connexion à TikTok a expiré : reconnectez le compte dans Fanal pour publier. » et repart comme un refus du réseau (après 1, 5 et 15 minutes) : un compte reconnecté entre-temps la laisse partir.
- `/comptes?reconnecte=<id>` n'est donné que lorsque le compte choisi est bien celui que le réseau a renouvelé ; sinon, le retour reste `?connecte=<id>`.
- « Publications concernées » compte les brouillons, les publications en validation, à modifier et programmées sur le compte, prévues à partir de la fin du jeton, ou à partir de maintenant une fois le compte expiré ; sans aucune, l'encadré disparaît.
- Avec les mocks, le compte TikTok expire le 8 décembre 2026 à 8 h, 5 jours après l'heure des maquettes, pour montrer la carte de la maquette.
- Les pastilles de réseau du dialogue gardent les 32 px du design system, comme au T17b.
- Sur téléphone, l'état du compte passe sous son nom dans le dialogue, pour que le nom ne soit pas coupé.

Textes absents des maquettes, tranchés le 6 décembre :
- « Connexion expire demain », « Connexion expire aujourd’hui », « Expire demain » et « Expire aujourd’hui » ; « Connexion expirée » dans le dialogue.
- « Reconnecter le compte » et « le réseau », quand le réseau est inconnu.
- « La connexion s’est arrêtée : Fanal ne publie plus sur ce compte. », pour un compte déjà expiré.
- Les variantes de « Publications concernées » : « 1 brouillon prévu … ne pourra pas être publié », « publications prévues » quand elles ne sont pas toutes des brouillons, « tant que le compte n’est pas reconnecté » pour un compte expiré, « du 3 au 31 décembre » au-delà de trois jours, et « le 1er ».
- « Le compte n’a pas pu être reconnecté. Réessayez. », quand l'API refuse la reconnexion.
- La réponse de l'API pour une publication sur un compte expiré : « La connexion à TikTok a expiré : reconnectez le compte dans Fanal pour publier. ».

#### T17e API des paramètres d'un compte
Statut : fait
Maquette : AccountSettings.
- [x] Paramètres d'un compte, donnés par `GET /accounts` et changés par `PATCH /accounts/{id}` pour les admins : nom affiché, créneaux habituels, signature, validation des publications des rédacteurs sur ce compte. (Réglages dans la colonne `settings` de `social_accounts`, déjà prévue ; la page Facebook de la démo reçoit ceux de la maquette. Voir `docs/accounts.md`, « Settings of an account ».)
- [x] Déconnexion d'un compte (`DELETE /accounts/{id}`, pour les admins) : ses publications programmées repassent en brouillon, ses statistiques passées sont conservées. (Nouveau statut `disconnected`, migration comprise : le compte quitte la liste mais reste pour ses publications parties. Voir `docs/accounts.md`, « Disconnecting an account ».)

À valider par Adam :
- Limites des réglages : 12 créneaux au plus, au format `HH:MM` à la minute, dans le fuseau de la personne qui programme ; signature de 200 caractères au plus, pour laisser de la place à un post X (280).
- Un compte déconnecté n'est pas supprimé : il garde ses publications parties et leurs statistiques, quitte la liste des comptes et ne peut plus être choisi pour une publication. Le connecter de nouveau (même réseau, même identifiant) le fait revenir avec son nom dans Fanal et ses réglages.
- À la déconnexion, le compte quitte toutes les publications pas encore publiées sur lui. Les publications programmées et celles en échec repassent en brouillon (la maquette ne parle que des programmées) ; les brouillons et les publications en validation ou à modifier gardent leur statut, sans ce compte. Une publication qui n'avait que ce compte reste sans compte.
- Une nouvelle connexion d'un compte déjà connu (même réseau, même identifiant) garde désormais son nom dans Fanal, au lieu de reprendre le nom donné par le réseau (changement du T17a).

#### T17f Écran des paramètres d'un compte
Statut : fait
Maquette : AccountSettings.
- [x] Dialogue « Paramètres du compte » de `/comptes/<id>`, ouvert par « Paramètres » : nom affiché, créneaux, signature, validation et enregistrement. (La déconnexion avec confirmation passe au T17h. Voir `docs/accounts.md`, « Web app ».)

À valider par Adam :
- « Paramètres » ne s'affiche plus que pour un admin, seul à pouvoir changer un compte ; un autre membre qui tape `/comptes/<id>` revient sur `/comptes`. Une adresse d'un compte inconnu montre la page introuvable.
- La maquette ajoute des heures toutes faites ; ici, on choisit l'heure dans un champ « Heure du nouveau créneau » (texte absent de la maquette), placé sous les créneaux avec « Ajouter un créneau », et Entrée dans ce champ ajoute aussi. Au-delà de 12 créneaux, le champ et le bouton disparaissent. Une heure déjà présente ne change rien.
- Le badge du réseau garde les 32 px du design system (44 px dans la maquette) et la croix d'un créneau 32 px au lieu de 28, avec une cible de 44 px. La ligne sous l'en-tête du dialogue n'est pas reprise, comme dans les autres dialogues de l'app.
- Le rappel sous le nom suit le réseau : « de la page » sur Facebook (maquette), « de la chaîne » sur YouTube, « du compte » sur LinkedIn, TikTok et X (textes absents de la maquette).
- Textes d'erreur absents de la maquette : « Renseignez le nom affiché du compte. », « Raccourcissez le nom : 120 caractères au plus. », « Raccourcissez la signature : 200 caractères au plus. », « Seuls les administrateurs peuvent changer les paramètres d’un compte. », « Ce compte n’est plus connecté à l’espace de travail. ».
- Fermer le dialogue sans enregistrer perd les changements, sans confirmation, comme le lien « Fermer » de la maquette.

#### T17h Déconnexion d'un compte depuis ses paramètres
Statut : fait
Maquette : AccountSettings.
- [x] Encadré « Déconnecter ce compte » du dialogue des paramètres : « Déconnecter », puis la confirmation avec le nombre de publications programmées qui repasseront en brouillon, « Oui, déconnecter » (`DELETE /accounts/{id}`) et « Garder le compte » ; retour à la liste des comptes, mocks compris. (Voir `docs/accounts.md`, « Web app ».)

À valider par Adam :
- Textes absents de la maquette, tranchés le 6 décembre : « Fanal ne pourra plus publier sur cette chaîne. » (YouTube) et « … sur ce compte. » (LinkedIn, TikTok, X) ; « La publication programmée sur ce compte repassera en brouillon. » pour une seule, « Aucune publication n’est programmée sur ce compte. » pour aucune, « Les publications programmées sur ce compte repasseront en brouillon. » quand la liste ne donne pas de nombre ; le toast « Compte déconnecté. » ; l'échec « Le compte n’a pas pu être déconnecté. Réessayez. », sous les boutons, sur le modèle de celui de la reconnexion.
- La maquette renvoie à la liste des comptes sans rien dire ; ici, le dialogue se ferme sur `/comptes`, la carte disparaît, le focus va au titre « Comptes et équipe » (la carte qui avait ouvert les paramètres n'existe plus) et le toast confirme la déconnexion.
- Le contour de l'encadré et celui de « Déconnecter » prennent la couleur danger forte : la maquette les dessine dans deux teintes chaudes sans jeton, comme le contour d'une carte à reconnecter. Le titre de l'encadré n'est pas un titre de section, comme dans la maquette, mais nomme le groupe.
- La confirmation donne le focus à « Garder le compte », le choix sans risque, que la phrase des publications décrit.
- Rien ne s'enregistre pendant la déconnexion, et rien ne se déconnecte pendant l'enregistrement.

#### T17g Validation demandée par un compte
Statut : fait
Maquettes : AccountSettings, Review.
- [x] Les publications d'un rédacteur sur un compte qui le demande passent par la validation : l'API refuse de les programmer ou de les publier tout de suite (403 `review-required`) et accepte leur soumission ; l'écran de publication propose « Soumettre pour validation » dès qu'un tel compte est choisi, mocks compris. (Voir `docs/posts.md`, « Reviews ».)

À valider par Adam :
- Le bouton principal passe à « Soumettre pour validation » dès que le rédacteur choisit un tel compte, sans phrase qui dise pourquoi : aucune maquette n'en montre.
- Un administrateur publie sans validation sur un tel compte, comme pour la validation demandée à un membre.
- Une publication renvoyée par une validation y repasse toujours, même si ses comptes n'en demandent plus : sans cela, le rédacteur ne pourrait ni la programmer (l'API ne programme qu'un brouillon) ni la soumettre.

#### T17i Signature d'un compte
Statut : fait
Maquette : AccountSettings.
- [x] La signature d'un compte s'ajoute à la fin des publications qui partent sur ce compte, aperçu et limite de caractères compris : l'API la compte dans la limite de chaque réseau et l'envoie au réseau ; l'éditeur la compte dans ses compteurs, ses contrôles et le premier message du fil sur X, et l'aperçu la montre, mocks compris. (Voir `docs/posts.md`, « Rules » et « Editor ».)

À valider par Adam :
- La maquette dit seulement « Signature ajoutée à la fin des publications ». Ici, une ligne vide la sépare du texte, dont les espaces et retours à la ligne de fin tombent.
- Dans un fil, seule la publication elle-même (le premier message) est signée ; les réponses partent sans signature.
- Sur un réseau où plusieurs comptes sont choisis, le compteur et le contrôle retiennent la signature la plus longue.
- La zone de texte garde le texte sans signature ; seuls l'aperçu et les compteurs la montrent. La carte du fil compte la signature dans le premier message sans l'afficher.
- La signature est lue au moment de l'envoi au réseau : une signature changée entre la programmation et l'envoi part telle quelle, sans nouveau contrôle de longueur.

#### T17j Créneaux habituels à la programmation
Statut : fait
Maquettes : AccountSettings, MobileCompose (« Créneaux habituels : 09 h 30, 12 h 00, 18 h 00 » sous la date et l'heure).
- [x] Les créneaux habituels d'un compte sont proposés en premier quand on programme sur ce compte : la phrase de la maquette MobileCompose sous la date et l'heure, et la liste de suggestions du champ « Heure ». (Voir `docs/posts.md`, « Editor ».)

À valider par Adam :
- La maquette ne montre les créneaux que sur mobile, en simple phrase ; ici, la carte « Programmation » de l'ordinateur les montre aussi, et le champ « Heure » les propose comme suggestions (`datalist`), que Chrome et Edge affichent et que Safari ignore. Aucun bouton ne les choisit d'un clic.
- Avec plusieurs comptes choisis, leurs créneaux sont réunis, triés, chacun une fois.

#### T17d Comptes à mentionner
Statut : fait
Maquette : Main (panneau « Mentionner un compte »).
- [x] « Rechercher un compte à mentionner » dans la barre d'outils du texte : annuaire fictif du Simulateur, recherche par nom ou identifiant, mention insérée au curseur. (`GET /mentions` ; voir `docs/posts.md`, « Rules » et « Editor ».)

À valider par Adam :
- L'annuaire du Simulateur reprend les quatre comptes de la maquette Main (deux sur X, deux sur LinkedIn), quels que soient l'espace et les réseaux choisis pour la publication : rien n'empêche de mentionner un compte X dans une publication LinkedIn.
- La maquette ajoute la mention à la fin du texte ; ici elle est insérée au curseur, comme le demande le ticket, séparée par une espace des mots qui la touchent.
- La recherche ignore la casse et les accents, et le panneau montre six comptes au plus (comme les hashtags).
- Texte absent des maquettes, tranché le 6 décembre : « Impossible de charger les comptes à mentionner. », avec « Réessayer », quand la lecture échoue.
- Le bouton « Mentionner un compte » n'est plus désactivé, et le texte « La recherche de comptes à mentionner arrive bientôt. » (T10f) disparaît.
- La ligne d'un compte fait 44 px de haut au lieu des 48 px de la maquette (jeton `control-lg`).

### T18 LinkedIn réel (optionnel)
Statut : à faire
- [ ] Connecteur LinkedIn (Share on LinkedIn, `w_member_social`) derrière la même interface.
- [ ] Activé uniquement si les variables d'environnement sont présentes ; sinon le Simulateur reste utilisé.
- [ ] Testé avec un compte personnel d'Adam, jamais sur le compte de démo ; les comptes de l'espace de démo restent sur le Simulateur (`docs/demo.md`, T21a).

## Phase 4 : chiffres et finitions

### T19 Statistiques
Statut : fait, en quatre sous-étapes
Maquettes : Stats, MobileStats.
- [x] Tâche quotidienne qui remplit `stats_daily` (Simulateur : chiffres crédibles et stables pour une même publication). (T19a.)
- [x] `GET /stats` sur 7, 30 et 90 jours ; graphiques et tableaux de l'écran. (API au T19b, écran au T19c, mobile au T19d.)

#### T19a Collecte quotidienne des chiffres
Statut : fait
- [x] `POST /internal/collect-stats` et `uv run fanal collect-stats` remplissent `stats_daily` avec les chiffres de la veille de chaque publication des 90 derniers jours, donnés par le Simulateur : crédibles, et toujours les mêmes pour une publication un jour donné. Le seed de démo remplit les jours passés. (Voir `docs/stats.md`.)

À valider par Adam :
- Les jours des chiffres sont comptés en UTC, et la tâche collecte la veille, dernier jour complet : une publication du jour n'a ses premiers chiffres que le lendemain.
- La tâche suit les publications des 90 derniers jours seulement, la plus longue période de l'écran.
- Formule du Simulateur : audience du premier jour et taux d'interaction propres à chaque réseau, calés sur les parts de la maquette Stats, audience divisée par deux tous les deux jours. La démo donne environ 48 500 impressions et 2 100 interactions sur 30 jours, contre 52 400 et 2 310 dans la maquette ; le classement des publications les plus engageantes ne reprend pas celui de la maquette.
- La planification Cloud Scheduler (chaque matin) sera créée au déploiement : aucun script `gcloud` n'est lancé ici.

#### T19b API des statistiques
Statut : fait
- [x] `GET /stats?period=7d|30d|90d` : publications, impressions, interactions et taux ; interactions par jour (7 jours) ou par semaine (30 et 90 jours) ; publications les plus engageantes ; tableau par réseau. (Voir `docs/stats.md`, « Reading ».)

À valider par Adam :
- La période finit sur le dernier jour collecté, la veille : sur 7 jours, le graphique va du jeudi au mercredi, alors que la maquette finit sur « jeu. », le jour même, dont les chiffres n'existent pas encore.
- Les semaines vont du lundi au dimanche, la première et la dernière coupées à la période : 5 barres sur 30 jours comme la maquette (Sem. 45 à 49), mais 14 sur 90 jours (S36 à S49), contre 12 dans la maquette (S38 à S49) ; une semaine coupée paraît plus basse.
- « Publications » compte une publication par compte : une publication envoyée sur trois comptes compte trois fois, comme les lignes du tableau par réseau.
- Les impressions et interactions de la période comptent les chiffres de ses jours, même pour une publication plus ancienne.
- L'API ne renvoie pas le taux : l'écran le calcule, interactions ÷ impressions, comme l'indique la maquette.
- Les publications les plus engageantes sont classées par cible (une publication sur deux comptes peut y figurer deux fois), par interactions, puis impressions à égalité.

#### T19c Écran Statistiques
Statut : fait
Maquette : Stats.
- [x] Écran de la maquette Stats : périodes, chiffres clés, graphique des interactions, publications les plus engageantes, tableau par réseau, avec les mocks. (Voir `docs/stats.md`, « Screen ».)

À valider par Adam :
- Textes absents de la maquette, tranchés le 6 décembre : « Période » (nom du groupe des périodes, lu par les lecteurs d'écran), « Aucune publication sur la période. » et « Aucun réseau sur la période. » (cartes vides) ; « Sans titre » vient de la maquette Drafts, pour une publication sans titre ni texte.
- Une publication sans titre prend son texte, coupé sur une ligne, à la place du titre.
- Sur 3 mois, les mocks gardent les 12 semaines de la maquette (S38 à S49) et mettent 0 aux semaines S36 et S37 que la période de 90 jours ajoute, pour garder son total de 6 120 interactions.
- Sur 7 jours, le graphique va de « jeu. » à « mer. » (la veille), au lieu de « ven. » à « jeu. » dans la maquette (voir T19b).
- La période choisie reste dans la page, pas dans l'adresse : l'écran revient à 30 jours à la visite suivante.
- Les barres avant la dernière prennent l'accent à 30 % d'opacité, sans jeton pour le vert clair de la maquette (#B9D9D2) ; la pastille du rang fait 32 px (jeton `badge-md`) au lieu de 28 px.

#### T19d Statistiques sur mobile
Statut : fait
Maquette : MobileStats.
- [x] Mise en page de la maquette MobileStats. (Voir `docs/stats.md`, « Screen ».)

À valider par Adam :
- Les publications les plus engageantes ne s'affichent pas sur téléphone, comme dans la maquette.
- Sur téléphone, le graphique garde la description de l'ordinateur pour les lecteurs d'écran (« Interactions par semaine sur les 30 derniers jours, de 380 à 510. ») au lieu de « Interactions par semaine, de 380 à 510 ».
- « 1 interaction » s'écrit au singulier sous un réseau ; la maquette n'a que le pluriel.
- La liste des réseaux s'appelle « Par réseau » pour les lecteurs d'écran, titre de la maquette Stats absent de MobileStats.
- Valeurs sans jeton, prises au plus proche : marges des chiffres clés de 14 px → 16 px, écart de 2 px → 4 px, chiffres de 22 px → `display-md` (24 px), pastilles des réseaux de 28 px → 32 px.

### T20 Tableau de bord
Statut : fait, découpé en quatre sous-étapes
Maquettes : Dashboard, DashboardLoading (TabletHome et MobileHome au T22).
- [x] Prochaines publications, brouillons récents, chiffres de la semaine, encart Conseil. (En-tête et chiffres au T20a, publications du jour et de la semaine au T20b, colonne « À valider », « Comptes » et « Conseil » au T20c.)
- [x] État de chargement en squelettes conforme à la maquette. (T20d.)

L'écran se compose des routes existantes, comme le prévoit `docs/architecture.md` : `/calendar`, `/posts`, `/accounts` et `/stats`.

#### T20a En-tête et chiffres clés
Statut : fait
Maquette : Dashboard.
- [x] Date du jour, « Bonjour Camille », liens « Voir le calendrier » et « Nouvelle publication » ; quatre chiffres : programmées ce mois-ci (dont aujourd'hui), brouillons (dont avec une date), publiées le mois dernier (sur combien de comptes), comptes connectés (dont à reconnecter bientôt). (Voir `docs/dashboard.md`.)

À valider par Adam :
- Le titre de la page est « Bonjour Camille », comme dans la maquette, et non « Tableau de bord », qui reste le nom du lien et de l'onglet (« Fanal, tableau de bord ») ; sans nom, « Bonjour » seul.
- Une ligne sous un chiffre disparaît quand son compte vaut zéro (pas de « dont 0 aujourd'hui » ni de « 0 à reconnecter bientôt ») : la maquette ne montre pas ce cas.
- « Programmées » ne compte que les publications encore à partir ce mois-ci ; celles déjà publiées, en attente de validation ou en échec n'y sont pas.
- « Publiées en novembre » compte une publication par compte, comme l'écran Statistiques, et « sur 5 comptes » les comptes qui ont publié (sur l'écran Statistiques, ce sont les comptes de l'espace).
- « Comptes connectés » laisse de côté un compte expiré, que la colonne « Comptes » du T20c signalera ; « à reconnecter bientôt » compte ceux qui expirent dans les 7 jours, comme l'écran Comptes.
- Un lecteur ne voit pas « Nouvelle publication », comme sur l'écran Brouillons.
- Avec les mocks, novembre 2026 n'a aucune publication : « Publiées en novembre » vaut 0, sans ligne dessous.

#### T20b Publications du jour et de la semaine
Statut : fait
Maquette : Dashboard.
- [x] « Aujourd'hui » avec l'heure, les réseaux et « Modifier » ; « Cette semaine » avec le jour, l'heure, les réseaux, l'état et « Tout le calendrier ». (Voir `docs/dashboard.md`, « Today and this week ».)

À valider par Adam :
- « Aujourd'hui » ne liste que les publications programmées encore à partir, comme le chiffre « dont 2 aujourd'hui » ; une publication déjà partie ou en attente de validation n'y figure pas.
- « Cette semaine » couvre les sept jours à partir d'aujourd'hui (du jeudi au mercredi suivant), comme la maquette qui va du jeudi 3 au mardi 8, et liste toutes les publications de la période, sans limite de nombre.
- Textes absents de la maquette, tranchés le 6 décembre : « Aucune publication programmée » quand rien ne part aujourd'hui ; « Aucune publication cette semaine. », repris de la semaine du calendrier.
- « Modifier » n'apparaît pas pour un lecteur, comme dans le calendrier.
- Valeurs sans jeton, prises au plus proche : heure de 18 px → style `title` (16 px) dans la police des titres ; écarts de 14 px → 16 px ; 2 px → 4 px ; « Modifier » garde le bouton secondaire (bordure `border-strong`, 14 px) au lieu de la bordure vert pâle et du texte de 13 px de la maquette.
- La colonne de droite (« À valider », « Comptes », « Conseil ») arrive au T20c : d'ici là, les deux cartes prennent toute la largeur.

#### T20c À valider, Comptes et Conseil
Statut : fait
Maquette : Dashboard.
- [x] « À valider » avec « Valider » et « Relire », pour qui relit ; « Comptes » avec le compte à reconnecter ; encart « Conseil ». (Voir `docs/dashboard.md`, « Posts to review, accounts and tip ».)

À valider par Adam :
- « Reconnecter » mène à l'écran Comptes, où l'admin relance la connexion, et non directement au dialogue Reconnect de la maquette ; il n'apparaît qu'à un admin, comme sur l'écran Comptes.
- « À valider » n'apparaît qu'aux admins, qui seuls peuvent valider ; il liste toutes les publications en attente, sans limite de nombre. Après « Valider », le toast « Publication validée » et le focus rendu au titre « Bonjour Camille », comme sur `/validation`.
- Règle du conseil : le premier week-end des deux semaines à venir (samedi après aujourd'hui) sans publication programmée ; une publication à valider ou un brouillon ne compte pas. Sans week-end libre, la carte disparaît.
- Textes absents de la maquette, tranchés le 6 décembre : « … a expiré. » pour un compte expiré ; « 1 autre compte connecté et à jour. », « 5 comptes connectés et à jour. », « 1 compte connecté et à jour. » et « Aucun compte connecté. » ; « Une publication le samedi garderait le fil actif. » sans compte TikTok connecté.
- Le titre « CONSEIL » est un titre de niveau 2, comme ceux des autres cartes, écrit en capitales par le style.
- L'icône d'alerte de la maquette rejoint `@fanal/ui` (`alert`), comme les autres icônes reprises des maquettes.
- Valeurs sans jeton, prises au plus proche : marges de l'alerte de 12 × 14 px → 12 × 16 px, écart de 10 px → 12 px, icône de 18 px → 16 px sans son décalage de 1 px ; texte du conseil `#E4E6E2` → `on-nav` (blanc) ; colonne de droite d'au moins 340 px.

#### T20d Chargement en squelettes
Statut : fait
Maquette : DashboardLoading.
- [x] Squelettes et « Chargement des données… » tant que les données manquent ; au-delà de 10 secondes, un message propose de réessayer. (Voir `docs/dashboard.md`, « Loading ».)

À valider par Adam :
- Texte absent de la maquette, qui dit seulement qu'un message propose de réessayer, tranché le 6 décembre : « Le chargement prend plus de temps que prévu. », suivi du bouton « Réessayer » de la maquette ServerError.
- « Réessayer » relance toutes les lectures de la page (compteurs de la barre latérale compris), rend le focus au titre « Bonjour Camille », puisque le bouton disparaît, et attend de nouveau 10 secondes.
- Le chargement couvre les chiffres clés et les publications de la semaine ; une fois la page chargée, les cartes de la colonne de droite apparaissent à mesure que leurs lectures répondent.
- Pendant le chargement, « Voir le calendrier » et « Nouvelle publication » laissent la place au statut, comme dans la maquette ; « Nouvelle publication » reste dans la barre latérale.
- La marque de chargement tourne, alors que la maquette la montre fixe ; elle s'arrête, comme les pulsations des squelettes, quand l'utilisateur demande moins d'animations.
- Valeurs sans jeton, prises au plus proche : gris des squelettes `#E6E8E4` → `border` (`#E3E5E1`) ; rayon de 6 px → `radius.xs` (5 px) ; barres de 10 px → 12 px ; chiffre de 28 px → taille de `display-lg` ; marges de la carte des publications de 22 px → 24 px, de la colonne de droite de 20 px → 24 px, écarts de 14 px → 16 px. La pulsation (1,6 s, opacité 0,55) et le tour de la marque (1 s) sont des constantes nommées, faute de jetons d'animation.

### T21 Compte de démonstration
Statut : fait, découpé en quatre sous-étapes
- [x] Bouton « Essayer la démo » sur la connexion ; session sur l'espace Maison Lumen avec rôle editor. (Session côté API au T21b, bouton au T21c.)
- [x] `POST /internal/demo-reset` relance le seed chaque nuit ; aucun envoi réel depuis cet espace. (T21a.)

#### T21a Remise à zéro de la démo
Statut : fait
- [x] `POST /internal/demo-reset` relance le seed chaque nuit ; aucun envoi réel depuis cet espace. (Voir `docs/demo.md`.)

À valider par Adam :
- La route relance le seed de `pnpm api:seed` à l'heure de l'appel, dans la transaction de la requête : les publications reviennent autour du jour courant, et un visiteur connecté à la démo est déconnecté, puisque ses sessions partent avec les membres de la démo. Elle répond le nombre de membres, de comptes et de publications.
- La tâche Cloud Scheduler de chaque nuit (heure proposée : 3 h, heure de Paris) est ajoutée au T05c, avec celle des statistiques : trois tâches en tout, la limite de l'offre gratuite.
- « Aucun envoi réel » tient sans code nouveau : aucun e-mail ne part avant Resend (T05c) et le Simulateur publie pour tous les réseaux. La règle est inscrite dans `docs/demo.md` et dans les tickets qui brancheront des envois réels : T05c (aucun e-mail aux adresses `@maisonlumen.fr`), T18 et T24 (comptes de la démo sur le Simulateur).

#### T21b Session de démonstration
Statut : fait
- [x] Route de l'API qui ouvre une session sur l'espace Maison Lumen avec le rôle editor, sans mot de passe ; le compte partagé ne peut ni changer de mot de passe ni d'adresse. (Voir `docs/demo.md`, « Demo session ». `POST /auth/demo` ouvre une session de « Visiteur Démo » (`demo@maisonlumen.fr`), nouveau membre de la démo, rédacteur sans validation (décisions d'Adam du 5 décembre 2026). Un changement d'adresse ou de mot de passe répond 403 `demo-account-locked`. Migration : le type `demo_session_by_ip` rejoint la contrainte de `auth_attempts`.)

À valider par Adam :
- Un jeton de renouvellement déjà remplacé qui revient ferme toutes les sessions d'un compte ; pour le compte partagé, il ne ferme que la sienne, sinon un seul visiteur déconnecterait tous les autres.
- Une adresse IP ouvre au plus 10 sessions de démo par heure (429 ensuite), pour que la table des sessions ne grossisse pas sans fin avant la remise à zéro de la nuit.
- La session de démo dure comme une connexion sans « Rester connecté » : jusqu'à la fermeture du navigateur, 12 h sans activité au plus.
- Une demande de mot de passe oublié pour `demo@maisonlumen.fr` n'envoie rien, comme pour une adresse inconnue.
- Le visiteur peut changer son nom et son fuseau horaire, que tous les visiteurs partagent jusqu'à la remise à zéro.
- Sans les données de la démo (avant le premier seed), la route répond 503 `demo-unavailable`.
- Correction de ma question du 5 décembre : un rédacteur ne voit ni la carte « À valider » ni `/validation` ; tu as gardé le rôle rédacteur en le sachant.

#### T21c Bouton « Essayer la démo »
Statut : fait ; maquettes livrées le 5 décembre 2026, critères dans `docs/maquettes/complements-5-decembre.md`
Maquettes : Login, MobileLogin, DemoAccess (connexion), MobileDemo.
- [x] Bouton « Essayer la démo » sur la connexion, qui ouvre la session du T21b et mène au tableau de bord. (Voir `docs/demo.md`, « Web app ».)
- [x] Encadré « Découvrir sans compte » entre « Se connecter » et « Pas encore de compte ? », hors du formulaire : titre, phrase, bouton secondaire pleine largeur, textes de la maquette (`features/auth/LoginPage/DemoBox/`).
- [x] `POST /auth/demo`, session sans « Rester connecté », cache des lectures et brouillon d'un autre compte oubliés, puis tableau de bord, quel que soit `retour` (`useDemoSession`).
- [x] Pendant l'appel : bouton gris, marque qui tourne, « Ouverture de la démo… », `aria-busy` et `aria-disabled` comme la maquette, clics ignorés ; le bouton garde le focus et le formulaire de connexion reste utilisable.
- [x] Erreurs dans l'encadré, sous le bouton, qui redevient actif : 503 `demo-unavailable` en statut gris, 429 et toute autre panne en alerte rouge, textes de la maquette (`getDemoError`).
- [x] Mocks : `POST /auth/demo` ouvre Visiteur Démo (`DEMO_VISITOR`), rédacteur de Maison Lumen sans mot de passe.
- [x] Tests : utilitaire, hook, composant (repos, chargement, trois erreurs, axe), page, mocks ; parcours `e2e/demo.spec.ts` sur la vraie API, avec axe.

À valider par Adam :
- Ajouts au kit `@fanal/ui`, avec leurs stories : `Spinner` (marque de chargement de la maquette, 16 px au lieu de 18, qui s'arrête quand l'utilisateur demande moins d'animations), `isLoading` sur `Button` (gris `surface-sunken` et `ink-muted`, sans bordure, `aria-busy` et `aria-disabled` plutôt que `disabled`, comme la maquette, pour garder le focus), `Callout` (encadré `danger` en alerte ou `neutral` en statut) et l'icône `info`. Ils resserviront au T16e (« Annulation… ») et aux erreurs du T15e et du T15g.
- Tailles du kit : le bouton garde 44 px (`control-lg`) et 14 px, comme « Se connecter » ; la maquette dessine 48 px et 15 px sur ordinateur, 52 px et 16 px sur téléphone.
- Valeurs sans jeton, prises au plus proche : marges de l'encadré d'erreur de 14 px → 16 px ; décalage de 1 px de son icône omis ; trait des icônes de 1,8 (kit) au lieu de 2 ; haut de l'écran du téléphone de 48 px → 40 px (`space[10]`, le plus grand jeton) ; phrase de l'encadré en 13 px sur une ligne de 18 px (`label`) au lieu de 19,5.
- Téléphone : marges et écarts de la MobileLogin modifiée (bas de 32 → 24 px, écarts de 24 → 20 px), pour que l'encadré tienne dans l'écran ; les tablettes et ordinateurs gardent 24 px.
- Un 503 sans le code `demo-unavailable` (Cloud Run qui démarre, par exemple) affiche « La démo ne répond pas… », comme les autres pannes.
- Visiteur Démo n'est pas dans l'équipe des mocks (`/team/members`), pour ne pas changer les tests de l'équipe.
- Parcours : la base des parcours contient la démo (`uv run fanal seed` avant l'API), et le compte de navigation prend l'adresse `camille@atelier-roux.fr`, hors du domaine de la démo, que le seed possède ; il garde le nom Camille Roux et l'espace Maison Lumen.

#### T21d Signalement de la démo
Statut : fait ; critères dans `docs/maquettes/complements-5-decembre.md`
Maquettes : DemoAccess (bandeau, fin de session), DemoProfile, MobileDemo.
- [x] Bandeau permanent de la démo, profil verrouillé, menu mobile de la démo, fenêtre « La démo a été remise à zéro » ; la session dit qu'elle est de démo (`is_demo`). (Voir `docs/demo.md`, « During the demo ».)
- [x] API : `user.is_demo` dans la réponse des routes qui ouvrent ou renouvellent une session, `is_demo` dans `GET /me` (`is_demo_visitor` du domaine) ; le front lit la session (`isDemoSession`, `useIsDemoSession`) et ne compare jamais l'adresse.
- [x] Bandeau en haut du contenu de chaque page connectée, `role="note"` nommé « Démo », sans fermeture, avec « Créer mon compte » (déconnexion puis `/inscription`) ; une ligne courte sans lien sur téléphone (`AppLayout/DemoBanner/`).
- [x] Menu du téléphone : encadré « Démo partagée », « Créer mon compte », « Quitter la démo ».
- [x] Profil : pas de photo, nom et fuseau modifiables, adresse en lecture seule avec son aide, « Notifications par e-mail », « Votre accès à la démo », « Mot de passe » sans formulaire, « Session » avec l'heure d'entrée (`session_started_at`) et « Quitter la démo ».
- [x] Fin de session : « La démo a été remise à zéro » à la place de « Session expirée », titre focalisé, « Rouvrir la démo » (`POST /auth/demo`, puis tableau de bord) et « Aller à la connexion » ; panneau depuis le bas sur téléphone (`features/auth/DemoResetDialog/`).
- [x] Tests : bandeau présent en démo et absent sinon, profil verrouillé, menu, fenêtre de fin de session, axe ; parcours `e2e/demo.spec.ts` (bandeau, profil, « Créer mon compte », fin de session, téléphone).

À valider par Adam :
- Ajouts au kit `@fanal/ui`, avec leurs stories : ton `info` de `Callout` (teinte d'accent, texte `accent-strong`) et son `title` facultatif, pour « Démo partagée » ; `focusTitle` de `Dialog`, qui met le focus sur le titre à l'ouverture ; l'icône `refresh` de la fenêtre de remise à zéro. La pastille de rôle de l'équipe devient le composant `RolePill`, partagé avec « Votre accès à la démo ».
- Texte absent des maquettes, tranché le 6 décembre : « Dans la démo depuis le 4 décembre à 22 h 10. », quand la session s'est ouverte un autre jour (la remise à zéro de la nuit n'est pas encore planifiée, T05c) ; le même jour, l'heure seule, comme la maquette.
- Menu du téléphone en démo : il garde les sections (Brouillons, Comptes et équipe, Réglages) entre l'encadré et « Créer mon compte », et la ligne de version ; la maquette n'en montre pas, mais le visiteur n'aurait plus accès aux brouillons sur téléphone.
- Liens légaux du profil et du menu : ils viennent au T23d, avec leurs pages.
- Fenêtre de remise à zéro : « Aller à la connexion » à gauche et « Rouvrir la démo » à droite, comme les actions de « Session expirée » (la maquette met « Rouvrir la démo » en premier) ; pendant l'appel, « Ouverture de la démo… » ; un échec affiche dans la fenêtre les messages de la page de connexion (absent de la maquette). Sa marque fait 44 px (48 px sur la maquette).
- Profil sur téléphone : il garde les cartes du bureau en une colonne (photo, fuseau, accès, session) et le bouton « Enregistrer » de l'en-tête ; la maquette MobileDemo montre un profil plus court avec un lien « ‹ Menu », absent du profil des autres comptes. Seule la phrase de « Mot de passe » prend la version courte de la maquette.
- Bandeau : il défile avec la page (la maquette ne dit pas s'il reste collé) ; sur téléphone, son icône fait 16 px (14 px) et sa marge haute de 38 px, place de la barre d'état, est laissée au navigateur.
- Parcours : la fin de session est simulée en refusant les requêtes de l'API (`page.route`) ; une vraie remise à zéro remplacerait l'espace Maison Lumen pendant les autres parcours.

### T22 Tablette et mobile
Statut : fait, découpé en huit sous-étapes
Maquettes : toutes les Tablet* et Mobile*, MobileMenu.
- [x] Mises en page tablette (768 à 1199 px) et mobile (moins de 768 px) pour les écrans maquettés. (Tableau de bord au T22a, calendrier au T22b et au T22c, rédaction au T22d, au T22e et au T22f, menu du téléphone au T22g.)
- [x] Écrans sans maquette mobile : adaptation simple en une colonne, signalée dans la PR. (T22h.)
- [x] Tests Playwright sur les tailles 390×844 et 834×1194. (T22h.)

#### T22a Tableau de bord sur tablette et téléphone
Statut : fait
Maquettes : TabletHome, MobileHome.
- [x] Tableau de bord sur tablette et téléphone, comme les maquettes TabletHome et MobileHome. (Voir `docs/dashboard.md`, « Tablet and phone ».)

À valider par Adam :
- Textes absents des maquettes, tranchés le 6 décembre : « 1 daté », singulier de « 3 datés » sous « Brouillons » ; « TikTok : la connexion a expiré. », version courte d'un compte expiré sur téléphone ; « · 0 » après « À valider » quand rien n'attend, au-dessus de « Tout est validé. ».
- Lecteurs d'écran : sur tablette et téléphone, ils lisent toujours le texte long (« Programmées en décembre », « Voir le calendrier », la date avec l'année, la ligne complète d'une publication à valider, l'alerte complète) ; le texte court n'est qu'à l'écran. Chaque texte court fait partie du long, ce que demande le critère « Label in Name » des WCAG.
- Mise en page par le CSS seul : la page rend les mêmes éléments à toutes les largeurs et des media queries les cachent ou les replacent ; sous 1200 px, les deux colonnes perdent leur boîte (`display: contents`) pour suivre l'ordre de la maquette.
- Un membre qui n'est pas admin voit le bandeau sans « Reconnecter » ni lien, comme la carte « Comptes » du bureau ; « À valider » reste réservé aux admins. Les maquettes montrent Camille, admin.
- Écarts de taille : les chiffres gardent la taille du bureau (26 px sur la maquette tablette) et le titre d'une publication à valider ses 14 px (15 px sur la maquette tablette) ; l'avatar du téléphone s'aligne en bas de l'en-tête, la maquette le centre.
- Les squelettes du chargement gardent leur mise en page, qui passe en une colonne : aucune maquette de chargement sur tablette ni téléphone.
- Effets sur d'autres écrans : la carte d'une publication à valider est partagée avec `/validation`, qui la montre donc elle aussi sans initiales et avec la ligne courte sous 1200 px ; le titre de chaque page passe à 24 px sur téléphone, comme dans les maquettes MobileCalendar, MobileMenu et MobileStats.

#### T22b Calendrier sur tablette
Statut : fait
Maquette : TabletCalendar.
- [x] Mois du calendrier sur tablette, comme la maquette TabletCalendar : jours à choisir et publications du jour choisi. (Voir `docs/posts.md`, « Calendar ».)

À valider par Adam :
- Sur tablette, la page choisit son arbre par un hook, `useMediaQuery`, et non par le CSS seul comme le tableau de bord : la grille de boutons et le panneau du jour n'existent pas sur bureau.
- Pas de filtre des réseaux sur tablette, comme la maquette : la page montre toutes les publications du mois, même si des réseaux sont masqués sur un écran plus large. Pas non plus de compteurs, de « À venir », de « Aujourd’hui » ni de bascule vers la semaine : la semaine reste ouverte par le lien d'une publication.
- Écarts avec la maquette : chaque jour se lit en entier, « jeudi 3 décembre » (la maquette dit « 3 décembre »), comme la grille du bureau ; les jours hors du mois ne sont pas des boutons (la maquette en fait des boutons inactifs « Hors du mois ») ; le titre d'un autre jour prend une capitale, « Samedi 5 décembre » (la maquette l'écrit en minuscules) ; le fond du jour choisi (#F2F7F6, sans jeton) prend le jeton le plus proche, la surface atténuée, celle des jours hors du mois. Dans une case, une publication s'écrit sur deux lignes, l'heure puis le titre, la forme courte de `CalendarEvent` déjà utilisée par la semaine ; la maquette met les deux sur une ligne.
- Choisir un jour remplace l'étape de l'historique au lieu d'en ajouter une, pour que le retour du navigateur quitte le calendrier plutôt que de parcourir les jours.

#### T22c Calendrier sur téléphone
Statut : fait
Maquette : MobileCalendar.
- [x] Calendrier sur téléphone, comme la maquette : bande de la semaine, jour choisi et ses publications. (Voir `docs/posts.md`, « Calendar ».)

À valider par Adam :
- Sur téléphone, `/calendrier` montre la semaine et le jour de la maquette à la place du mois ; `?vue=semaine` garde la vue semaine du bureau, que les liens des publications ouvrent (le T22e l'adaptera en une colonne).
- Les flèches mènent au lundi de la semaine d'avant ou d'après, comme celles de la vue semaine ; la maquette ne dit pas quel jour choisir.
- Comme sur tablette : pas de filtre des réseaux, chaque jour se lit en entier, le titre d'un autre jour prend une capitale (« Vendredi 4 décembre ») et choisir un jour remplace l'étape de l'historique.
- « Programmer une publication » est réservé aux admins et aux rédacteurs, comme « Nouvelle publication ».
- Les publications du jour reprennent la liste de la tablette : 12 px par 14 px de marge et l'heure centrée, quand la maquette du téléphone met 14 px et aligne l'heure en haut.

#### T22d Rédaction sur tablette
Statut : fait
Maquette : TabletCompose.
- [x] Écran de rédaction sur tablette, comme la maquette : « Écrire » et « Aperçu » dans l'en-tête, l'aperçu à la place du texte. (Voir `docs/posts.md`, « Editor ».)

À valider par Adam :
- Texte absent de la maquette, tranché le 6 décembre : « Vue de l’éditeur », nom du choix entre « Écrire » et « Aperçu » lu par les lecteurs d'écran, comme « Vue du calendrier ».
- « Aperçu » remplace « Aperçu plein écran » sur tablette : il montre la carte d'aperçu du bureau, avec son titre et un onglet par réseau (la maquette montre une seule publication, sans titre), centrée et large de 480 px au plus. L'aperçu plein écran n'est donc plus proposé sur tablette.
- « Programmer » depuis « Aperçu » revient d'abord à « Écrire », où le texte et le fil peuvent dire ce qui manque.
- L'éditeur garde les sections du bureau, plus riches que la maquette : les comptes avec leur nom (la maquette donne le réseau et le pseudo) et « 4 comptes sélectionnés » à droite (la maquette écrit « Publier sur · 3 comptes ») ; « Contenu » et sa barre d'outils complète (la maquette n'a que Gras, Italique, l'image et « Créer un fil ») ; la carte « Fil de publications » ; les trois modes et « Répéter cette publication chaque jour » dans « Programmation ».
- Comme sur le tableau de bord, le titre garde la taille du bureau (24 px sur la maquette) et l'en-tête reste sur le fond de la page (la maquette le pose sur une bande blanche bordée) ; la colonne de droite du bureau, aperçu et « Conseil », disparaît.

#### T22e Rédaction sur téléphone
Statut : fait
Maquette : MobileCompose.
- [x] Écran de rédaction sur téléphone, comme la maquette : « Annuler », le titre et « Aperçu » en haut, les comptes sur une ligne qui défile, l'aperçu à la place du texte, « Programmer sur 3 comptes » en bas, sans la barre d'onglets. (Voir `docs/posts.md`, « Editor ».)

À valider par Adam :
- Texte absent de la maquette, tranché le 6 décembre : « Programmer sur 1 compte », singulier de « Programmer sur 3 comptes ». Sans compte, le bouton dit « Programmer » ; les autres modes gardent leur texte (« Publier maintenant », « Enregistrer le brouillon », « Soumettre pour validation »).
- « Annuler » mène au tableau de bord, comme dans la maquette, sans rien jeter : le brouillon s'est déjà enregistré.
- La barre d'onglets disparaît de l'éditeur des admins et des rédacteurs, comme dans la maquette, page introuvable de `/publier/…` comprise, qui garde ses liens. Un lecteur la garde : sur `/publier`, la page « accès refusé » n'a plus de lien une fois l'accès demandé.
- Comme sur tablette, l'éditeur garde les sections du bureau : la carte « Publier sur » et ses comptes avec leur nom (la maquette montre des pastilles sans cadre, avec le seul réseau) ; « Contenu » et sa barre d'outils complète en haut (la maquette met l'image, « Créer un fil » et le compteur de X sous le texte) ; la carte « Fil de publications » ; l'aperçu du bureau, avec son titre et un onglet par réseau.
- Écarts de taille : le fond de « Aperçu » enfoncé (#E6EEEC, sans jeton) prend le jeton le plus proche, la teinte claire de l'accent ; le bouton du bas garde la hauteur du kit, 44 px (52 px sur la maquette) ; ses 28 px sous le bouton prennent 24 px.

#### T22f Programmation et fin de la rédaction sur téléphone
Statut : fait
Maquette : MobileCompose.
- [x] « Programmation » sur téléphone, comme la maquette : un bouton qui donne la date choisie et ouvre le panneau « Quand publier ? », puis l'écran plein « Publication programmée ». (Voir `docs/posts.md`, « Editor ».)

À valider par Adam :
- Texte absent de la maquette, tranché le 6 décembre : « Date à choisir », sous « Programmation » quand la date ou l'heure manque. En « Publier maintenant » et « Brouillon », le bouton donne le nom du mode.
- Le panneau garde tous les champs de « Programmation » du bureau : les trois modes, le fuseau horaire, « Répéter cette publication chaque jour » et la phrase de ce qui se passera (la maquette n'a que la date, l'heure et les créneaux habituels). Il prend l'en-tête des dialogues du kit, avec « Fermer » (la maquette a une poignée et pas de bouton de fermeture) ; la date et l'heure passent l'une sous l'autre, faute de place pour deux colonnes.
- Une date manquante se dit sous le bouton, qui prend le focus, et dans le panneau.
- L'écran de fin est le dialogue du bureau, maquette Scheduled, sur tout l'écran : la carte de la publication, « Annuler la programmation », « Voir dans le calendrier » et « Nouvelle publication », en pleine largeur. La maquette MobileCompose montre un écran plus simple : « Jeudi 10 décembre à 09 h 30 sur 3 comptes. », « Voir dans le calendrier » et « Retour à l’accueil ». Les dialogues « Publication envoyée » et « Publication soumise » prennent aussi tout l'écran.
- Écarts de taille : le bouton garde les 56 px de la maquette (constante nommée, sans jeton) ; les coins de 20 px du panneau prennent 18 px (`radius.2xl`).

#### T22g Menu du téléphone
Statut : fait
Maquette : MobileMenu.
- [x] Page `/menu` de l'onglet « Menu », comme la maquette : la carte du profil, les autres sections avec leurs compteurs, « Se déconnecter » et la version. (Voir `docs/navigation.md`, « Phone menu ».)

À valider par Adam :
- Le rôle prend les libellés de l'équipe : « Maison Lumen · Administrateur » (« Administratrice » sur la maquette), l'API ne connaissant pas le genre.
- Texte absent de la maquette, tranché le 6 décembre : « 2 alertes », pluriel de « 1 alerte ». Le badge compte les comptes expirés ou qui expirent dans les 7 jours, la règle du tableau de bord ; il disparaît sans compte à reconnecter.
- « Publications à valider » n'apparaît que pour un admin, comme dans la barre latérale ; un rédacteur et un lecteur ont trois sections.
- La version, « Fanal 0.1.0 », est lue dans le `package.json` de l'application web, que release-please met à jour.
- `@fanal/ui` gagne l'icône `settings`, dessin de « Réglages et notifications » dans la maquette.
- `/menu` était la dernière route sans écran : la page de remplacement `PlaceholderPage` disparaît. Sur tablette et bureau, `/menu` reste ouvrable par son adresse et montre la même colonne.
- Écarts de taille : l'avatar fait 44 px (48 px sur la maquette) ; « Se déconnecter » prend le bouton du kit, 44 px de haut (52 px), avec la bordure `dangerStrong` du profil (#E3A58C sans jeton) ; le texte des sections est en graisse normale (500 sans jeton, comme la barre latérale) ; les 14 px de marge de la carte du profil prennent 16 px.

#### T22h Autres écrans et tests aux deux tailles
Statut : fait
- [x] Écrans sans maquette mobile : adaptation simple en une colonne, signalée dans la PR. (La semaine du calendrier sur téléphone, qui montrait trois jours et défilait, passe en une colonne : voir `docs/posts.md`, « Calendar ». Les autres écrans tenaient déjà dans la largeur, ce que les parcours vérifient.)
- [x] Entrée « Publications à valider » dans le rail de la tablette, pour un admin, comme dans la barre latérale et le menu du téléphone. (Voir `docs/navigation.md`.)
- [x] Tests Playwright sur les tailles 390×844 et 834×1194. (`apps/web/e2e/responsive.spec.ts` : onglets, menu et déconnexion, éditeur et semaine sur téléphone ; rail, éditeur et profil sur tablette ; aucune page ne défile en largeur, axe sur le tableau de bord aux deux tailles et sur le menu.)

À valider par Adam :
- L'entrée du rail s'appelle « À valider », titre de la carte de la maquette TabletHome : « Publications à valider » ne tient pas sous l'icône. Comme les autres entrées du rail, elle n'a pas de compteur.
- Semaine sur téléphone, sans maquette : le détail de la publication en haut, puis les jours qui ont des publications, chacun avec le titre du jour du calendrier du téléphone ; les jours vides sont omis, et une semaine vide dit « Aucune publication cette semaine. » comme sur le bureau.
- Les liens qui ne montrent que les initiales (profil dans le rail, « Menu et profil » sur le tableau de bord du téléphone) sont nommés par un texte hors de l'écran plutôt que par `aria-label`, qu'axe refusait à la taille tablette : un nom qui cache le texte visible (WCAG 2.5.3). Le nom lu reste le même.
- Les parcours aux deux tailles tournent dans le Chromium du bureau avec une fenêtre de la taille du téléphone ou de la tablette, sans émuler le tactile.

### T23 Finitions
Statut : fait, découpé en huit sous-étapes
- [x] Parcours Playwright complets avec axe ; aucune violation sérieuse. (T23a et T23b.)
- [ ] README complet : présentation, captures, schéma, liens (app, Storybook, doc API), démarrage local. (T23c.)
- [x] Mentions légales et politique de confidentialité courtes. (T23d.)
- [x] ADR à jour ; doc statique de l'API publiée si retenue. (T23e.)
- [x] Revue des performances (Lighthouse sur la page de connexion et le tableau de bord). (T23f.)

#### T23a Parcours de publication
Statut : fait
- [x] Parcours Playwright de la publication, avec axe à chaque écran : connexion d'une page LinkedIn, publication programmée pour le lendemain, retrouvée dans la semaine du calendrier, publication immédiate envoyée par la file (`uv run fanal dispatch`) puis « Publiée » dans le calendrier, tableau de bord et statistiques. (`apps/web/e2e/publishing.spec.ts`, voir `docs/testing.md`.)

À valider par Adam :
- L'API n'accepte que 5 inscriptions par heure depuis une adresse, et les parcours en faisaient déjà 5 : la déconnexion depuis la barre latérale passe sur le compte de navigation, qui n'a pas besoin d'être neuf, pour laisser une inscription au compte du parcours de publication.
- Le parcours lance la file avec la commande de l'API plutôt qu'avec `POST /internal/dispatch`, qui demanderait un `INTERNAL_SECRET` au serveur des parcours.

#### T23b Parcours de validation
Statut : fait
- [x] Parcours Playwright de la validation, avec axe : invitation d'un rédacteur dont les publications passent par une validation, acceptation, soumission d'une publication, validation par l'admin. L'e-mail d'invitation part par la file : le parcours peut lire son lien dans la sortie de `uv run fanal dispatch`, qu'il lance lui-même, comme le T23a. (`apps/web/e2e/review.spec.ts` ; voir `docs/testing.md`, « Writing user journeys ». Le rédacteur crée son compte dans un contexte de navigateur à lui ; le parcours vérifie aussi que l'e-mail de la décision part.)

Décision d'Adam du 5 décembre 2026 : la limite d'inscriptions devient réglable, `SIGNUPS_PER_HOUR` dans les réglages de l'API, 5 par défaut comme en production ; le serveur des parcours la monte à 50.

À valider par Adam :
- Le parcours de validation tourne seul dans un projet Playwright `review`, une fois les autres finis : l'envoi des tâches du parcours de publication enverrait sinon son e-mail d'invitation avant lui, et il ne trouverait plus le lien. Le passage complet prend quelques secondes de plus.
- Le réglage accepte de 1 à 1000 inscriptions par heure ; une autre valeur empêche l'API de démarrer.

#### T23c README complet
Statut : fait
- [x] README complet : présentation, captures, schéma, liens (app, Storybook, doc API), démarrage local. Les liens en ligne attendent le déploiement (comptes de `docs/setup-comptes.md`). (Fait : état du projet, mise en page tablette et mobile dans les fonctionnalités, quatre captures dans `docs/screenshots/`, schéma de l'architecture en Mermaid, compte de démo des mocks au démarrage local. Puis, une fois T05c fait : les liens de l'app, du Storybook et de la doc de l'API en ligne sous le titre, et une section « Try it online » qui dit ce que chacun montre, « Essayer la démo » compris ; vérifiés le 6 décembre 2026, la démo ouvrant le tableau de bord de Maison Lumen servi par la vraie API.)
- Écarts notés dans `docs/maquettes/ecarts.md` : aucun (pas d'écran touché).

À valider par Adam :
- Captures prises sur les mocks, à la date des maquettes (3 décembre 2026) : tableau de bord, éditeur, calendrier du mois, tableau de bord sur téléphone. Le texte de l'éditeur reprend une publication des mocks. Elles sont réduites à 256 couleurs (environ 60 ko chacune, sans perte visible) ; à reprendre sur l'app en ligne si tu préfères.
- Le README donne le compte de démo des mocks (`camille@maisonlumen.fr`, `Lanterne2026`), déjà écrit dans `docs/authentication.md` : il n'ouvre que les mocks, pas l'API.

#### T23d Mentions légales et confidentialité
Statut : fait ; maquettes LegalNotice, Privacy et MobileLegal livrées le 5 décembre 2026, critères dans `docs/maquettes/complements-5-decembre.md`
- [x] Mentions légales et politique de confidentialité courtes. (Voir `docs/navigation.md`, « Legal pages ». Routes publiques `/mentions-legales` et `/confidentialite`, avec ou sans session, textes des maquettes mot pour mot ; liens en bas de la connexion, de l'inscription, de l'invitation, du profil et du menu mobile, et dans la case des conditions. Pas de sitemap dans l'app ; `robots.txt` laisse tout parcourir. Parcours e2e : de la connexion aux deux pages, avec axe.)
- Textes à écrire par Adam, regroupés dans `apps/web/src/features/legal/constants/placeholders.ts` et affichés tels quels : adresse postale de l'éditeur ; adresses de Cloudflare, de Google Cloud Run et de Neon ; autres règles d'utilisation et limites de responsabilité ; base légale du traitement ; transferts hors de l'Union européenne ; durée de conservation du compte et des publications ; durée de conservation des journaux de Sentry ; suppression du compte depuis l'application.
- À valider par Adam :
  - les liens de la case des conditions ouvrent la page dans le même onglet, comme la maquette : le formulaire perd sa saisie ; « conditions d’utilisation » mène à l'ancre `#conditions` des mentions légales ;
  - « Se connecter » reste dans la barre haute pour un membre déjà connecté, qui arrive des liens du profil ou du menu ;
  - valeurs sans jeton, prises au plus proche : titre de 36 px en `display-xl` (32), intertitres de 20 px en `display-md` (24, même police), écart de 48 px entre le sommaire et l'article et marges intérieures de 48 px en `space[10]` (40), écart de 14 px entre les blocs en `space[4]` ; le mot Fanal de 20 px du téléphone garde 22 ; la barre haute garde ses 72 et 64 px en constantes nommées ;
  - sur un téléphone, l'article n'a pas de carte, sur fond blanc, comme MobileLegal.

Décisions d'Adam du 5 décembre 2026 : l'éditeur est « Adam Issoufi, projet personnel » ; le contact, une adresse dédiée, fanal@issoufi.fr, alias qu'Adam crée.

#### T23e ADR et doc de l'API
Statut : fait
- [x] ADR à jour ; doc statique de l'API publiée si retenue. (Les ADR 0001 à 0007 décrivent toujours le code, la branche Neon par PR de l'ADR 0003 restant au T06c ; l'ADR 0008 garde l'app web en un seul paquet JavaScript, d'après les mesures du T23f. Doc statique de l'API non retenue, décision d'Adam du 5 décembre 2026 : Swagger sur `/docs` et `/redoc` suffit.)

À valider par Adam :
- Le choix d'un seul espace par compte (T15a) n'a pas d'ADR tant que tu ne l'as pas validé.

#### T23f Performances
Statut : fait
- [x] Revue des performances (Lighthouse sur la page de connexion et le tableau de bord). (Voir `docs/performance.md` : sur mobile, la connexion passe de 89 à 92 et le tableau de bord de 91 à 100, le SEO de 82 à 100 ; 100 partout sur bureau.)

À valider par Adam :
- Texte absent des maquettes, tranché le 6 décembre : la description de la page, « Fanal programme vos publications sur les réseaux sociaux. Démo technique. », que lisent les moteurs de recherche et les aperçus de lien.
- `robots.txt` laisse les moteurs de recherche parcourir l'app ; à fermer (`Disallow: /`) si la démo ne doit pas être indexée.
- Lighthouse a tourné une fois avec `pnpm dlx`, sans entrer dans les dépendances du projet ; les mesures viennent d'une machine de développement, pas de l'app en ligne, qui n'est pas encore déployée.
- Le chargement des pages à la demande a été essayé puis écarté : il faisait baisser la page de connexion de 89 à 83 sur mobile (détail dans la doc).

#### T23g Gabarit des e-mails
Statut : fait, en deux sessions (contenu, puis mise en forme) ; critères dans `docs/maquettes/complements-5-decembre.md`
Maquettes : EmailTemplate, Emails.
- [x] Les sept e-mails dans le gabarit commun, en HTML et en texte brut, avec leurs variantes. (Session 1 : chaque e-mail est décrit par ses blocs, `EmailContent` de `application/emails/layout.py`, puis écrit en texte brut et en HTML simple, avec les textes de la planche Emails mot pour mot, rangés dans `application/emails/texts.py`. La charge de l'invitation porte `requires_review`, celles des décisions et de l'échec le nom de l'espace, que nomme la raison de l'envoi. Session 2 : le HTML est fait de tableaux de 600 px et de styles en ligne aux valeurs des jetons, copiées dans `application/emails/style.py` et vérifiées contre `tokens.json` par un test ; logo PNG 56 × 56 dans `apps/web/public/email-logo.png` ; règles sous 480 px dans l'en-tête ; message MIME aux deux versions dans `adapters/email/mime.py` ; aperçu des sept e-mails par `uv run fanal preview-emails`, dans `apps/api/email-previews`, ignoré par git. Doc : `docs/emails.md`.)

À valider par Adam (session 1) :
- Salutation au nom complet, « Bonjour Hugo Martin, », là où la maquette écrit le prénom : choix par défaut des points ouverts, Fanal n'a pas de champ prénom.
- Textes absents de la planche, tranchés le 6 décembre : ce que permettent les rôles administrateur et lecteur dans l'invitation (« vous inviterez des membres, gérerez les comptes et validerez les publications. », « vous lirez les publications de l’espace, sans en créer. »), repris des variantes de l'e-mail de rôle changé ; seule la phrase du rédacteur est dessinée.

À valider par Adam (session 2) :
- Valeurs prises aux jetons plutôt qu'à la maquette, selon la règle du jeton le plus proche : le mot Fanal du bandeau au style `wordmark` (22 px au lieu de 19), les interlignes des styles de texte (23 px pour le corps au lieu de 1,6), les marges de 6 px à 8 px.
- Aucune police web chargée : Inter et Space Grotesk ne servent que si la messagerie les a, sinon Arial ou Helvetica. Charger Google Fonts dirait à un tiers qui ouvre l'e-mail.
- Sous 480 px, la carte perd ses coins et ses bords latéraux pour occuper toute la largeur, et le titre passe à 21 px avec un interligne de 26 px.
- Dans le HTML seulement, les espaces avant « : ; ! ? » et autour des guillemets sont insécables, pour qu'un écran étroit ne laisse pas « seul en fin de ligne ; la maquette écrit des espaces simples.
- Expéditeur `Fanal <fanal@mail.issoufi.fr>` et réponse à `fanal@issoufi.fr`, repris de la maquette, à confirmer avec Resend. L'envoi réel des deux versions arrive avec Resend (T05c) : d'ici là, le journal garde le texte brut, et le message MIME aux deux versions se vérifie dans les `.eml` de l'aperçu.

#### T23h Textes validés
Statut : fait ; critères dans `docs/maquettes/complements-5-decembre.md`
Maquette : ScreenTexts. Liste : `docs/maquettes/textes.md`.
- [x] Les 23 textes remplacés le 5 décembre 2026 reportés dans le code, avec leurs formes plurielles et variantes. (Les textes vivent dans les constantes de chaque fonctionnalité. Le message d'un texte trop long nomme le réseau et ce qu'il faut retirer, ou les réseaux et « raccourcissez-le » : le refus `too_long` de l'API porte désormais `network` et `excess` (`docs/posts.md`). Le bandeau de l'éditeur devient `RequestedChangesNotice`, titre puis commentaire cité, sur le fond rose de ScreenTexts. Un refus du réseau revient sur `/comptes?echec=refus&reseau=linkedin` pour nommer le réseau (`docs/accounts.md`). « Date passée » nomme l'auteur ; la limite de 3 demandes d'accès par jour suit celle de l'API ; « Réessayer » suit l'erreur de la liste des mentions, en lien. « Soumise hier à 17 h 42 », le 429 de la connexion avec Retry-After, « Tout est validé. » avec « Reconnecter » étaient déjà conformes. Les textes des nouveaux écrans (second tableau) sont faits au T15g ; ceux des e-mails attendent le T23g.)
- À valider par Adam :
  - « 3 comptes connectés » remplace aussi « 5 comptes, tous à jour » de la maquette Accounts, que `textes.md` range sous « Résumé par réseau » ;
  - « Compte LinkedIn connecté » remplace aussi « Compte LinkedIn ajouté » de la maquette ConnectAccount, et « Compte connecté » le cas sans réseau connu ;
  - « 5 tentatives, la dernière à 10 h 21 » suit `textes.md` plutôt que « dernière à » de PublishFailed ;
  - « Demande envoyée à Camille Roux. » perd « , administrateur » ;
  - textes absents de `textes.md`, tranchés le 6 décembre : « Modifications demandées par un administrateur » quand l'admin a supprimé son compte ; « pour que l’auteur choisisse une nouvelle date » sans nom ; « Ce texte est trop long pour un des réseaux choisis. » gardé pour un refus de l'API qui ne nommerait pas son réseau ;
  - valeurs sans jeton, prises au plus proche : marges du bandeau 14 × 16 px en `space[4]`, icône de 18 px en 20, icône de 14 px de l'erreur des mentions en 16, écart de 6 px en `space[2]` ;
  - le rôle `status` du bandeau, comme ScreenTexts, plutôt que le rôle `alert` des encarts d'erreur du kit.

### T27 Décisions de design du 6 décembre
Statut : fait, découpé en six sous-étapes (une par session)
Source : `docs/maquettes/decisions-6-decembre.md` (réponse au rapport d'écarts du 6 décembre). Les maquettes, `tokens.json` et les règles de `docs/design-system/README.md` sont déjà à jour ; le code suit.

#### T27a Nouveaux jetons et règles du kit
Statut : fait
- [x] Le thème généré prend les jetons ajoutés : `control-xl`, `field-touch`, `display-sm`, `warning-tint`, `on-warning-tint`, `danger-border`.
- [x] Téléphone (moins de 768 px) : boutons, champs, listes déroulantes et lignes de menu à `control-xl`, texte saisi en `field-touch`. Ordinateur et tablette inchangés.
- [x] StatusPill « À valider » en `warning-tint` / `on-warning-tint` (plus `signal`), dans tout l'app, calendrier compris ; une publication qui attend la validation s'affiche « À valider » dans le calendrier.
- [x] Bordures de danger en `danger-border` (Se déconnecter, Déconnecter ce compte et son encadré sur `danger-tint`, carte à reconnecter, réponse du réseau) ; squelettes en `surfaceSunken` ; jour choisi de la tablette et « Aperçu » enfoncé en `accentTint`.
- [x] Utilitaire `lineClamp(n)` dans `@fanal/ui` (exception de lint locale et commentée) ; points de suspension dans Drafts, le dialogue Scheduled et FullPreview.
- [x] Dialogues : la fenêtre de remise à zéro de la démo met « Rouvrir la démo » à droite. Intertitres des pages légales en `display-sm`, titre en `display-xl`.
- [x] Stories et tests mis à jour.
- Fait :
  - le seuil de 768 px vit dans `@fanal/ui` (`styles/media.ts`, exporté par `@fanal/ui/styles` avec `lineClamp`), et l'app le reprend ;
  - sur téléphone, `Button` et le champ du kit (`fieldControlClass` : champs, zones de texte, listes déroulantes) passent à `control-xl` et `field-touch`, comme l'heure d'un créneau, le bouton « Programmation » et les lignes du menu ; les constantes de 56 px disparaissent ;
  - « Modifications demandées » prend l'aspect d'un brouillon (README de StatusPill) ; le calendrier a l'état `pending_review` (`EventStatus` du kit) ; la notification d'erreur prend aussi `danger-border` ;
  - « Aller à la connexion » n'est plus poussé à gauche : les deux boutons sont à droite.
- `docs/maquettes/ecarts.md` est créé ici, au format prévu par T27f, avec les écarts de T27a.
- Écarts tranchés par le design le 6 décembre (`docs/maquettes/decisions-6-decembre.md`, partie 6) : cinq des sept lignes de `ecarts.md` sont validées telles que codées, les maquettes sont corrigées et `ecarts.md` est vidé. Les deux changements demandés, un quatrième compteur « À valider » dans le calendrier du mois et les boutons de « Session expirée » groupés à droite, sont dans T27b.

#### T27b Textes et petites corrections
Statut : fait
- [x] Textes de `docs/maquettes/decisions-6-decembre.md` : « connectés » partout (Comptes et tableau de bord), « Un e-mail prévient Hugo. », toast de bienvenue sans prénom, phrases de rôle de l'invitation, mot de passe incorrect de l'invitation, « Modifier le brouillon » et « Publication » comme titres de l'éditeur, phrase sous « Soumettre pour validation », réponse du Simulateur après le dernier essai, « La date prévue de la publication est passée. Votre décision ne peut plus être annulée. », toast quand un admin change son propre rôle, « 12 créneaux au plus. ».
- [x] Barre latérale : entrée « À valider » avec compteur pour les admins (même nom dans le rail).
- [x] Calendrier du mois : quatrième compteur « À valider », compteurs en grille de deux sur deux (maquette Calendar ; décisions, partie 6).
- [x] Fenêtre « Session expirée » : boutons groupés à droite, « Changer de compte » en bouton secondaire à gauche de « Se reconnecter » (maquette SessionExpired).
- [x] Les textes que le rapport donnait comme manquants sont validés tels que codés : retirer leur mention « à valider par Adam » du backlog.
- Fait :
  - Comptes et mot de passe incorrect de l'invitation : déjà conformes, rien à changer ;
  - Simulateur : `PublishError` porte une réponse à garder tant que Fanal réessaie (« Refus simulé : … Fanal réessaie. ») ; le dernier essai garde la réponse sans « Fanal réessaie. », pour tout connecteur (`docs/queue.md`) ;
  - éditeur : « Modifier le brouillon » pour un brouillon enregistré, copie d'une publication comprise, et « Publication » en lecture seule ; la phrase « Un administrateur relira cette publication avant son envoi. » décrit le bouton de l'en-tête (`PageHeader`, props `actionsNote` et `actionsNoteId`) et celui de la barre du téléphone (`PhoneActionBar`, prop `note`) ;
  - annulation d'une décision : le refus ne dépend plus du fuseau ; une date prévue atteinte à la seconde près compte comme passée ;
  - rôle : le toast « Vous êtes maintenant rédacteur. » part une fois la session renouvelée ;
  - créneaux : « 12 créneaux au plus. » prend la place du champ et le focus, le bouton qui l'avait disparaissant ;
  - barre latérale : l'entrée « Publications à valider » devient « À valider », le nom du rail de la tablette ; le menu du téléphone garde « Publications à valider », comme la maquette MobileMenu ;
  - calendrier : « À valider » compte les publications à valider, qui ne comptent plus ailleurs ; le résumé reprend la largeur de 280 px de la maquette, quatre compteurs deux par deux tenant dans cette largeur ;
  - session expirée : « Changer de compte » passe du bouton discret au bouton secondaire, à côté de « Se reconnecter » ; l'histoire Storybook du dialogue suit ;
  - backlog : 39 mentions de textes passent à « tranchés le 6 décembre » ; les choix et écarts gardent leur mention « à valider par Adam », que le tri de `ecarts.md` reprendra.
- Écarts notés dans `docs/maquettes/ecarts.md` : 7 lignes.

#### T27c Semaine du calendrier hors des heures affichées
Statut : fait
- [x] Les publications avant 8 h ou après 19 h ne sont plus déplacées : une ligne « Avant 8 h » en haut et une ligne « Après 19 h » en bas de la grille les listent avec leur vraie heure, sur ordinateur et tablette.
- Fait :
  - `utils/weekLayout.ts` : `getOffHoursRow` range une heure avant 08:00 ou après 19:00 ; `placeDayEntries` ne place plus que les publications des heures ; `placeOffHoursEntries`, `countOffHours` et `getOffHoursStyle` empilent les publications d'une ligne et lui donnent la hauteur du jour qui en a le plus ;
  - la liste des publications d'un jour devient `WeekGridEvents`, partagée par les heures et les deux lignes (`OffHoursCell`) ; chaque ligne est une liste nommée « Avant 8 h » ou « Après 19 h », lue dans le jour, avant ou après ses heures ;
  - une heure mal formée reste à 08:00 ; le téléphone, qui liste la semaine par jour, ne change pas ;
  - `docs/posts.md` suit ; vérifié à l'écran avec les mocks, deux publications passées à 6 h 30 et 21 h 30, à 1440 et 834 px.
- Écarts notés dans `docs/maquettes/ecarts.md` : 2 lignes.

#### T27d Raccourcis manquants
Statut : fait
- [x] « Reconnecter » du tableau de bord ouvre directement le dialogue Reconnect du compte, sur `/comptes`.
- [x] La période des statistiques est gardée dans l'adresse (`?periode=7j`, `30j`, `90j`).
- [x] « Annuler ma décision » s'affiche chaque fois que l'API dit que l'admin connecté peut annuler (`can_cancel_decision`), y compris en rouvrant la publication.
- Fait :
  - « Reconnecter » de la carte « Comptes » et du bandeau de la tablette et du téléphone mène à `/comptes?reconnecter=<id>`, qui ouvre le dialogue de ce compte à sa première étape, pour un admin, une fois la liste lue ; le fermer retire l'id de l'adresse. Un compte inconnu ou un lecteur n'ouvre rien (`router/utils/accounts.ts`, `docs/accounts.md`) ;
  - statistiques : `router/utils/stats.ts` lit `?periode=` ; la route charge la période de l'adresse, 30 jours sans elle ou pour une valeur inconnue ; un choix remplace l'adresse sans nouvelle étape de l'historique, les chiffres restant affichés, grisés, jusqu'à la réponse (`docs/stats.md`) ;
  - validation : `getCancellableVerdict` (`utils/history.ts`) reprend la dernière décision de l'historique quand l'API permet de l'annuler et que la publication n'attend pas de nouveau ; l'écran rouvert montre alors la carte de la décision avec « Annuler ma décision », sans y déplacer le focus (`docs/posts.md`).
- Écarts notés dans `docs/maquettes/ecarts.md` : aucun (le dialogue Reconnect, l'écran Stats et la carte de décision gardent le dessin de leurs maquettes).

#### T27f Garde-fous contre les écarts de design
Statut : fait
- [x] La CI lance `python3 docs/maquettes/check_tokens.py` quand `docs/maquettes/` ou `docs/design-system/tokens.json` changent ; un échec bloque la PR.
- [x] Nouveau fichier `docs/maquettes/ecarts.md`, un tableau (date, écran, maquette, codé, raison) : tout choix de design fait en codant, absent des maquettes ou contraire à elles, y est noté au moment où il est fait, au lieu d'une mention « à valider par Adam » dans le backlog. Le design le vide en tranchant chaque ligne.
- [x] `CLAUDE.md` : ajouter ces deux règles, et que les règles de conception de `docs/design-system/README.md` priment sur une maquette plus ancienne.
- Fait :
  - le contrôle est la première étape du job Web, déjà obligatoire pour fusionner : il tourne à chaque PR, pas seulement quand les maquettes ou les jetons changent, car il dure moins d'une seconde et un job sauté par un filtre de chemins laisserait sa vérification obligatoire en attente ;
  - `ecarts.md` existait depuis le T27a, au format de ce ticket : rien à changer ;
  - nouvelle skill de l'agent dans le dépôt, `.claude/skills/design-deviations/SKILL.md` : ce qui compte comme écart, quand le noter, le format de la ligne, une ligne dans le ticket du backlog qui donne leur nombre, la liste dans la PR et le résumé ;
  - `CLAUDE.md` : règles de conception et `ecarts.md` dans les sources de vérité, la commande du contrôle, la façon de travailler (écarts attendus dans le plan, ligne notée en codant, lignes ajoutées dans le résumé) et l'interdit sur les textes inventés ; `docs/conventions.md`, `docs/commands.md`, `docs/ci.md` et `docs/project-structure.md` suivent.
- Écarts notés dans `docs/maquettes/ecarts.md` : aucun (pas d'écran touché).

#### T27e Pages légales et e-mails
Statut : fait
- [x] Liens légaux de la case des conditions dans un nouvel onglet, nom accessible terminé par « (nouvel onglet) ».
- [x] Barre du haut des pages légales : « Retour à l’application » (vers `/`) pour un membre connecté.
- [x] E-mails sous 480 px : la carte garde ses coins et une marge de 16 px ; titre à 20 px. Phrases de rôle de l'invitation pour un admin et un lecteur. Espaces insécables aussi dans le texte brut.
- Fait :
  - case des conditions : les deux liens (`TermsLabel/NewTabLink/`) ouvrent leur page dans un nouvel onglet, le formulaire garde sa saisie ; leur nom finit par « (nouvel onglet) », la case garde la phrase seule comme nom. Le parcours d'inscription le vérifie dans Chromium (`e2e/auth.spec.ts`) ;
  - pages légales : pour un membre dont la session est ouverte dans l'onglet, la barre montre « Retour à l’application » et le logo mène aussi à `/` (`LegalLayout/`, `docs/navigation.md`) ;
  - e-mails sous 480 px : marge de 20 × 16 px, carte avec ses coins et son contour, 20 px de marge intérieure, titre en `display-sm` (`html_layout.py`, `style.py`) ;
  - phrases de rôle de l'invitation : déjà celles des décisions, vérifiées dans le texte brut et le HTML pour chaque rôle ;
  - texte brut : espaces insécables après « et avant », :, ;, ! et ?, comme le HTML (`keep_french_punctuation` de `layout.py`, `docs/emails.md`).
- Écarts notés dans `docs/maquettes/ecarts.md` : 4 lignes.

### T28 Titre de l'onglet de l'éditeur
Statut : fait
Source : `docs/maquettes/decisions-6-decembre.md`, partie 7.
- [x] Le titre de l'onglet suit celui de la page : « Fanal, nouvelle publication », « Fanal, modifier le brouillon », « Fanal, publication » (lecture seule). Test du titre pour les trois cas.
- Fait :
  - `constants/titles.ts` de l'éditeur donne, pour chaque cas (nouvelle publication, brouillon, lecture seule), le titre de la page et celui de l'onglet ; `getComposeTitle` et `getComposeDocumentTitle` (`utils/title.ts`) les lisent, si bien qu'ils ne peuvent pas diverger ;
  - l'onglet change avec la page : après le premier enregistrement automatique d'une nouvelle publication, ou d'un brouillon vers « Nouvelle publication » ;
  - tests : les trois cas, lecteur compris, une page introuvable ouverte depuis un brouillon, la ligne du brouillon de `App.test.tsx` et le parcours des brouillons de Playwright (`docs/posts.md`).
- Écarts notés dans `docs/maquettes/ecarts.md` : aucun (les trois titres viennent de la décision).

### T29 Refonte du Storybook
Statut : fait, en trois sous-étapes (une par session) : T29a, T29b et T29c faits
Maquettes : SbWelcome, SbColors, SbTypography, SbButtonDocs, SbStory, SbBrand. Spécification : `docs/maquettes/storybook.md`. Ressources : `docs/design-system/assets/storybook/`.

#### T29a Interface et navigation
Statut : fait
- [x] Thème de l'interface (`manager.ts`), icônes, logo, balises d'aperçu et titres d'onglet (`manager-head.html`), ressources servies par `staticDirs`.
- [x] Navigation en français et dans l'ordre de la spécification : titres des stories, noms des stories, `storySort` (dans Storybook 11 : `storySorts` de `main.ts`).

Écarts notés dans docs/maquettes/ecarts.md : 7 lignes.

Reprise après le tri du 6 décembre (partie 9 de `decisions-6-decembre.md`), sur la même branche, avant la fusion :
- [x] Menu des thèmes : « Clair » ou « Sombre », sans « theme » (voir « Story seule » de `docs/maquettes/storybook.md`).
- [x] Story « Pointillés » renommée « Pointillé ».
- [x] `favicon.ico` (fourni) servi à la racine et déclaré dans `manager-head.html`.
- [x] Après déploiement de l'aperçu de la PR, puis de storybook.issoufi.fr : l'onglet montre l'icône Fanal ; `/favicon.svg`, `/favicon-32.png`, `/favicon.ico` et `/apple-touch-icon.png` renvoient les fichiers de `docs/design-system/assets/storybook/`.

#### T29b Accueil et fondations
Statut : fait
- [x] `@storybook/addon-docs` ; page Accueil ; pages Couleurs, Typographie, Espacements et rayons générées depuis `tokens.json` ; Icônes ; Logo ; Règles de conception importées du README ; Accessibilité.

Écarts notés dans docs/maquettes/ecarts.md : 9 lignes.

Reprise après le tri du 7 décembre (partie 11 de `decisions-6-decembre.md`), à faire au début du T29c :
- [x] Accueil, « Commencer » : les trois étapes empilées sur toute la largeur, numéro, titre et phrase à gauche (320 px), code à droite ; plus aucun défilement du code (SbWelcome). Les lignes longues du code passent à la ligne ; une étape de moins de 664 px met numéro, titre et phrase au-dessus du code.
- [x] Page Icônes : état vide « Aucune icône ne porte ce nom. Les noms sont en anglais, comme dans le code. »
- [x] Story « Avec icône » de Button, si elle existe : le calendrier, comme dans SbButtonDocs. Button n’a pas cette story (liste de `storybook.md`) : rien à changer.

Écarts notés dans docs/maquettes/ecarts.md pendant la reprise : 1 ligne.

#### T29c Pages des composants
Statut : fait
- [x] Modèle de page commun (SbButtonDocs) pour les 19 composants ; textes de Button repris de la maquette, ceux des autres rédigés depuis leur fiche et listés dans la PR. (Page partagée `parameters.docs.page` de `.storybook/preview.tsx`, dans `packages/ui/src/docs/pages/ComponentPage` ; entrée « Documentation » de chaque composant, des pages Icônes et Logo aussi. Les libellés des stories Secondaire, Chargement et Désactivé de Button suivent la maquette : « Aperçu », « Envoi… », « Programmer ». `componentDocs.test.ts` exige de chaque composant sa page complète.)
- [x] Tableau « Propriétés » en français, écrit par nous à partir des `argTypes` (pas le bloc `ArgTypes` de Storybook). (Types et valeurs par défaut extraits par Storybook, descriptions françaises dans les `argTypes` des stories, une par propriété du composant.)

Écarts notés dans docs/maquettes/ecarts.md : 11 lignes.

#### T29d Bloc de code en français
Statut : fait
Décision : partie 12 de `docs/maquettes/decisions-6-decembre.md`. Maquette : SbButtonDocs (aperçu, état ouvert). Spécification : point 5 de « Page d’un composant » dans `docs/maquettes/storybook.md`.
- [x] Remplacer le bloc `Source` de Storybook, sous la barre de l’aperçu, par un bloc à nous : fond `nav`, texte `surface`, monospace 13 px, retour à la ligne, aucun défilement horizontal.
- [x] Bouton « Copier » en haut à droite du bloc, 44 px de haut, texte `on-nav-muted`, icône de copie ; après la copie, « Copié » pendant 2 secondes, annoncé par une zone `aria-live="polite"`.
- [x] Le texte copié est la source de la story fournie par Storybook, sans changement.
- [x] Tests : ouverture et fermeture du code, copie, retour de « Copié » à « Copier ». Aucun texte anglais ne reste sur les pages de composant.

Écarts notés dans docs/maquettes/ecarts.md : 5 lignes.

### T30 Boutons de danger
Statut : fait
Décision : partie 9 de `docs/maquettes/decisions-6-decembre.md`. Règle « Danger » de `docs/design-system/README.md`, fiche `components/Button/README.md`. Maquettes : SbButtonDocs (variantes), DeleteDraft, AccountSettings, TeamRoles, MobileTeamRoles, Profile, MobileMenu, DemoProfile, SystemFeedback.
- [x] Jeton `on-danger-strong` (#FFFFFF en clair, #15181C en sombre) : `tokens.json` est déjà à jour, régénérer `packages/tokens`.
- [x] Button : variante `danger` (fond `danger-strong`, texte `on-danger-strong`, fond `danger` au survol) et variante `dangerOutline` (texte `danger`, bordure `danger-border`, fond `surface`, `danger-tint` au survol). Chargement et désactivé comme les autres variantes.
- [x] Stories « Danger » (« Supprimer ») et « Danger contour » (« Déconnecter »), placées après « Pointillé » ; test axe des deux thèmes.
- [x] Remplacer les styles faits à la main par ces variantes : Danger pour « Supprimer » (DeleteDraftDialog), « Oui, déconnecter » (AccountSettings), « Devenir rédacteur » (confirmation de TeamRoles, qui passe du contour au plein) ; Danger contour pour « Déconnecter » (DisconnectZone), « Se déconnecter » (SessionCard, MenuPage), AccountCard, FailedPostDialog, « Quitter la démo » (DemoProfile) et « Quitter » de la fenêtre « Quitter sans enregistrer ? » (SystemFeedback). Chercher `dangerBorder` et `dangerStrong` dans `apps/web` pour n'en oublier aucun ; ceux qui ne sont pas des boutons (encadrés, jauges, contours de champ) restent tels quels. AccountCard, FailedPostDialog et « Quitter » de SystemFeedback n'avaient aucun bouton de danger à remplacer : voir les écarts du 7 décembre.
- [x] Tests existants mis à jour ; aucun changement de texte.

Écarts notés dans docs/maquettes/ecarts.md : 3 lignes.

## Optionnels

### T24 Connecteur X réel
Statut : à faire. Payant à l'usage : ne pas commencer sans accord d'Adam. Les comptes de l'espace de démo restent sur le Simulateur (`docs/demo.md`, T21a).

### T25 Connexion avec Google
Statut : T25a à T25c faits, T25d à faire. Découpé en sous-étapes : les deux premières sans compte en ligne, la troisième avec le client OAuth de Google, la quatrième en attente d'une maquette.
OpenID Connect, lien avec un compte existant par e-mail vérifié. Décisions d'Adam du 7 décembre 2026 : une adresse Google sans compte Fanal est refusée, sans créer de compte ; Authlib est écarté au profit de PyJWT et des clés de Google que l'API lit déjà pour Cloud Scheduler (ADR 0010) ; `GOOGLE_CLIENT_SECRET` prend dans Secret Manager la place de `R2_ACCESS_KEY_ID`, qui devient une variable GitHub.

#### T25a Connexion Google dans l'API
Statut : fait
- [x] `GET /auth/google` envoie le navigateur chez Google (code d'autorisation, PKCE, `state`, `nonce`), avec l'état dans un cookie signé de dix minutes. `GET /auth/google/callback` vérifie l'état, échange le code, valide le jeton d'identité (signature par les clés de Google, émetteur, audience, expiration, nonce), puis ouvre une session sur le compte de l'adresse vérifiée et renvoie le navigateur à l'application web ; un échec la renvoie sur `/connexion?echec=<raison>`. (Voir `docs/authentication.md`, « Sign-in with Google ». Cookie `fanal_google_sign_in`, JWT signé par une clé dérivée de `JWT_SECRET`, limité à `/auth/google`, rien en base. Google propose tous les comptes du navigateur (`prompt=select_account`) et ne donne que l'identifiant et l'adresse (`openid email`). L'adresse est comparée sans casse ; le compte de démo partagé n'est jamais connecté par Google ; une connexion réussie oublie les échecs de l'adresse, comme un mot de passe juste. Raisons : `refus`, `expire`, `compte-inconnu`, `sans-espace`, `indisponible`, `erreur`, avec `retour` sauf pour le tableau de bord, que la page demandée remplace quand elle sortirait de l'application.)
- [x] Actif seulement avec `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET`, ensemble ; sans eux, `/connexion?echec=indisponible`. (L'un sans l'autre arrête l'API au démarrage.)

#### T25b Bouton « Continuer avec Google »
Statut : fait
- [x] Le bouton et son séparateur des maquettes Login et MobileLogin, qui suivent « Rester connecté sur cet ordinateur » et la page de `retour` ; le message de chaque échec sur `/connexion`. Avec les mocks, sans API, le bouton connecte le compte de démo des mocks.

Écarts notés dans docs/maquettes/ecarts.md : 3 lignes.

#### T25c Client OAuth de Google en ligne
Statut : fait
Prérequis : écran de consentement et client OAuth « Application Web » créés par Adam dans le projet `fanal-demo`, accord d'Adam pour les actions sur Secret Manager et GitHub.
- [x] `R2_ACCESS_KEY_ID` passe de Secret Manager à une variable GitHub ; `GOOGLE_CLIENT_SECRET` prend sa place, `GOOGLE_CLIENT_ID` en variable ; le déploiement les donne à Cloud Run ; connexion vérifiée en production.

Fait le 7 décembre 2026 avec l'accord d'Adam : écran de consentement publié (`openid email`, sans validation par Google), client « Fanal API », secret saisi par Adam dans Secret Manager (le premier, affiché dans un terminal, a été remplacé puis supprimé), bascule unique du service pour `R2_ACCESS_KEY_ID` (`docs/deployment.md`), secret `R2_ACCESS_KEY_ID` supprimé, 6 versions dans Secret Manager. Connexion vérifiée par Adam en production, avec un compte Fanal créé d'abord à son adresse Gmail.

#### T25d Inscription avec Google
Statut : à faire
Prérequis : maquette du design de l'étape qui suit Google ; révision par Adam de sa décision du 7 décembre 2026, qui refuse une adresse Google sans compte Fanal. Demande d'Adam du 7 décembre 2026, après la vérification de T25c : il a fallu créer d'abord un compte avec un mot de passe à son adresse Gmail.
- [ ] Une adresse vérifiée par Google sans compte Fanal mène à une étape d'inscription, qui demande ce que Google ne donne pas : le nom de l'espace de travail et l'acceptation des conditions d'utilisation. Le compte est créé sans mot de passe et la session s'ouvre, comme après une inscription.

### T26 Publication de @fanal/ui sur npm
Statut : T26a fait, T26b à faire. Découpé en deux sous-étapes : la première sans compte en ligne, la seconde avec le compte npm d'Adam.
Décisions d'Adam du 7 décembre 2026 (ADR 0011) : release-please, déjà en place depuis le T02, versionne et publiera les paquets, au lieu de Changesets ; `@fanal/tokens` est publié avec `@fanal/ui` ; tout le dépôt passe sous licence PolyForm Noncommercial 1.0.0, pour que personne ne puisse copier ou revendre son travail librement.

#### T26a Paquets publiables
Statut : fait
- [x] Build de bibliothèque de `@fanal/tokens` et de `@fanal/ui` (`build:package`) : JavaScript, CSS compilé et types dans `dist/`, sans compilateur vanilla-extract chez l'application. Les points d'entrée restent les sources dans le dépôt ; `publishConfig` les remplace à l'emballage. (Le build de `@fanal/ui` lit celui de `@fanal/tokens`, sinon les variables CSS du contrat changeraient de nom. Styles importés par l'application : `@fanal/tokens/theme.css`, `@fanal/ui/components.css`, `@fanal/ui/global.css`.)
- [x] Paquets publics (`private` retiré), licence PolyForm Noncommercial (`LICENSE` à la racine, copiée dans chaque paquet par pnpm), dépôt, page d'accueil et mots clés dans les manifestes.
- [x] Documentation d'installation : `packages/ui/README.md` et `packages/tokens/README.md`, futures pages npm ; ADR 0011 ; `docs/ci.md` (« npm packages »).
- [x] `pnpm packages:check`, lancé par le job « Packages » de la CI : emballe les deux paquets, vérifie les archives (ni source ni test, aucune plage `workspace:`, chaque export présent), puis les installe avec npm dans une application hors du monorepo qui vérifie ses types et se construit avec Vite ; échoue si le CSS lit une variable que le thème ne déclare pas.

Écarts notés dans docs/maquettes/ecarts.md : aucun.

#### T26b Publication depuis la CI
Statut : à faire
Prérequis : compte npm d'Adam avec la double authentification et organisation `fanal` (`docs/setup-comptes.md`, point 15) ; accord d'Adam pour la première publication et pour les réglages sur npm.
- [ ] Le workflow de release publie `@fanal/tokens` puis `@fanal/ui` sur npm quand release-please crée leur release, par la publication de confiance de npm (OIDC, sans jeton) et avec la provenance ; `pnpm packages:check` passe avant. Première publication vérifiée par une installation depuis le registre.
- [ ] Décider avec Adam si le contrôle « Packages » devient obligatoire pour fusionner dans `main`.
