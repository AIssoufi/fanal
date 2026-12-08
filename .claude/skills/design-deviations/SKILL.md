---
name: design-deviations
description: Records in docs/maquettes/ecarts.md every design choice made while coding Fanal that the mockups lack or contradict - a value taken to the nearest token, an interface text absent from the mockups, a state, a width or a behavior nobody drew - at the moment it is made, so the design can settle each one. Use this skill whenever you plan, code or review a screen, a component, a style, an e-mail or an interface text of Fanal, and before opening its pull request, even if the ticket does not mention the mockups.
---

# Design deviations

The design of Fanal is three references: the mockups (`docs/maquettes/*.dc.html`), `docs/design-system/tokens.json`, and the « Règles de conception » at the end of `docs/design-system/README.md`, which prime over an older mockup. The code reproduces them and never changes them (`CLAUDE.md`, « Interdits »). When they leave a point open, or when the code cannot follow them, the choice made while coding is a deviation. The design must see it to settle it: it redraws the mockup, or asks for another code in a ticket. A choice that nobody wrote down is found weeks later, after other screens have copied it.

## What is a deviation

One row for each choice that the references do not settle:

- a screen, a state or a width that no mockup draws: an empty state, an error, a phone layout of a screen drawn for the desktop only;
- a value of a mockup that has no token, taken to the nearest token (a padding of 14 × 16 px becomes `space[4]`);
- an interface text absent from the mockups and from `docs/maquettes/textes.md`, or changed from them;
- code that differs from a mockup: because a design rule asks for it, because a decision document of `docs/maquettes/` says so, or because the API or the kit cannot do what is drawn;
- a design rule that is unclear for the case at hand, whatever the code does: write what was coded, and « à trancher » in the reason.

Not a deviation: a mockup reproduced as drawn, a value that `tokens.json` holds, a constant that the conventions name (border widths, focus ring, dialog width), and anything that does not show on the screen (names, files, tests).

## When

- While planning a ticket, name the deviations you expect in the plan.
- While coding, add the row when you make the choice, not at the end of the ticket: by then the reason is lost.
- Before the pull request, read the diff of the branch once more for a value, a text or a layout that no mockup gives, and check that each one has its row.

## The row

`docs/maquettes/ecarts.md` holds one table, in French like the mockups:

| Column   | What it holds                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Date     | The day of the choice, written out: `6 décembre 2026`                                                                           |
| Écran    | The screen or the component, then the mockups it concerns in parentheses                                                        |
| Maquette | What the mockup draws, with its value, or « Aucun … dessiné »                                                                   |
| Codé     | What the code does, with the names of the tokens                                                                                |
| Raison   | The ticket first (`T27a.`), then why: the rule, the decision, the limit of the API or the nearest token; « à trancher » if open |

A row of T27a, before the design settled it:

```markdown
| 6 décembre 2026 | Fil X, message trop long (Thread) | Contour `#E3A58C` (`danger-border`) | Contour `danger-strong` | T27a. La règle « Danger » réserve `danger-strong` aux contours de champ en erreur, et `danger-border` aux boutons et encadrés. |
```

- Add rows at the end of the table, one per choice: a choice repeated on several screens is one row that lists them.
- Never delete or rewrite a row, even one of an earlier ticket: only the design empties the table, when it settles the rows. Its decisions go in a document of `docs/maquettes/` and in the tickets that apply them, and it updates the line « Dernier tri » under the table.

## Ticket, pull request and summary

- The table replaces the « à valider par Adam » notes of the former backlog. The tickets are GitHub issues: never write the choices in the issue.
- The body of the pull request gives the number of rows the ticket added (`Écarts notés dans docs/maquettes/ecarts.md : 3 lignes.`), or says it added none, then lists them, by screen and what was coded.
- The summary of the ticket for Adam names them too.

## The check of the mockups

`python3 docs/maquettes/check_tokens.py` checks that every mockup uses only the colors, text sizes, spacings and radii of `tokens.json`; it needs no dependency. The Web job of the CI runs it on every pull request, so a mockup or a token change that breaks it blocks the merge. If it fails on a mockup or a token delivered by the design, tell Adam which values it reports: never change a mockup or `tokens.json` to make it pass.
