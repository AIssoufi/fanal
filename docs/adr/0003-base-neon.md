# ADR 0003 : Postgres chez Neon

Statut : accepté, 3 décembre 2026

## Contexte

Il faut une base gratuite qui ne se met pas en pause durablement et qui permet une base par pull request.

## Décision

Postgres 16 chez Neon (offre gratuite, région Francfort). Branche Neon créée par la CI pour chaque PR. Conteneur Postgres en local et pour les tests.

## Conséquences

Premier appel plus lent après 5 minutes sans activité. Limite de 1 Go et de 100 heures de calcul par mois, largement suffisante pour une démo. Supabase écarté car son offre gratuite met le projet en pause après une semaine sans activité.
