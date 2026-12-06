# ADR 0009 : Répartiteur réveillé à l'heure de chaque tâche, plus un passage de secours

Statut : accepté, 6 décembre 2026. Remplace la cadence de l'ADR 0004 (« chaque minute »).

## Contexte

L'ADR 0004 fait appeler `POST /internal/dispatch` par Cloud Scheduler chaque minute. Chaque passage interroge la base, et Neon ne suspend son calcul qu'après 5 minutes sans activité, un délai fixe dans l'offre gratuite : la base resterait éveillée en permanence, soit 720 heures par mois, 180 CU-heures au plus petit calcul (0,25 CU). L'offre gratuite de Neon en donne 100 par projet et par mois : la base serait coupée vers le 17 de chaque mois.

## Décision

- Le répartiteur n'est plus réveillé à intervalle fixe, mais à l'heure de chaque tâche : quand une tâche entre dans la file, l'API demande à Cloud Tasks un appel de `POST /internal/dispatch` à son heure, avec le jeton OIDC du compte de service de Cloud Scheduler. Une seule tâche Cloud Tasks par minute due, nommée d'après cette minute, pour que les doublons soient écartés. Ticket T05d.
- La tâche Cloud Scheduler du répartiteur reste, en passage de secours : toutes les 15 minutes au T05c, en attendant le T05d, puis toutes les heures.
- La file reste dans Postgres (ADR 0004) : Cloud Tasks ne fait que réveiller le répartiteur, sans rien porter des tâches.

## Conséquences

Jusqu'au T05d, une publication programmée ou un e-mail peut attendre jusqu'à 15 minutes ; la base reste éveillée environ un tiers du temps, 60 CU-heures par mois. Après le T05d, les publications repartent à la minute, et la base ne s'éveille que pour les tâches, les visites et le passage horaire, de l'ordre de 15 CU-heures par mois.

Cloud Tasks est gratuit jusqu'à un million d'opérations par mois et par compte de facturation. Le compte de service de l'API doit pouvoir créer des tâches (`roles/cloudtasks.enqueuer`) et agir en tant que compte de Cloud Scheduler pour signer leurs jetons. Si l'appel à Cloud Tasks échoue, la tâche reste dans la file : le passage de secours la prend.
