# Social accounts

A workspace publishes to its social accounts: a Facebook page, a LinkedIn page, a YouTube channel, a TikTok account, an X account. An admin connects them with OAuth 2.0 and PKCE. The Simulator plays every network: no real account is ever connected. Fanal keeps the token of each account encrypted in the database, with a key kept out of it.

## Routes

| Route                                   | Does                                                                     | Answers                 |
| --------------------------------------- | ------------------------------------------------------------------------ | ----------------------- |
| `GET /accounts`                         | Lists the accounts of the workspace and their activity, for every member | 200, 401, 403           |
| `POST /accounts/connect/{network}`      | Starts connecting a new account, and returns the address of the network  | 200, 401, 403, 422      |
| `POST /accounts/{account_id}/reconnect` | Starts renewing the token of an account, such as an expired one          | 200, 401, 403, 404, 422 |
| `GET /accounts/callback/{network}`      | Ends the connection when the network sends the browser back              | 303, 422                |
| `PATCH /accounts/{account_id}`          | Changes the name of an account in Fanal and its settings                 | 200, 401, 403, 404, 422 |
| `DELETE /accounts/{account_id}`         | Disconnects an account                                                   | 204, 401, 403, 404, 422 |

Only the admins connect, reconnect, change and disconnect accounts. The callback needs no access token: the browser comes back from the network, and the state of the connection stands for the admin who started it.

## Activity of an account

`GET /accounts` gives each account the two counts of its card on the accounts page, from the targets of the posts (`application/accounts/list_accounts.py`, `SqlSocialAccountRepository.count_activity`):

| Field                  | Counts                                                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| `published_this_month` | The targets published on the account since midnight on the first day of the month, in the time zone of the user |
| `scheduled`            | The targets still pending of the scheduled posts: what is due to go out on the account                          |

The month follows the time zone of the profile of the user, Paris when it has none known (`domain/users.py`, `start_of_month`): at 00:30 on 1 December in Paris, the month is December, while a user in New York still counts November. A target that failed never counts, whatever its date.

## Expiry of an account

A network gives each token an end, 60 days with the Simulator; `social_accounts.expires_at` keeps it, and `GET /accounts` gives it as `expires_at`, so that the web app warns before it comes. From that instant on, its end included, the account is `expired`, whatever the status it was saved with (`domain/social_accounts.py`, `current_status`). An account saved as `expired` stays so until it is reconnected, even with a token that has not ended.

A target due on an expired account fails without reaching the network, as the network would refuse it, with the answer « La connexion à TikTok a expiré : reconnectez le compte dans Fanal pour publier. » (`application/publishing/publish_target_job.py`). It is tried again as any refused target, after 1, 5 and 15 minutes: an admin who reconnects the account meanwhile lets it go out; after the fifth try, the post fails and its author gets the e-mail.

## Settings of an account

`GET /accounts` gives each account its `settings`, which the network does not know, kept in the `settings` column (JSONB) of `social_accounts`; `PATCH /accounts/{account_id}` changes them, with the name of the account in Fanal (`display_name`). A field left out, or null, keeps its value.

| Field             | Holds                                                                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `display_name`    | Name of the account in Fanal, seen by the team only: not blank, up to 120 characters, without its surrounding blanks. The name on the network does not change.                               |
| `slots`           | Usual times of its posts, `HH:MM` on 24 hours, up to 12, in the time zone of the user who schedules; answered sorted, each once. The scheduling offers them first ([Posts](post-editor.md)). |
| `signature`       | Text added at the end of its posts ([Posts](post-rules.md)), up to 200 characters once its surrounding blanks are removed; empty adds nothing.                                               |
| `requires_review` | Whether the posts of the editors on the account go through a review by an admin ([Posts](post-reviews.md)).                                                                                  |

