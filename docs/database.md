# Database

Postgres 16: a Docker container on a developer's machine (`docker compose up -d db`) and in the CI, Neon online. The API reaches it through `DATABASE_URL`, an SQLAlchemy URL with the psycopg driver (`postgresql+psycopg://…`). The [architecture](architecture.md#database) gives the role of each table.

| What                                                 | Where                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------------- |
| Tables (SQLAlchemy models)                           | `apps/api/src/fanal/adapters/database/models/`                    |
| Shared columns, naming convention, enumerations      | `apps/api/src/fanal/adapters/database/base.py`                    |
| Statuses, roles, networks and the post state machine | `apps/api/src/fanal/domain/`                                      |
| Migrations (Alembic)                                 | `apps/api/migrations/versions/`, set up by `apps/api/alembic.ini` |

## Schema rules

- **Keys**: UUIDs, drawn by the API (`uuid4`) so that a row has its id before it is saved, or by Postgres (`gen_random_uuid()`) for a row inserted in SQL.
- **Times**: `timestamptz`, in UTC. `created_at` comes from Postgres; `updated_at` changes on every update made through the models.
- **Workspaces**: every business table carries an indexed `workspace_id`, and deleting a workspace deletes its rows. Only `workspaces`, `users`, `refresh_tokens`, `password_resets`, `account_deletion_proofs` and `auth_attempts` have none, since a user may belong to several workspaces; a job outside any workspace, such as a password reset e-mail or the deletion of the files of a deleted workspace, leaves it empty.
- **Enumerations**: a column of a domain enumeration (`PostStatus`, `Role`, `Network`…) stores its value as text, with a `CHECK` constraint on the allowed values, rather than a Postgres enum type. Adding a value then takes a migration that replaces the constraint, and widens the column for a longer value: it runs inside a transaction, unlike `ALTER TYPE … ADD VALUE`.
- **Foreign keys**: each one has an index, its own or one that starts with it, such as a unique constraint (a test checks it). Deleting a user keeps their posts, submissions and reviews, whose author becomes empty, and `posts.time_zone` then keeps the zone of a daily post ([Account deletion](account-deletion.md)).
- **Names**: constraints and indexes follow the convention of `base.py` (`pk_posts`, `fk_posts_author_id_users`, `uq_users_email`, `ck_posts_post_status`, `ix_posts_author_id`), so that a migration can name the one it changes.
- **E-mail addresses** are stored in lowercase, which a `CHECK` constraint enforces: the unique constraint then ignores the case.
- **Positions** of thread messages and media count from 1 and are unique per post, checked at the end of the transaction, so that reordering can swap two of them.
- **Publishing**: the id of a post target is the idempotency key of its publishing ([Queue of jobs](queue.md)).

## Post statuses

A post moves between statuses only through the actions of `fanal/domain/posts.py`, which refuses any other:

| Status              | Action                                      | Next status         |
| ------------------- | ------------------------------------------- | ------------------- |
| `draft`             | `submit` (editor whose posts need a review) | `pending_review`    |
| `draft`             | `schedule`                                  | `scheduled`         |
| `pending_review`    | `approve` (admin)                           | `scheduled`         |
| `pending_review`    | `request_changes` (admin)                   | `changes_requested` |
| `changes_requested` | `submit`                                    | `pending_review`    |
| `scheduled`         | `unschedule`                                | `draft`             |
| `scheduled`         | `publish` (dispatcher)                      | `published`         |
| `scheduled`         | `fail` (dispatcher, after the last try)     | `failed`            |
| `failed`            | `retry`                                     | `scheduled`         |

A published post is final. Who may take each action is checked by the use cases, from T09 on.

## Migrations

Run from `apps/api`, with `DATABASE_URL` in `apps/api/.env` or the environment:

| Command                                                 | Purpose                                                    |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| `uv run alembic upgrade head`                           | Apply the pending migrations                               |
| `uv run alembic revision --autogenerate -m "Add the …"` | Write a migration from what the models changed             |
| `uv run alembic downgrade -1`                           | Undo the last migration                                    |
| `uv run alembic check`                                  | Fail when the models hold a change that no migration makes |
| `uv run alembic upgrade head --sql`                     | Print the SQL of the migrations without running it         |

