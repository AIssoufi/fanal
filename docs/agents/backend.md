# Conventions back

- Le domaine ne connaît ni FastAPI ni SQLAlchemy. Les cas d'usage reçoivent leurs dépendances (dépôts, horloge, publisher) par interface.
- Erreurs au format problem details (RFC 9457), `application/problem+json`.
- Clés primaires UUID, dates en `timestamptz` stockées en UTC.
- Toute table métier porte `workspace_id` ; tout dépôt filtre sur l'espace de l'utilisateur connecté. Un test d'isolation par ressource.
- Chaque route a un `summary`, une description, des exemples et ses réponses d'erreur documentées (Swagger sur `/docs`). Routes `/internal` masquées.
- Une migration Alembic par changement de schéma, jamais de modification d'une migration déjà fusionnée.
- Tests de la base (marqueur `database`) : `docker compose up -d db` et `DATABASE_URL` dans `apps/api/.env`, sinon sautés en local ; obligatoires en CI.
- Après tout changement de route ou de schéma de l'API, lancer `pnpm api:types` et commiter les deux fichiers : `pnpm api:types:check` avant le push, pytest et la CI échouent sinon.