An account connected before its settings has none: no slot, no signature, no review (`domain/social_accounts.py`, `settings_of`, which also gives its default to a malformed value). A reconnection, or a new connection of the same handle, keeps the name in Fanal and the settings. The demo gives the Facebook page the settings of the AccountSettings mockup: 09:30, 12:00 and 18:00, « Maison Lumen, atelier de luminaires · #maisonlumen », and the review of the editors.

## Disconnecting an account

`DELETE /accounts/{account_id}` marks the account `disconnected` and forgets its token and its end (`application/accounts/disconnect_account.py`):

- Its targets not yet published leave their posts. The scheduled posts and the failed ones that had one go back to the drafts, as « Repasser en brouillon » does: their jobs leave the queue and their failed targets are pending again, so that the post goes out on its other accounts once scheduled again. The drafts, and the posts in review or sent back, keep their status, without the account.
- Its targets published stay, with their statistics: the row of the account stays for them.
- It leaves `GET /accounts`, and a post can no longer take it (422 `invalid-request`). `PATCH` and `DELETE` on it answer 404 `account-not-found`.
- Connecting the same account again, the same network and handle, brings it back with its name in Fanal and its settings.

## Connecting an account

1. The web app calls `POST /accounts/connect/{network}` and sends the browser to the `authorize_url` it gets back.
2. The API draws a state (32 random bytes) and a PKCE verifier (64 random bytes). `account_connections` keeps the connection for ten minutes: the SHA-256 of the state, the verifier encrypted, the admin, the network, the address to come back to, and the account it reconnects, if any. The connections that expired are deleted on the way.
3. The network receives the state and the S256 challenge of the verifier, never the verifier. Once the admin lets Fanal publish, it sends the browser back to `GET /accounts/callback/{network}?state=…&code=…`.
4. The API deletes the connection of the state, whatever comes next: a state serves once. It checks that the connection is less than ten minutes old, of the same network, and that its admin is still an admin of the workspace, then exchanges the code with the verifier.
5. The token is encrypted and saved. A reconnection renews its account, which keeps its id, its name, its posts and its settings. A new connection renews the account of the workspace with the same network and handle, or adds one.
6. The API sends the browser to the accounts page of the web app, `WEB_APP_URL`:

| Address                                 | When                                                                                      |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `/comptes?connecte=<id of the account>` | The account is connected                                                                  |
| `/comptes?reconnecte=<id>`              | The account that the admin chose to reconnect is renewed                                  |
| `/comptes?echec=refus&reseau=<network>` | The admin refused on the network (`error=access_denied`)                                  |
| `/comptes?echec=expire`                 | The state is missing, unknown, served already, of another network, or ten minutes old     |
| `/comptes?echec=erreur`                 | The network sent another error or no code, refused the code, or the admin lost their role |

An error that the network sends back adds the network, `&reseau=linkedin`, so that the web app names it.

The redirect URI that the networks know is `https://api.fanal.issoufi.fr/accounts/callback/{network}`; the API builds it from the address of the request, behind the proxy of Cloud Run.

## The Simulator as a network

`GET /simulator/{network}/authorize` stands for the authorization page of every network, hidden from the OpenAPI document. It accepts at once, as an admin who lets Fanal publish would, and sends the browser back with a code; there is no page to click through yet.

- It sends codes only to Fanal: another `client_id` than `fanal`, or another `redirect_uri` than the callback of the network, gets a 400 problem `invalid-authorization-request` and no redirect.
- A request that asks for another response type than `code` comes back with `error=unsupported_response_type`; one without a state or without a S256 challenge with `error=invalid_request`.
- The code is a JWT signed with a key derived from `JWT_SECRET`, so that any instance of the API exchanges it: it holds the network, the redirect URI, the challenge and the name of the workspace (`login_hint`), and lasts five minutes.
- The exchange checks the signature, the end, the network, the redirect URI, and that the SHA-256 of the verifier is the challenge. It grants an account named after the workspace, a handle made from that name (`@maisonlumen`; « Page entreprise » on LinkedIn), a random token starting with `simulator-`, and an end 60 days later.

