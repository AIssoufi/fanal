---
name: design-deviations
description: Says which design choices made while coding Fanal are deviations - a value taken to the nearest token, an interface text absent from the mockups, a state, a width or a behavior nobody drew - and opens each one, at the moment it is made, as a GitHub issue labelled deviation with the global ticket-deviations skill, so the designer settles it on GitHub. Use this skill whenever you plan, code or review a screen, a component, a style, an e-mail or an interface text of Fanal, and before opening its pull request, even if the ticket does not mention the mockups.
---

# Design deviations

The design of Fanal is three references: the mockups (`docs/maquettes/*.dc.html`), `docs/design-system/tokens.json`, and the « Règles de conception » at the end of `docs/design-system/README.md`, which prime over an older mockup. The code reproduces them; a session changes them only to apply a designer's decision or copy a design package, citing its issue (`CLAUDE.md`, « Interdits »). When they leave a point open, or when the code cannot follow them, the choice made while coding is a deviation (« écart »). The designer must see it to settle it: a choice that nobody wrote down is found weeks later, after other screens have copied it.

Each deviation is a GitHub issue labelled `deviation` and `needs-designer`, a sub-issue of the ticket, opened with the global `ticket-deviations` skill: it says how to open, follow and apply an écart. This skill only says what counts as a design écart in Fanal and what its issue holds. The designer's guide is `docs/deviations/README.md`.

## What is a design deviation

One écart for each choice that the references do not settle:

- a screen, a state or a width that no mockup draws: an empty state, an error, a phone layout of a screen drawn for the desktop only;
- a value of a mockup that has no token, taken to the nearest token (a padding of 14 × 16 px becomes `space[4]`);
- an interface text absent from the mockups and from `docs/maquettes/textes.md`, or changed from them;
- code that differs from a mockup: because a design rule asks for it, because a decision of `docs/maquettes/decisions-6-decembre.md` or of a closed `deviation` issue says so, or because the API or the kit cannot do what is drawn;
- a design rule that is unclear for the case at hand, whatever the code does.

Not a deviation: a mockup reproduced as drawn, a value that `tokens.json` holds, a constant that the conventions name (border widths, focus ring, dialog width), a point that a past decision already settles, and anything that does not show on the screen (names, files, tests).

Before opening one, read the past decisions on the same subject: `docs/maquettes/decisions-6-decembre.md`, which stays valid, and the closed écarts (`gh issue list --label deviation --state all --search "<screen or subject>"`).

## When

- While planning a ticket, name the deviations you expect in the plan.
- While coding, open the écart when you make the choice, not at the end of the ticket: by then the reason is lost. Then keep going: never wait for the answer.
- Before the pull request, read the diff of the branch once more for a value, a text or a layout that no mockup gives, and check that each one has its écart.

## The issue

Open it with `~/.claude/skills/ticket-deviations/scripts/deviations.pl add issue-<number>`, in French like the mockups:

- `Titre`: the screen or the component, then the point (« Fil X, contour du message trop long »).
- `Pour : designer`, unless only Adam can settle it (an account, a secret, a product decision): `Pour : propriétaire`.
- `Bloquant : non` for a design choice: the code can merge with it and change later.
- `Constat`: what the mockup draws, with its value, or « Aucun … dessiné », quoting the mockup and the rule with absolute links (`https://github.com/AIssoufi/fanal/blob/main/docs/maquettes/Thread.dc.html`); the screens concerned when the same choice repeats on several of them: one écart lists them all.
- `Choix provisoire`: what the code does, with the names of the tokens, and the file on the branch (`https://github.com/AIssoufi/fanal/blob/issue-<number>/…`).
- `Question`: the one point the designer must settle.

The écart of a row that T27a once wrote in a file:

```sh
~/.claude/skills/ticket-deviations/scripts/deviations.pl add issue-135 <<'EOF'
Titre : Fil X, contour du message trop long
Bloquant : non
Pour : designer
Constat : la maquette Thread dessine le contour du message trop long en `#E3A58C` (`danger-border`). La règle « Danger » de docs/design-system/README.md réserve `danger-strong` aux contours de champ en erreur, et `danger-border` aux boutons et encadrés.
Choix provisoire : contour `danger-strong`, comme les autres champs en erreur.
Question : garder `danger-strong` et corriger la maquette, ou revenir à `danger-border` ?
EOF
```

Never write a part of `docs/maquettes/decisions-6-decembre.md`: it is an archive of the écarts and decisions before December 9, 2026. Never copy the `TICKETS.md` of a design package into the repository either: each of its tickets becomes an issue directly.

## Pull request and summary

- The body of the pull request lists the écarts of the ticket (`deviations.pl list issue-<number>`) with their links, or says it opened none, and closes those it applies (`Closes #<écart>`).
- The summary of the ticket for Adam names them too.

## The check of the mockups

`python3 docs/maquettes/check_tokens.py` checks that every mockup uses only the colors, text sizes, spacings and radii of `tokens.json`; it needs no dependency. The Web job of the CI runs it on every pull request, so a mockup or a token change that breaks it blocks the merge. If it fails on a mockup or a token delivered by the design, open an écart for the designer that gives the values it reports: never change a mockup or `tokens.json` to make it pass.
