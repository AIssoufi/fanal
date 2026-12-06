# ADR 0004 : File de tâches dans Postgres réveillée par Cloud Scheduler

Statut : accepté, 3 décembre 2026. Cadence remplacée par l'ADR 0009 : le répartiteur est réveillé à l'heure de chaque tâche.

## Contexte

Les publications doivent partir à l'heure prévue, avec nouvelles tentatives, sans service supplémentaire ni serveur allumé en permanence.

## Décision

Table `jobs` dans Postgres, prise des tâches avec `SELECT … FOR UPDATE SKIP LOCKED`. Cloud Scheduler appelle `POST /internal/dispatch` chaque minute avec un jeton OIDC. Nouvelles tentatives à 1, 5 puis 15 minutes, échec après 5 essais. Clé d'idempotence par cible.

## Conséquences

Précision à la minute, suffisante ici. Cloud Scheduler livre au moins une fois : l'idempotence est obligatoire. Aucun Redis ni broker à payer ou à surveiller.
