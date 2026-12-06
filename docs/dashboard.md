# Dashboard

The dashboard is the home page, `/`: what the workspace has to publish today and this week, what waits for a review, and the accounts to reconnect. It has no route of its own: it reads the routes that the other screens read, `/calendar`, `/posts` and `/accounts` (`apps/web/src/features/dashboard/`).

## Header

- **Day**: the day it is on the clock of the user, in full, « Jeudi 3 décembre 2026 », or « Mardi 1er décembre 2026 ».
- **Greeting**: « Bonjour » and the first name of the signed-in user, the first word of their name; « Bonjour » alone without a name.
- **Links**: « Voir le calendrier » to `/calendrier`, and « Nouvelle publication » to `/publier`, which a viewer, who cannot write posts, does not see.

The header shows at once: the figures show once every read answered.

## Key figures

Four cards, the grid of the Stats screen (`components/FigureCards/`), two by two on a phone. Each count comes from a list the app reads anyway, so a change of a post or an account updates it with no route of its own.

| Figure                      | Count                                                                                                                | Line under it                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| « Programmées en décembre » | Posts of the current month, on the clock of the user, still to go out (`scheduled`), from `GET /calendar`            | « dont 2 aujourd’hui »: those planned today                            |
| « Brouillons »              | Drafts, and posts sent back by a review, from `GET /posts`, the list that the sidebar counts                         | « 3 avec une date prévue »: those with a planned date                  |
| « Publiées en novembre »    | Posts of the previous month published on their network, one per account as on the Stats screen, from `GET /calendar` | « sur 5 comptes »: the accounts that published them                    |
| « Comptes connectés »       | Accounts whose connection still works, expired ones aside, from `GET /accounts`                                      | « 1 à reconnecter bientôt »: those whose connection ends within 7 days |

- A line whose count is zero does not show: « dont 0 aujourd’hui » would say nothing.
- The calendar lists a post by its planned date: a post planned on the last day of a month and published, after a retry, on the first day of the next one counts in the month it was planned for.

With the mocks, the month before December 2026 has no post: « Publiées en novembre » reads 0.

## Today and this week

Both read one more period of `GET /calendar`: the seven days from midnight today, on the clock of the user, whatever the state of the posts. They show once it answered.

- **« Aujourd’hui »**: the posts planned today still to go out, the same ones as « dont 2 aujourd’hui », with their number on the right (« 2 publications programmées », « 1 publication programmée », « Aucune publication programmée »). Each one shows its time (« 12:00 »), its title, its networks and its state (« LinkedIn · Programmée »), and « Modifier », which opens it in the editor, for a user who may write posts.
- **« Cette semaine »**: every post of the seven days, drafts with a date included, the earliest first: the box of its day (« jeu. 3 »), its title on one line, its time and networks (« 12 h 00 · LinkedIn »), and the pill of its state (« Programmée », « Brouillon », « À valider »…). « Tout le calendrier » leads to `/calendrier`; a week without a post says « Aucune publication cette semaine. », as the week of the calendar does.

## Posts to review, accounts and tip

The column on the right of the posts, which goes under them on a narrow screen, holds three cards, each one shown once the API answered.

- **« À valider »**, for an admin only: the posts that wait for a review, as `/validation` lists them (`GET /posts?status=pending_review`), with their number (« 2 publications », « 1 publication », « Aucune »). Each one reuses the card of `/validation`, its name one level lower: « Valider » approves it without a comment, says « Publication validée » and sends the focus to the title of the page, since the post leaves the card; « Relire » opens its Review screen. Without a post, « Tout est validé. Rien en attente. ».
- **« Comptes »**: an alert for each account that expired or expires within a week, the rule of the Accounts screen (« La connexion au compte TikTok lumen.atelier expire dans 5 jours. », « … a expiré. »), with « Reconnecter », which leads an admin to the Reconnect dialog of that account, `/comptes?reconnecter=<id>`; then the line « 4 autres comptes connectés et à jour. » (« 5 comptes connectés et à jour. » without an alert, « Aucun compte connecté. » without an account). A disconnected account is left out. It reads `GET /accounts`, as the key figures do.
- **« Conseil »**: a tip about the first weekend of the next two weeks without a scheduled post, its Saturday after today (« Aucune publication n’est prévue le week-end du 12 décembre. »), from one more period of `GET /calendar`, the 21 days from midnight today. « Une vidéo courte sur TikTok le samedi garderait le fil actif. » follows when the workspace has a connected TikTok account, « Une publication le samedi garderait le fil actif. » otherwise. The card is left out when both weekends have a post.

## Tablet and phone

The page follows the TabletHome mockup from 768 to 1199 px, and the MobileHome mockup below 768 px. It renders the same parts at every width, and media queries hide or reshape them (`styles/media.ts`, `styles/visibility.css.ts`).

| Part                     | Tablet                                                                                                                                                                                                            | Phone                                                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Header                   | The day in full; « Calendrier » alone, since the rail holds the button to a new post                                                                                                                              | « Jeudi 3 décembre », without the year; the initials of the user, a link named « Menu et profil » to `/menu` |
| Key figures              | Four on one row, shorter: « Programmées » and « en décembre », « Brouillons » and « 3 datés », « Publiées » and « en novembre », « Comptes » and « 1 à reconnecter »                                              | The first two, without their line                                                                            |
| Accounts                 | A banner per account to reconnect, under the figures: « La connexion au compte TikTok lumen.atelier expire dans 5 jours. », with « Reconnecter » and a link to `/comptes?reconnecter=<id>` for an admin           | The same banner, shorter: « TikTok : la connexion expire dans 5 jours. »                                     |
| « Aujourd’hui »          | Two posts per row, with their networks only, without their number nor « Modifier »                                                                                                                                | The same, one per row, without the frame of the card                                                         |
| « À valider »            | « À valider · 2 », without the frame of a card; two posts per row, without initials, with a shorter line (« Hugo Martin · 10 déc. · 3 comptes ») and buttons that share the row; « Tout est validé. » without any | The same, one post per row                                                                                   |
| « Cette semaine »        | As on a desktop, without « Tout le calendrier »                                                                                                                                                                   | Left out                                                                                                     |
| « Comptes », « Conseil » | Left out: the banner stands for the first                                                                                                                                                                         | Left out                                                                                                     |

- **Order**: under 1200 px, the two columns lose their box (`display: contents`), so the cards follow each other in the page: « Aujourd’hui », « À valider », then « Cette semaine ».
- **Short texts** (`components/ResponsiveText/`): screen readers read the long text at every width, which is only out of sight on a narrow screen, and the short one, shown in its place, is hidden from them. Each short label is part of the long one (« Calendrier » in « Voir le calendrier »), so a voice command that names what it sees still finds the link.
- The skeletons of the loading state keep their own layout, which wraps into one column: the mockups have no loading state for a tablet or a phone.

## Loading

Until the key figures and the posts of the week have arrived, skeletons stand in their place, from the DashboardLoading mockup: four figure cards, a card of five posts and the column on the right, which beat unless the user asks for less motion. The header keeps the date and « Bonjour Camille », with « Chargement des données… » after a turning mark in place of the links. The skeletons are hidden from assistive technologies, which read the status, and the page says it is busy (`aria-busy`).

After 10 seconds, the status becomes « Le chargement prend plus de temps que prévu. », followed by « Réessayer », which reads every query of the page again, sends the focus to the title and waits 10 more seconds. A read that fails on a server error shows the server error page, as everywhere. Once the page has loaded, the cards of the column on the right show as their own reads answer.
