# Comptes à préparer (à faire par Adam)

L'agent ne crée aucun compte et ne lance aucune commande cloud sans accord. Cette liste est à faire à la main, idéalement avant le ticket T05. Les tickets T01 à T04 se font sans aucun compte en ligne.

Coût visé : 0 € par mois. Garde une alerte de budget partout où c'est possible.

## Avant de lancer l'agent

1. **Claude Code** installé et connecté (`claude` dans un terminal).
2. **Outils locaux** : Git, Node 22 (via nvm ou fnm), pnpm 9 (`corepack enable`), Python 3.13 et uv, Docker Desktop.
3. **GitHub CLI** connecté : `gh auth login`.
4. Un dossier vide `fanal`, dans lequel tu extrais ce kit (CLAUDE.md doit être à la racine).

## Avant le ticket T02 (CI)

5. **GitHub** : créer le dépôt privé `fanal` (ou laisser l'agent le faire avec `gh repo create fanal --private --source . --push` quand il te le propose).
6. Activer la protection de la branche `main` : PR obligatoire, CI verte obligatoire.

## Avant le ticket T05 (déploiement)

7. **Google Cloud**
   - Créer un projet `fanal-demo`, rattacher un compte de facturation (obligatoire même pour l'offre gratuite).
   - Créer une alerte de budget à 1 € avec e-mail.
   - Activer les API Cloud Run, Artifact Registry, Cloud Scheduler, Secret Manager, IAM Credentials.
   - Région : europe-west1.
   - Workload Identity Federation pour GitHub : l'agent prépare le script `infra/setup-wif.sh`, tu le relis puis tu le lances toi-même.
8. **Neon**
   - Compte gratuit, projet `fanal`, région Francfort (aws-eu-central-1), Postgres 16.
   - Récupérer l'URL de connexion de la branche `main` et une clé d'API Neon pour les branches de PR.
9. **Cloudflare**
   - Le domaine issoufi.fr est déjà chez Cloudflare (DNS) : ajouter les projets Pages `fanal-web` et `fanal-storybook`.
   - Sous domaines : fanal, storybook, api (CNAME vers Cloud Run via un domaine mappé).
   - R2 : créer le bucket `fanal-media`, une clé d'API limitée à ce bucket, règle CORS pour fanal.issoufi.fr.
   - R2, bucket `fanal-media`, Settings, Custom Domains : connecter `media.fanal.issoufi.fr`, l'adresse publique où les navigateurs lisent les médias (T12e).
   - Créer un jeton d'API Cloudflare limité à Pages pour la CI.
10. **Resend** : compte gratuit, domaine d'envoi `mail.issoufi.fr` avec les enregistrements DNS fournis (SPF, DKIM), clé d'API.
11. **Sentry** : offre Developer, deux projets (`fanal-web` React, `fanal-api` FastAPI), récupérer les DSN.

## Secrets à déposer

Dans GitHub (Settings, Secrets and variables, Actions) :

| Nom | Origine |
| --- | --- |
| GCP_PROJECT_ID, GCP_WIF_PROVIDER, GCP_SERVICE_ACCOUNT | Google Cloud |
| NEON_API_KEY, NEON_PROJECT_ID | Neon |
| CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID | Cloudflare |
| SENTRY_AUTH_TOKEN | Sentry (envoi des sourcemaps) |
| RELEASE_PLEASE_TOKEN | GitHub : jeton fin limité au dépôt `fanal`, Contents et Pull requests en écriture (voir `docs/ci.md`) |

Dans GitHub toujours, en variables (même écran, onglet Variables) : un DSN n'est pas un secret, celui du front figure dans son JavaScript (décision du 6 décembre 2026, voir `docs/deployment.md`).

| Nom | Origine |
| --- | --- |
| SENTRY_DSN_WEB | Sentry, DSN du projet `fanal-web` |
| SENTRY_DSN_API | Sentry, DSN du projet `fanal-api` |
| R2_ACCESS_KEY_ID | Cloudflare R2, clé du jeton d'API limité au bucket (inutile sans son secret) |
| GOOGLE_CLIENT_ID | Google Cloud, identifiant du client OAuth (point 14) |

Dans Google Secret Manager (lus par Cloud Run) :

| Nom | Contenu |
| --- | --- |
| DATABASE_URL | URL Neon de la branche main |
| JWT_SECRET | 64 caractères aléatoires (`openssl rand -hex 32`) |
| TOKEN_ENCRYPTION_KEY | clé Fernet (`cd apps/api && uv run fanal token-key`) ; ne plus la changer ensuite, sinon les comptes connectés sont à reconnecter |
| R2_SECRET_ACCESS_KEY | Cloudflare R2, secret du jeton d'API |
| GOOGLE_CLIENT_SECRET | Google Cloud, secret du client OAuth (point 14) |
| RESEND_API_KEY | Resend |

L'offre gratuite de Secret Manager compte 6 versions de secret par compte de facturation : ces six secrets la remplissent. Le DSN de l'API, la clé de R2 et l'identifiant du client Google sont des variables GitHub (ci-dessus) : `R2_ACCESS_KEY_ID` y est passée le 7 décembre 2026 pour laisser sa place à `GOOGLE_CLIENT_SECRET` (T25c). L'adresse de R2 (`R2_ENDPOINT`), qui n'est pas un secret non plus, est construite par `infra/deploy-api.sh` à partir du secret GitHub `CLOUDFLARE_ACCOUNT_ID` (T12e).

## Plus tard (optionnel)

12. **LinkedIn** (ticket T18) : application sur le portail développeur LinkedIn, produits « Sign In with LinkedIn using OpenID Connect » et « Share on LinkedIn », URL de retour `https://api.fanal.issoufi.fr/accounts/callback/linkedin`.
13. **X** (ticket T24) : uniquement si tu acceptes le coût à l'usage.
14. **Google OAuth** (ticket T25) : écran de consentement et client OAuth « Application Web » dans le projet `fanal-demo`, URI de redirection `https://api.fanal.issoufi.fr/auth/google/callback` et `http://localhost:8000/auth/google/callback` ; étapes dans `docs/deployment.md` (« Sign-in with Google »).
15. **npm** (ticket T26b) : compte gratuit sur npmjs.com avec la double authentification, puis une organisation `fanal` (offre gratuite, paquets publics) pour le scope `@fanal`. Aucun jeton à créer : le workflow de release publie par la publication de confiance de npm (OIDC), à configurer sur chaque paquet au T26b, qui en écrit les étapes dans `docs/ci.md` (« npm packages »).
