# Lancer l'agent

## Première session

Dans le dossier `fanal` (kit extrait, CLAUDE.md à la racine) :

```
claude
```

Puis colle ce message :

```
Tu travailles sur Fanal. Lis CLAUDE.md, puis docs/architecture.md, docs/backlog.md et docs/maquettes/README.md.

Ensuite, traite le ticket T01 uniquement :
1. Propose ton plan (fichiers, dépendances, commandes) et attends mon accord.
2. Réalise le ticket, tests compris.
3. Vérifie lint, typecheck et tests.
4. Coche les critères dans docs/backlog.md, passe T01 à « fait » et fais un commit local.
5. Résume ce qui est fait en quelques lignes.

Ne crée pas de dépôt distant et ne lance aucune commande cloud sans me demander.
```

## Sessions suivantes

Un ticket par session. Fais `/clear` entre deux tickets, puis :

```
Lis CLAUDE.md et docs/backlog.md. Prends le premier ticket au statut « à faire », lis les maquettes et sections d'architecture qu'il cite, propose ton plan et attends mon accord.
```

Si tu veux qu'il enchaîne sans attendre ta validation du plan :

```
Prends le premier ticket « à faire » et réalise le de bout en bout sans attendre de validation du plan. Arrête toi à la fin du ticket.
```

## Conseils

- Modèle : Sonnet pour les tickets courants (T01, T04, T08, T09, T14, T22), Opus pour les parties délicates (T03, T07, T13, T15, T17).
- Si la session s'arrête en plein ticket (limite atteinte), relance avec : « Reprends le ticket en cours : regarde git status et le backlog, termine ce qui manque. »
- Après chaque ticket qui touche un écran, ouvre l'app et compare toi même avec la maquette avant de passer au suivant.
- Si un ticket dérape, `git reset --hard` sur le dernier commit et relance avec un plan plus petit.
- Quand l'agent propose de créer le dépôt GitHub ou de déployer, vérifie que `docs/setup-comptes.md` est fait pour l'étape concernée.
