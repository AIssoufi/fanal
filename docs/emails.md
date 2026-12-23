# E-mails

Fanal sends seven e-mails, all through the queue ([Queue of jobs](queue.md)): a use case adds a `send_email` job whose payload names a template and holds its values, and the dispatcher writes the e-mail when the job is due. A sent job keeps only its template, never a token.

## Layout

Every e-mail follows the EmailTemplate mockup and is written twice, in plain text (`apps/api/src/fanal/application/emails/layout.py`) and in HTML (`html_layout.py`), with the same blocks in the same order:

1. the greeting, « Bonjour Hugo Martin, », or « Bonjour, » without a name;
2. the title, what happened in a few words;
3. one or two sentences, who did what, on what;
4. an optional quote, the comment of an admin as written, under an optional label (« Son commentaire : »);
5. an optional sentence, what the person may do;
6. one button, a verb in the infinitive, and its link;
7. an optional note, how long the link lasts or what to do when the e-mail is not for them;
8. the footer: why the e-mail was sent, « Fanal, démo technique d’Adam Issoufi » and the link to the privacy policy, `/confidentialite`. No unsubscribe link: each e-mail follows an action or a decision in the workspace.

In plain text, the blocks are one blank line apart, the label of a quote included, the quote is between « », the button becomes « Libellé : » then the link, and the footer follows « Fanal », a blank line and a line `--`. As in the HTML, the spaces after « and before », :, ;, ! and ? are no-break spaces (U+00A0, `keep_french_punctuation` of `layout.py`).

### HTML

Messaging clients read HTML of another age, so the HTML is made of tables with inline styles:

- the page has the color `ground`; a table 600 px wide holds the logo and the word Fanal, the card (`surface`, `border`, corners `radius-xl`) and the footer under it;
- the logo is a PNG of 56 × 56 px shown at 28 × 28, `apps/web/public/email-logo.png`, served with the web app at `<WEB_APP_URL>/email-logo.png`, with the alternative text « Fanal ». Several clients block SVG. It was drawn from `favicon.svg` by the Chromium of Playwright;
- the texts take the type styles and colors of the tokens: `display-md` and `ink` for the title, `body-lg` and `ink-soft` for the sentences, `label` for the label of a quote, `caption` and `ink-muted` for the footer. The fonts are Inter and Space Grotesk when the client has them, else Arial or Helvetica: the e-mail loads no web font, which would tell a third party who opens it;
- the button is a table cell `accent`, 48 px high, its label `on-accent`, then the link in clear, after « Le bouton ne s’ouvre pas ? Copiez ce lien dans votre navigateur : »;
- the quote has the background `ground`, the outline `border` and corners `radius-md`;
- under 480 px, rules of the head follow the drawings at 360 px: a margin of 16 px on each side, the card with its corners and its outline, the button over the whole width and the title in `display-sm`, 20 px. A client that ignores them shows the e-mail at its width anyway;
- every value is escaped, and the spaces around « », :, ;, ! and ? never break, so that a narrow screen does not leave « alone at the end of a line.

The values of the tokens are copied in `application/emails/style.py`, since neither a client nor the image of the API reads `tokens.json`; `tests/application/emails/test_style.py` checks them against it.

The greeting keeps the full name of the member, as the mockups would show the first name: Fanal has no first name field yet.

## The seven e-mails

The texts are word for word those of the Emails mockup (`application/emails/texts.py`). A post is named by its title, or else by the first 50 characters of its text, cut between two words, always between « ».