## Encryption of the tokens

The tokens of the networks, and the PKCE verifiers on their way, are encrypted with Fernet (AES-128-CBC and HMAC-SHA256, from `cryptography`, which the API already had through PyJWT). Fernet authenticates what it encrypts: a value altered in the database, or encrypted with another key, is refused rather than read wrong. The API never sends a token back: `GET /accounts` gives the name, the handle and the status only.

| Variable               | Purpose                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TOKEN_ENCRYPTION_KEY` | Key of the tokens: 32 random bytes in base64url, printed by `uv run fanal token-key` from `apps/api`. The API refuses to start with a key that Fernet cannot use. Leave it empty on a local machine: the API then draws one at each start and logs a warning, and the tokens kept before can no longer be read. In production, it comes from Secret Manager ([Deployment](deployment.md#settings-of-production)). |

Changing the key of a database makes its tokens unreadable: the accounts then need to be reconnected.

## Errors

| Code                            | Status | When                                                                                           |
| ------------------------------- | ------ | ---------------------------------------------------------------------------------------------- |
| `role-not-allowed`              | 403    | An editor or a viewer connects or reconnects an account                                        |
| `demo-account-locked`           | 403    | The shared demo account changes an account, whatever its role ([Demo](demo.md#locked-actions)) |
| `account-not-found`             | 404    | The workspace has no account of this id                                                        |
| `invalid-authorization-request` | 400    | The Simulator gets another client or another redirect URI                                      |

## Code

| Layer     | Where                                                                                                                                                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain    | `domain/oauth.py` (S256 challenge, lifetime of a connection), `domain/social_accounts.py`                                                                                                                                               |
| Use cases | `application/accounts/`: `list_accounts.py`, `connections.py` (start, reconnect, finish), `update_account.py`, `disconnect_account.py`, the admin check in `admins.py`, their interfaces in `ports.py`, refusals in `errors.py`         |
| Adapters  | `adapters/oauth/simulator.py`, `adapters/security/token_cipher.py`, `adapters/database/repositories/social_accounts.py` and `account_connections.py`                                                                                    |
| Routes    | `api/accounts/router.py`, the addresses of the web app in `redirects.py`, the problems in `errors.py`; the page of the Simulator in `api/simulator/router.py`                                                                           |
| Web app   | `apps/web/src/features/accounts/` (page, cards, ConnectAccount, Reconnect and AccountSettings dialogs, hooks), `api/accounts.ts`, `router/utils/accounts.ts`, the mocks in `mocks/accounts/`                                            |
| Tests     | `tests/application/accounts/`, `tests/adapters/oauth/`, `tests/adapters/security/test_token_cipher.py`, `tests/adapters/database/test_account_connections.py`, `tests/api/accounts/` (the whole journey on the doubles and on Postgres) |

## Web app

The accounts page (`/comptes`, `features/accounts/`) shows « Comptes connectés » above the team: a card per account of the Accounts mockup, with its network and handle, its state, « Publiées en déc. » in the month of the user, « Programmées » and, for an admin, « Paramètres », which opens `/comptes/<id>`. The line beside the title counts them: « 5 comptes connectés », « 5 comptes, 1 à reconnecter », « 1 compte connecté » or « Aucun compte connecté ».

The state of a card comes from `status` and `expires_at` (`utils/expiry.ts`, `readConnectionState`), counted in days of the calendar of the user, so that a token ending at 01:00 tomorrow in Paris ends « demain »:

| The account                                | The card                                                       |
| ------------------------------------------ | -------------------------------------------------------------- |
| Without an end, or an end in over 7 days   | « Connecté »                                                   |
| An end within 7 days                       | « Connexion expire dans 5 jours », « demain », « aujourd’hui » |
| `expired`, or an end that has already come | « Connexion expirée »                                          |

The last two take a warm outline, count as « à reconnecter » in the line beside the title, and give an admin « Reconnecter » before « Paramètres ».

An admin connects an account from « Connecter un compte » in the header or the tile « Ajouter un compte » that ends the grid; the other members only read the list, and so does the demo, whatever the role ([Demo](demo.md#during-the-demo)). The ConnectAccount dialog has two steps before the network:

1. « Connecter un compte »: the five networks, each with the kind of account it connects; « Continuer » waits for a choice.
2. « Autoriser Fanal »: that the connection is simulated, then what Fanal may and may not do. « Connecter le compte » calls `POST /accounts/connect/{network}` and sends the browser to the `authorize_url` it gets back.

The network sends the browser back to `/comptes`, which reads its search (`router/utils/accounts.ts`):

| Address                     | The page                                                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/comptes?connecte=<id>`    | Opens the dialog on « C’est fait », « Compte LinkedIn connecté », with « Retour aux comptes » and « Créer une publication »; closing it drops the id   |
| `/comptes?reconnecte=<id>`  | Opens the Reconnect dialog on « Compte reconnecté », with « Retour aux comptes »; closing it drops the id                                              |
| `/comptes?reconnecter=<id>` | From « Reconnecter » of the dashboard: opens the Reconnect dialog of that account at its first step, for an admin; closing it drops the id             |
| `/comptes?echec=refus`      | Shows the toast « Connexion annulée : LinkedIn n’a pas autorisé Fanal. » (« le réseau » without `reseau`), once, and drops the reason from the address |
| `/comptes?echec=expire`     | « La connexion a pris trop de temps. Recommencez depuis « Connecter un compte ». »                                                                     |
| `/comptes?echec=erreur`     | « Le compte n’a pas pu être connecté. Réessayez. »                                                                                                     |

