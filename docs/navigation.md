# Navigation

The pages of a signed-in user share one layout (`apps/web/src/components/AppLayout/`): the navigation that fits the screen, and the page of the current route in the main landmark. The three navigations share the name « Navigation principale », and the media queries of `styles/media.ts` show one at a time.

| Screen                      | Navigation                                                                                             | Mockup       |
| --------------------------- | ------------------------------------------------------------------------------------------------------ | ------------ |
| Desktop, from 1200 px       | The sidebar, with the user, the workspace, the number of drafts and, for an admin, the posts to review | Sidebar      |
| Tablet, from 768 to 1199 px | The rail                                                                                               | TabletRail   |
| Phone, below 768 px         | The tab bar: « Accueil », « Calendrier », the button to a new post, « Stats » and « Menu »             | MobileTabBar |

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