- One migration per change of the schema. Never change a migration once merged: write a new one.
- Read a generated migration before committing it. Autogenerate misses some changes, such as the values of an enumeration (its `CHECK` constraint) or a server default: write those by hand. `test_builds_the_schema_of_the_models` compares the migrated schema with the models, checks included, and fails on what was missed.
- Migration files start with their date, then a random revision id: `2026_12_03_7822c43bc24a_create_the_tables_of_fanal.py`.
- The CI applies the migrations to its database, then runs `alembic check`.
- The API image holds no migration: the deployment workflow runs them on Neon before each new version of the API ([Deployment](deployment.md#workflows)).
- Each pull request runs its migrations on a copy of the data of production first, its own branch of Neon ([below](#branch-of-each-pull-request)).

### Branch of each pull request

`.github/workflows/neon-branch.yml` gives each pull request of the repository its branch of the Neon project, `pr-<number>`, through `infra/neon-branch.sh`:

- At each push, the branch copies `main` again, the branch of production, data included. The « Neon migrations » job then runs the migrations of the pull request on it, followed by `alembic check`. A migration that fails on the data of production, such as a `NOT NULL` column without a default added to a table that holds rows, fails this check before the merge, rather than the deployment after it.
- When the pull request closes, merged or not, the « Neon branch deletion » job deletes the branch.
- A branch copies the roles of its parent, passwords included. The script never prints the address of the branch: it masks it in the logs, then gives it to the migrations as `DATABASE_URL`.
- The pull requests of a fork get no secrets, so no branch.
- The free tier of Neon holds 10 branches, `main` included, so up to 9 pull requests open at once. A branch left behind by a failed deletion goes with a new run of the deletion job (Actions, the run of the closing, Re-run jobs), or by hand: `NEON_PROJECT_ID=<project> NEON_API_KEY=<key> PULL_REQUEST=<number> infra/neon-branch.sh delete`.
- « Neon migrations » must pass before a merge into `main`, with the three jobs of the CI (choice of Adam, 7 December 2026); the deletion job is not required. The address is a direct connection to the branch, not through the pooler of Neon, as Neon advises for migrations.

## Demo data

`pnpm api:seed` (`uv run fanal seed` from `apps/api`) replaces the demo workspace, Maison Lumen, in the database of `DATABASE_URL`. The code lives in `apps/api/src/fanal/adapters/database/demo/`:

| Module        | Role                                                                             |
| ------------- | -------------------------------------------------------------------------------- |
| `catalog.py`  | Content: the workspace, its members, its social accounts and its posts           |
| `planning.py` | Dates and statuses of the posts, from the time of the seed, without the database |
| `seed.py`     | `seed_demo(session, now=…)`: deletes the previous demo, then writes the new one  |

- **Content**: 4 members, 5 simulated social accounts (without tokens) and 30 posts, taken from the mockups: Camille Roux (admin), Hugo Martin (editor whose posts need a review), Paul Garnier (viewer, the only one no mockup shows) and Visiteur Démo, the shared account of the [demo session](demo.md#demo-session) (editor without review). The posts of the four weeks before are made up in their tone, so that the statistics of the mockups add up. The users have no password until sign-in comes (T07). Each target of a scheduled post gets its `publish_target` job, due at the date of the post, which the dispatcher runs once due ([Queue of jobs](queue.md)). No media or statistics yet: they come with T12 and T19.
- **Dates**: each post has a week, counted from the Monday of the week of the seed, a weekday and a time of Paris. Seeded on Thursday 3 December 2026, the "today" of the mockups (`--now 2026-12-03T08:00+01:00`), the demo shows their dates; on another day, it keeps their shape: a Saturday post stays on a Saturday, and the current week still holds today's posts. The texts of the season, such as "Bonne année 2027", stay those of December.
- **Statuses**: 4 drafts, 2 posts waiting for a review and 1 failed post (published on Facebook, refused by X) whatever the day; a planned post is published once its time has passed, and scheduled before. The posts of Hugo out of the drafts carry his submission, then the approval of Camille a day after their creation; the two that wait carry his submission, at their last change, for the history of the Review mockup. A draft keeps its accounts as pending targets.
- **Figures**: each published target gets the figures of the Simulator for each day from its publication to the day before the seed, as the daily collection would have kept them ([Statistics](stats.md#demo-data)).
- **Replacing**: the rows have fixed ids (UUID version 5 from the keys of the catalog), so that a link to a demo post works after a reset. In the transaction of the caller, the seed deletes the demo workspace, whose rows go with it, and the demo users, by id or by e-mail address: the demo owns the addresses `@maisonlumen.fr` it uses. Nothing else in the database changes. Each night, `POST /internal/demo-reset` runs the same function ([Demo](demo.md#nightly-reset)).

## Database tests

The tests marked `database` (`apps/api/tests/adapters/database/`) run on the Postgres server of `DATABASE_URL`, without touching its database: they create their own next to it, such as `fanal_test_migrations`, and drop them at the end.

- On a developer's machine, they need the database: `docker compose up -d db`, and `DATABASE_URL` in `apps/api/.env` (copied from `.env.example`). Without it, they are skipped. To skip them on purpose: `uv run pytest -m "not database"`.
- In the CI, a missing `DATABASE_URL` fails them instead.
- The user journeys of the web app use a database of their own on the same server, `fanal_e2e`, which `uv run fanal recreate-database` empties before each run ([Tests](testing.md#writing-user-journeys)). The command drops only a database whose name ends with `_e2e`.
- The `session` fixture opens an ORM session inside a transaction that is rolled back after the test: a test sees only its own rows.
- The `migrated_engine` fixture reaches the database built by the migrations, as production is; `models_engine` one built from the models alone, to compare with.