An id that is not a UUID and an unknown reason are left out; `connecte` wins over `reconnecte`, which wins over `echec`. When `POST /accounts/connect/{network}` fails, the dialog stays on its step with a toast: « Réessayer » when the API cannot be reached, « Le compte n’a pas pu être connecté. Réessayez. » when it refuses.

« Reconnecter » opens the Reconnect dialog of the mockup (`ReconnectDialog/`): the account and its state (« Expire dans 5 jours »), that the connection is simulated and when it stops, then « Publications concernées », the posts still to go out on the account (drafts, in review, changes asked and scheduled) planned from the end of its token, or from now once it expired: « 2 brouillons prévus sur ce compte, le 17 et le 31 décembre, ne pourront pas être publiés si la connexion expire. » (`hooks/useAffectedPostsSummary/`, `utils/affectedPosts.ts`). Beyond three days, the sentence names the first and the last (« du 3 au 31 décembre »); without such a post, the box is left out. « Renouveler la connexion » calls `POST /accounts/{account_id}/reconnect` and sends the browser to the network, which sends it back to `/comptes?reconnecte=<id>`: the dialog opens on « Compte reconnecté », with the account « Connecté » and the renewal, which takes the focus; « Retour aux comptes » drops the id. « Plus tard » closes it without reconnecting. « Reconnecter » of the dashboard opens `/comptes?reconnecter=<id>`, which opens the dialog of that account for an admin, once the list knows it, and drops the id once it closes; an unknown account or a viewer gets no dialog. When the API refuses, a toast tells « Le compte n’a pas pu être reconnecté. Réessayez. ».

With the mocks of the API, `POST /accounts/connect/{network}` plays the whole journey at once: it connects the account that the Simulator would grant (named after the workspace, `@maisonlumen`, « Page entreprise » on LinkedIn), renewing the one of the same network and handle, then answers `/comptes?connecte=<id>` on the origin of the app. `POST /accounts/{account_id}/reconnect` likewise renews the token of the account for 60 days and answers `/comptes?reconnecte=<id>`. The app opens an address of its own origin without reloading the page, so that the session of the mocks stays; any other address leaves the app. The accounts connected in the mocks last until the page reloads. The TikTok account of the mocks ends on 8 December 2026 at 08:00 in Paris, 5 days after the time of the mockups.

