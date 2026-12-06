# E-mails

Fanal sends seven e-mails, all through the queue ([Queue of jobs](queue.md)): a use case adds a `send_email` job whose payload names a template and holds its values, and the dispatcher writes the e-mail when the job is due. A sent job keeps only its template, never a token.

## Layout

Every e-mail follows the EmailTemplate mockup and is written twice, in plain text and in HTML, with the same blocks in the same order (`apps/api/src/fanal/application/emails/layout.py`):

1. the greeting, « Bonjour Hugo Martin, », or « Bonjour, » without a name;
2. the title, what happened in a few words;
3. one or two sentences, who did what, on what;
4. an optional quote, the comment of an admin as written, under an optional label (« Son commentaire : »);
5. an optional sentence, what the person may do;
6. one button, a verb in the infinitive, and its link;
7. an optional note, how long the link lasts or what to do when the e-mail is not for them;
8. the footer: why the e-mail was sent, « Fanal, démo technique d’Adam Issoufi » and the link to the privacy policy, `/confidentialite`. No unsubscribe link: each e-mail follows an action or a decision in the workspace.

In plain text, the blocks are one blank line apart, the label of a quote included, the quote is between « », the button becomes « Libellé : » then the link, and the footer follows « Fanal », a blank line and a line `--`. In HTML, the link of the button is written again in clear under it, after « Le bouton ne s’ouvre pas ? Copiez ce lien dans votre navigateur : », and every value is escaped. The HTML still has no styles: the table layout of 600 px, the inline styles, the logo and the narrow screens come with the second part of T23g.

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

- **Invitation**: the role tells what it allows, « avec le rôle rédacteur : vous écrirez et programmerez des publications. »; an editor whose posts go through a review also reads « Un administrateur relira vos publications avant leur envoi. » (`requires_review` in the payload). The mockup writes the editor's sentence only: those of an admin and a viewer follow the e-mail of a changed role.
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

## Sending

Until Resend is plugged in (T05c), the dispatcher writes the plain text of each e-mail in the logs, link included (`adapters/email/logging_sender.py`). Once it is, no e-mail may go to the demo addresses, `@maisonlumen.fr` ([Demo](demo.md)).
