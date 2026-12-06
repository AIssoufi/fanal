# Statistics

The Stats screen shows what the readers did with the published posts: impressions, interactions and their rate, over 7, 30 or 90 days. A daily task asks the network of each published post for its figures of the day before, and keeps them in the `stats_daily` table; `GET /stats` adds them up for the screen.

## Daily collection

Cloud Scheduler calls `POST /internal/collect-stats` each morning, once the day before is over in UTC, and a developer runs `uv run fanal collect-stats` from `apps/api`.

- **Which day**: the day before the run, in UTC, the last full day; `?day=2026-12-02` on the route, or `--day 2026-12-02` on the command, collects another one, such as a day a run missed.
- **Which posts**: each target published on its network (`published`, with an id on the network) during that day or the 89 days before it, 90 days in all, the longest period of the Stats screen, in every workspace (`domain/stats.py`). An older post is no longer followed.
- **What**: the connector of the network gives the impressions (times the post was shown) and the interactions (reactions, comments and shares) of the post on that day (`StatsSource.fetch_stats`), which one transaction keeps, one row per target and day. Collecting a day again replaces its figures.
- **A network that gives nothing**: the other targets are kept, the run answers 200 and counts it in `failed`, and the command exits with 1; collecting that day again asks again.
- **Answer**: `{"day": "2026-12-04", "collected": 37, "failed": 0}`. Like every `/internal` route, it stays out of the OpenAPI document and lets in Cloud Scheduler and the holder of `INTERNAL_SECRET` only ([Queue of jobs](queue.md#route)).

The code lives in `apps/api/src/fanal/application/stats/` (`collect_stats.py`, the ports in `ports.py`) and `adapters/database/repositories/stats.py`.

## Reading

`GET /stats?period=30d` returns the statistics of the workspace of the signed-in user, which every member reads, viewers included (`application/stats/read_stats.py`, the sums in `domain/stats.py`).

- **Period**: `7d`, `30d` (by default) or `90d`, which ends on the last day collected, the day before in UTC: on Thursday, December 3, 2026, `30d` runs from November 3 to December 2 (`start` and `end` of the answer). The figures of the day come the next morning.
- **Key figures**: `posts` counts the posts published during the period, one per account (a post sent to three accounts counts three times), and `accounts` the social accounts of the workspace, disconnected ones aside (« sur 5 comptes »). `impressions` and `interactions` add up the figures of the days of the period, whenever their post was published. The screen computes the rate, interactions ÷ impressions, as the mockup writes it.
- **Chart**: `chart` holds the interactions bar by bar, oldest first, one per day over 7 days (`granularity: "day"`), one per week from Monday to Sunday otherwise (`"week"`), the first and the last cut to the period: 7 bars, 5 over 30 days, 14 over 90 days.
- **Most engaging posts**: `top_posts` lists the three targets with the most interactions over the period, then the most impressions, with the title, the text, the network and the publication time of their post.
- **By network**: `networks` gives one row per network of the accounts, or that published or has figures in the period, in the order of the networks of the app, Facebook, LinkedIn, YouTube, TikTok, X: posts, impressions and interactions. The screen puts them in the order of the mockup.

Each read runs four queries on the workspace alone (`SqlStatsReader`): its accounts, its figures between the two days, its posts published in the period, then the posts of the top three.

## Screen

`/statistiques` shows the Stats mockup (`apps/web/src/features/stats/`): the route reads the period of the address before the page shows, and a press on « 7 jours » or « 3 mois » keeps the figures on screen, dimmed, until the API answers. The period lives in the address, `?periode=7j`, `30j` or `90j` (`router/utils/stats.ts`), 30 days without it or with an unknown value: it stays on a reload or a shared link, and a press replaces the address without a new step of the history.

- **Key figures**: the posts with « sur 5 comptes », the impressions, the interactions, and the rate, interactions ÷ impressions with one figure after the comma (« 4,4 % », « 0 % » without impression).
- **Chart**: one bar per day (« ven. ») or per week, numbered as in ISO 8601 (« Sem. 45 » over 30 days, « S38 » over 3 months), the last one in the accent and the others in the accent at 30 %, the light green of the mockup. Assistive technologies read it as one image, named by its summary: « Interactions par semaine sur les 30 derniers jours, de 380 à 510. »
- **Most engaging posts**: the title of the post, or its text without title, its network and its day in the time zone of the user (« LinkedIn · 1er déc. »), and its interactions.
- **By network**: in the order of the mockup, Facebook, LinkedIn, X, YouTube, TikTok, then any other network.
- **On a phone**: the layout of the MobileStats mockup, in CSS only, as the rest of the app: « Données de démonstration » under the title, the periods on the whole width, the key figures two by two without their hint, a smaller chart without values, with its first and last labels, no most engaging posts, and a list of the networks with their interactions and rate in place of the table. From a tablet (768 px), the layout of the Stats mockup.

The mocks answer the figures of the Stats mockup over a period that ends on Wednesday, December 2, 2026 (`apps/web/src/mocks/stats/`).

## Simulator

Until the real connectors, the Simulator gives the figures (`adapters/publishers/simulator_stats.py`): credible, and always the same for a post on a day, since they derive from its id on the network.

| Network  | Impressions on the first day | Interaction rate |
| -------- | ---------------------------- | ---------------- |
| Facebook | 440                          | 3.9 %            |
| LinkedIn | 480                          | 5.2 %            |
| YouTube  | 920                          | 3.3 %            |
| TikTok   | 370                          | 6.6 %            |
| X        | 215                          | 3.1 %            |

A post reaches half as many readers every two days, and none before its publication. A hash of its id moves its reach (from 0.7 to 1.3 times) and its rate (from 0.8 to 1.2 times), and a hash of its id and of the day moves each day (from 0.85 to 1.15 times), so that two posts differ. The values follow the shares of the Stats mockup between the networks.

## Demo data

The seed gives each published target of the demo the figures of the Simulator for each day from its publication to the day before the seed, as the daily collection would have kept them ([Database](database.md#demo-data)). Seeded on 3 December 2026, the demo holds 532 rows: about 48,500 impressions and 2,100 interactions over 30 days, close to the 52,400 and 2,310 of the Stats mockup.