« Paramètres » opens the AccountSettings dialog over the page, at `/comptes/<id>` (`AccountSettingsRoute/`, `AccountSettingsDialog/`): the badge of the network beside « Paramètres du compte », the network, the name in Fanal and the handle under it, then:

| Field                                                           | The dialog                                                                                                                                                                       |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « Nom affiché dans Fanal »                                      | Not blank, up to 120 characters; its hint tells what the network keeps: « Le nom de la page sur Facebook », « de la chaîne » on YouTube, « du compte » on LinkedIn, TikTok and X |
| « Créneaux habituels »                                          | A chip per slot, « 09 h 30 », with « Retirer le créneau 09:30 »; the time of a new slot and « Ajouter un créneau », or Enter in the time, until 12 slots (`SlotsField/`)         |
| « Signature ajoutée à la fin des publications »                 | Up to 200 characters once its surrounding blanks are removed; empty adds nothing                                                                                                 |
| « Faire valider les publications des rédacteurs sur ce compte » | The review of the editors on the account                                                                                                                                         |

« Enregistrer » sends them together (`PATCH /accounts/{account_id}`, `hooks/useAccountSettingsForm/`), with the rules of the API checked first (`schemas.ts`, `utils/settings.ts`, `utils/slots.ts`); once saved, the card takes the new name and « Modifications enregistrées » shows at the bottom until a value changes again. A refused value lands on its field, an account disconnected meanwhile or a server that does not answer under the form. « Fermer », the close button and Escape close the dialog, then go back to `/comptes`, the focus on « Paramètres » again (`hooks/useCloseSettings/`): the dialog closes before the address changes, since a dialog removed while open gives the focus back to nobody. The tab reads « Fanal, paramètres du compte » while it is open. An id that the workspace does not have shows the not found page; a member who is not an admin goes back to `/comptes`.

The box « Déconnecter ce compte » ends the dialog (`DisconnectZone/`, `utils/disconnection.ts`). It first tells what the account loses, « Fanal ne pourra plus publier sur cette page. » (« cette chaîne » on YouTube, « ce compte » elsewhere), beside « Déconnecter », which shows the confirmation in its place and gives the focus to « Garder le compte »:

| Scheduled posts (`scheduled`) | The confirmation                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 6                             | « Les 6 publications programmées sur ce compte repasseront en brouillon. Les statistiques passées sont conservées. » |
| 1                             | « La publication programmée sur ce compte repassera en brouillon. … »                                                |
| 0                             | « Aucune publication n’est programmée sur ce compte. … »                                                             |
| Not a count                   | « Les publications programmées sur ce compte repasseront en brouillon. … »                                           |

« Garder le compte » puts « Déconnecter » back, with the focus. « Oui, déconnecter » calls `DELETE /accounts/{account_id}` (`hooks/useDisconnectAccount/`): the account leaves the list at once, the accounts and the posts are read again (the drafts of the sidebar count the posts that went back), the toast « Compte déconnecté : Fanal ne publie plus sur ce compte. » shows, and the dialog closes back to `/comptes` with the focus on the title of the page, since the card is gone (`hooks/useFocusAccountsTitle/`, given by the page). An account disconnected already counts as done; any other failure shows under the buttons, « Le compte n’a pas pu être déconnecté. Réessayez. », and gives the focus back to « Oui, déconnecter ». Nothing saves while the account disconnects, and nothing disconnects while the settings save.

With the mocks, `PATCH /accounts/{account_id}` checks and changes the account as the API does (`mocks/accounts/settings.ts`), and the Facebook page starts with the settings of the mockup. `DELETE /accounts/{account_id}` disconnects it (`mocks/accounts/disconnection.ts`) and takes it out of the posts not yet published on it, the scheduled and failed ones going back to the drafts (`mocks/posts/disconnection.ts`); a disconnected account leaves the list, and the routes on one account answer 404 for it. Connecting the same network again brings it back with its name and its settings.
