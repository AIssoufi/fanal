# Statistics

The Stats screen shows what the readers did with the published posts: impressions, interactions and their rate, over 7, 30 or 90 days. A daily task asks the network of each published post for its figures of the day before, and keeps them in the `stats_daily` table; `GET /stats` will read them (T19b).

## Daily collection

Cloud Scheduler calls `POST /internal/collect-stats` each morning, once the day before is over in UTC, and a developer runs `uv run fanal collect-stats` from `apps/api`.

- **Which day**: the day before the run, in UTC, the last full day; `?day=2026-12-02` on the route, or `--day 2026-12-02` on the command, collects another one, such as a day a run missed.
- **Which posts**: each target published on its network (`published`, with an id on the network) during that day or the 89 days before it, 90 days in all, the longest period of the Stats screen, in every workspace (`domain/stats.py`). An older post is no longer followed.
- **What**: the connector of the network gives the impressions (times the post was shown) and the interactions (reactions, comments and shares) of the post on that day (`StatsSource.fetch_stats`), which one transaction keeps, one row per target and day. Collecting a day again replaces its figures.
- **A network that gives nothing**: the other targets are kept, the run answers 200 and counts it in `failed`, and the command exits with 1; collecting that day again asks again.
- **Answer**: `{"day": "2026-12-04", "collected": 37, "failed": 0}`. Like every `/internal` route, it stays out of the OpenAPI document and lets in Cloud Scheduler and the holder of `INTERNAL_SECRET` only ([Queue of jobs](queue.md#route)).

The code lives in `apps/api/src/fanal/application/stats/` (`collect_stats.py`, the ports in `ports.py`) and `adapters/database/repositories/stats.py`.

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
