# Lancer l'agent

Les tickets sont les issues GitHub de `AIssoufi/fanal`. Une session maître les distribue ; chaque ticket a sa propre session, son worktree et sa branche `issue-<numéro>`.

## Session maître

Dans la copie principale du dépôt, sur `main` :

```
claude
```

Puis `/repo-master`. Le maître lance une session par ticket prêt, c'est-à-dire une issue ouverte sans les étiquettes `needs-owner`, `needs-designer` ni `blocked`, avec la seule consigne « Traite le ticket issue-135. ». Il valide le plan de chaque session (`CLAUDE.md`, « Validation des plans par la session maître »), te transmet ce qui revient à toi et range les worktrees fusionnés.

## Un ticket sans maître

```
Traite le ticket issue-135.
```

La session propose son plan et attend ton accord. Pour qu'elle enchaîne sans attendre, ajoute : « sans attendre de validation du plan ».

## Nouveau ticket

Une issue en français : le contexte, les prérequis, puis les critères en cases à cocher. Étiquette `needs-owner` tant qu'il attend ton accord ou un compte en ligne, `needs-designer` tant qu'il attend une maquette : le maître ne le lance qu'une fois l'étiquette retirée.

## Conseils

- Si une session s'arrête en plein ticket, relance-la dans son worktree : « Reprends le ticket issue-135 : regarde git status et la pull request, termine ce qui manque. »
- Après chaque ticket qui touche un écran, ouvre l'app et compare toi-même avec la maquette.
- Quand une session propose de déployer ou d'agir sur un compte en ligne, vérifie que `docs/online-accounts.md` est fait pour l'étape concernée.
