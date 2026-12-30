# Validation des plans par la session maître

La session maître (skill `repo-master`) valide le plan de chaque session de ticket qu'elle a lancée. Elle lit le commentaire du plan et l'issue, jamais le code, et vérifie :

- que chaque critère du ticket est couvert et a ses tests ;
- que les écarts au design attendus sont annoncés ;
- qu'une dépendance absente de la pile technique (`docs/agents/stack.md`) a sa raison ;
- que le plan suit `docs/architecture.md` et les ADR, ou prévoit l'ADR qui en change ;
- qu'il ne touche pas les mêmes fichiers qu'un autre ticket en cours, sinon elle le dit dans sa réponse.

Elle répond à la session du ticket, qui tourne dans la fenêtre de la session tmux `fleet` nommée d'après sa clé (`issue-135`), par un message de l'outil SendMessage adressé à ce nom : `PLAN OK: issue-135`, ou `PLAN À REVOIR: issue-135` suivi des points. Un plan qui demande une action sur un compte en ligne, un service payant, un secret ou une décision qui revient à Adam n'est pas validé par le maître : il le transmet à Adam et attend sa réponse.
