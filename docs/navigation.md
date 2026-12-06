# Navigation

The pages of a signed-in user share one layout (`apps/web/src/components/AppLayout/`): the navigation that fits the screen, and the page of the current route in the main landmark. The three navigations share the name « Navigation principale », and the media queries of `styles/media.ts` show one at a time.

| Screen                      | Navigation                                                                                                                                                                                             | Mockup       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| Desktop, from 1200 px       | The sidebar, with the user, the workspace, the number of drafts and, for an admin, the posts to review                                                                                                 | Sidebar      |
| Tablet, from 768 to 1199 px | The rail: « Accueil », « Calendrier », « Brouillons », « À valider » for an admin, « Stats » and « Comptes », between the button to a new post and the initials of the user, which lead to the profile | TabletRail   |
| Phone, below 768 px         | The tab bar: « Accueil », « Calendrier », the button to a new post, « Stats » and « Menu »                                                                                                             | MobileTabBar |

The posts to review are an entry of the admins only: « Publications à valider » in the sidebar and the phone menu, « À valider » in the rail, the title of their card on the TabletHome mockup. A link that shows the initials of the user alone, in the rail and on the dashboard of a phone, is named by a text out of sight (« Mon profil, Camille Roux », « Menu et profil ») rather than by `aria-label`, which would hide the initials it shows (WCAG 2.5.3, label in name).

The editor of a user who may write posts goes without the tab bar, which would cover its own bar on a phone; a viewer keeps it, to leave the access denied page of `/publier`.

## Phone menu

The « Menu » tab leads to `/menu` (`AppLayout/MenuPage/`), from the MobileMenu mockup:

- **Profile card**: the initials, the name of the user and « Maison Lumen · Administrateur », the workspace and the role, on the dark color of the navigation, as a link to `/profil`. The role takes the labels of the team (`constants/roles.ts`): the API knows no gender, so the « Administratrice » of the mockup reads « Administrateur ».
- **« Autres sections »**, a navigation landmark:
  - « Brouillons », to `/brouillons`, with the number of drafts that the sidebar shows (`useDraftCount`);
  - « Comptes et équipe », to `/comptes`, with a badge « 1 alerte », « 2 alertes », for the accounts that expired or expire within 7 days, the rule of the dashboard and of the Accounts screen; no badge without any, nor while `GET /accounts` has not answered or failed;
  - « Publications à valider », to `/validation`, for an admin only, with the number of posts to review (`usePendingReviewCount`);
  - « Réglages et notifications », to `/profil`.
- **« Se déconnecter »**, which signs out as the profile does (`useLogOut`), in the same danger colors.
- **« Fanal 0.1.0 · Démo technique »**: the version of the web app, read from its `package.json`, which release-please keeps up to date.

Each number is part of the name of its link (« Brouillons 4 »), so that a screen reader reads it with the section. Without a session, the card is left out and the sections show without numbers.

Visiteur Démo, the shared account of the demo, reads the menu of the MobileDemo mockup ([Demo](demo.md#web-app)): under the card, the box « Démo partagée » (`Callout` of `@fanal/ui`, `info` tone); then the same sections; then « Créer mon compte », which leaves the demo for the sign-up page, and « Quitter la démo » in place of « Se déconnecter ».

## Legal pages

`/mentions-legales` and `/confidentialite` (`apps/web/src/features/legal/`) follow the LegalNotice, Privacy and MobileLegal mockups. They open with or without a session, in a layout of their own (`LegalLayout/`): a white top bar with the logo, which leads to the sign-in, and « Se connecter », above the page. A member whose session is open in the tab, as when they come from their profile, reads « Retour à l’application » instead, and both lead to the dashboard (`/`); after a reload, or in a new tab, the page does not restore the session of the cookie and shows « Se connecter ». From a tablet, the contents « Sur cette page » stay in sight beside a white article of 720 px at most; a phone shows the article alone, on white. Each heading carries the anchor that the contents link to (`#editeur`, `#conditions`…), and the foot of the article links to the other page. Under 480 px, the rows of the tables stack their term above what it says.

The texts are data (`constants/documents.ts`); every text that Adam has yet to write sits in `constants/placeholders.ts` and shows as it is, highlighted: « [À COMPLÉTER PAR ADAM] » or « [ADRESSE À COMPLÉTER PAR ADAM] ».

The links to them (`components/LegalLinks/`, a navigation landmark « Informations légales ») close the sign-in, the sign-up and the page of an invitation (under the card), the profile (« Politique de confidentialité » in full) and the phone menu, above the version. The terms checkbox of the sign-up and of an invitation links « conditions d’utilisation » to `/mentions-legales#conditions` and « politique de confidentialité » to `/confidentialite`, each in a new tab, so that the form keeps what was typed: their names end with « (nouvel onglet) » (`TermsLabel/NewTabLink/`), while the checkbox keeps the sentence alone as its name.