| Template            | Subject                                                | Button                     | Link                           |
| ------------------- | ------------------------------------------------------ | -------------------------- | ------------------------------ |
| `password_reset`    | Choisir un nouveau mot de passe Fanal                  | Choisir un mot de passe    | `/mot-de-passe-oublie?jeton=…` |
| `invitation`        | Camille Roux vous invite sur Fanal                     | Accepter l’invitation      | `/invitation?jeton=…`          |
| `access_request`    | Paul Garnier demande l’accès rédacteur sur Fanal       | Ouvrir l’équipe            | `/comptes`                     |
| `role_changed`      | Votre rôle sur Fanal a changé                          | Ouvrir Fanal               | `/`                            |
| `post_approved`     | Votre publication est validée                          | Voir la publication        | `/publier/<id>`                |
| `changes_requested` | Des modifications sont demandées sur votre publication | Modifier la publication    | `/publier/<id>`                |
| `publish_failed`    | Votre publication n’est pas partie sur Facebook et X   | Voir l’erreur et réessayer | `/publier/<id>`                |

Variants:

- **Invitation**: the role tells what it allows, « avec le rôle rédacteur : vous écrirez et programmerez des publications. »; an editor whose posts go through a review also reads « Un administrateur relira vos publications avant leur envoi. » (`requires_review` in the payload). An admin reads « vous inviterez des membres, gérerez les comptes et validerez les publications. », a viewer « vous lirez les publications de l’espace, sans en créer. », as the variants of the Emails mockup write them.
- **Deleted account**: an e-mail that names a person whose account is gone says « Un ancien membre » in place of their name, save an invitation, which names the workspace alone; one sent to them, or their own request of the editor role, does not leave ([Account deletion](account-deletion.md#what-leaves-and-what-stays)).
- **Changed role**: « Vous êtes maintenant administrateur », « rédacteur » or « lecteur », then what the role allows.
- **Approved post**: without a comment, the block « Son commentaire » goes.
- **Failed post**: « sur X », « sur Facebook et X », « sur Facebook, LinkedIn et X », in the subject and the title; « malgré 5 tentatives », the tries of the queue.

The plain text of the invitation, for example:

```
Objet : Camille Roux vous invite sur Fanal

Bonjour,

Rejoignez Maison Lumen sur Fanal

Camille Roux vous invite à rejoindre l’espace Maison Lumen, avec le rôle rédacteur : vous écrirez et programmerez des publications. Un administrateur relira vos publications avant leur envoi.

Accepter l’invitation :
https://fanal.issoufi.fr/invitation?jeton=…

Ce lien reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette invitation, ignorez cet e-mail.

Fanal

--
Vous recevez cet e-mail parce que Camille Roux a saisi votre adresse dans Fanal.
Fanal, démo technique d’Adam Issoufi
Confidentialité : https://fanal.issoufi.fr/confidentialite
```

## Preview

`uv run fanal preview-emails`, from `apps/api`, writes the seven e-mails with the values of the Emails mockup in `apps/api/email-previews`, which git ignores (`--folder` for another one): for each, an HTML page, its plain text and a MIME message (`.eml`) that a mail client such as Apple Mail opens, then `index.html`, which links the pages. The logo and the links lead to `WEB_APP_URL`: with `pnpm dev` running, the logo shows.

## Sending

Each e-mail leaves with both versions, plain text and HTML, which the client chooses from (multipart/alternative), from `Fanal <fanal@mail.issoufi.fr>` with the answers to `fanal@issoufi.fr`, the addresses of the mockup. The delivery depends on `RESEND_API_KEY` (`fanal/composition.py`):

| Setting                                | Delivery                                                                                                                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY` set, as in production | The Resend API (`adapters/email/resend_sender.py`), from `mail.issoufi.fr`, the domain verified on Resend. An answer of error, or no answer within 10 seconds, fails the job, which tries again |
| No key, as on a developer's machine    | The logs: the plain text of each e-mail, link included (`adapters/email/logging_sender.py`)                                                                                                     |

With Resend, no e-mail goes to the addresses of the demo, `@maisonlumen.fr`, which nobody reads ([Demo](demo.md#no-real-delivery)): `adapters/email/demo_filter.py` counts it as sent and logs its address and subject only, never its links. The logs keep the full e-mails only on a developer's machine, where a password reset link is read there.

`adapters/email/mime.py` writes the same message as a MIME file for the previews (`.eml`).
