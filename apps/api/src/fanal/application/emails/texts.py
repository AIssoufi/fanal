"""Texts of the seven e-mails of Fanal, word for word from the Emails mockup, in French like the
interface. Each e-mail has its subject and the texts of its blocks (`layout.EmailContent`)."""

from fanal.domain.workspaces import Role

ROLE_NAMES: dict[Role, str] = {
    Role.ADMIN: "administrateur",
    Role.EDITOR: "rédacteur",
    Role.VIEWER: "lecteur",
}
"""Name of each role in the e-mails, as the InviteMember mockup writes it in a sentence."""

RESET_SUBJECT = "Choisir un nouveau mot de passe Fanal"
RESET_TITLE = "Choisissez un nouveau mot de passe"
RESET_SENTENCES = "Vous avez demandé à changer le mot de passe de votre compte Fanal."
RESET_BUTTON = "Choisir un mot de passe"
RESET_NOTE = (
    "Ce lien reste valable une heure et ne sert qu’une fois. Si vous n’avez rien demandé, "
    "ignorez cet e-mail : votre mot de passe ne change pas."
)
RESET_REASON = (
    "Vous recevez cet e-mail parce qu’un nouveau mot de passe a été demandé pour {email}."
)

FORMER_MEMBER = "Un ancien membre"
"""Name, at the start of a sentence, of a person who deleted their account before the e-mail that
names them left."""

INVITATION_SUBJECT = "{inviter} vous invite sur Fanal"
INVITATION_SUBJECT_FORMER_MEMBER = "Rejoignez {workspace} sur Fanal"
"""Subject of an invitation whose admin deleted their account before it left: it names the workspace
alone, since the guest does not know the team yet."""
INVITATION_TITLE = "Rejoignez {workspace} sur Fanal"
INVITATION_SENTENCES = (
    "{inviter} vous invite à rejoindre l’espace {workspace}, avec le rôle {role} : {abilities}"
)
INVITATION_SENTENCES_FORMER_MEMBER = (
    "L’espace {workspace} vous invite à le rejoindre sur Fanal, avec le rôle {role} : {abilities}"
)
"""First sentence of an invitation whose admin deleted their account before it left."""
INVITATION_ABILITIES: dict[Role, str] = {
    Role.EDITOR: "vous écrirez et programmerez des publications.",
    Role.ADMIN: "vous inviterez des membres, gérerez les comptes et validerez les publications.",
    Role.VIEWER: "vous lirez les publications de l’espace, sans en créer.",
}
"""What the role of an invitation allows, after its name, as the variants of the Emails mockup
write it for each role."""
INVITATION_REVIEW = "Un administrateur relira vos publications avant leur envoi."
"""Added after the first sentence, for an editor whose posts go through a review."""
INVITATION_BUTTON = "Accepter l’invitation"
INVITATION_NOTE = (
    "Ce lien reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette "
    "invitation, ignorez cet e-mail."
)
INVITATION_REASON = "Vous recevez cet e-mail parce que {inviter} a saisi votre adresse dans Fanal."
INVITATION_REASON_FORMER_MEMBER = (
    "Vous recevez cet e-mail parce que votre adresse a été saisie dans Fanal pour rejoindre "
    "l’espace {workspace}."
)
"""Reason of an invitation whose admin deleted their account before it left."""

ACCESS_REQUEST_SUBJECT = "{requester} demande l’accès rédacteur sur Fanal"
ACCESS_REQUEST_TITLE = "{requester} demande l’accès rédacteur"
ACCESS_REQUEST_SENTENCES = (
    "{requester} ({email}) lit les publications de l’espace {workspace} et demande l’accès "
    "rédacteur, pour en créer."
)
ACCESS_REQUEST_BUTTON = "Ouvrir l’équipe"
ACCESS_REQUEST_NOTE = (
    "Pour accepter, choisissez « Rédacteur » dans la liste de son rôle. Sans réponse de votre "
    "part, rien ne change."
)
ACCESS_REQUEST_REASON = (
    "Vous recevez cet e-mail parce que vous êtes administrateur de l’espace {workspace}."
)

ROLE_CHANGED_SUBJECT = "Votre rôle sur Fanal a changé"
ROLE_CHANGED_TITLE = "Vous êtes maintenant {role}"
ROLE_CHANGED_SENTENCES = "{admin} a changé votre rôle dans l’espace {workspace}. {abilities}"
ROLE_CHANGED_ABILITIES: dict[Role, str] = {
    Role.EDITOR: "Vous pouvez désormais écrire et programmer des publications.",
    Role.ADMIN: (
        "Vous pouvez désormais inviter des membres, gérer les comptes et valider les publications."
    ),
    Role.VIEWER: "Vous pouvez lire les publications de l’espace, sans en créer.",
}
"""What the new role allows, after the sentence that tells the change."""
ROLE_CHANGED_BUTTON = "Ouvrir Fanal"
ROLE_CHANGED_REASON = "Vous recevez cet e-mail parce que vous êtes membre de l’espace {workspace}."

POST_APPROVED_SUBJECT = "Votre publication est validée"
POST_APPROVED_TITLE = "Publication validée"
POST_APPROVED_SENTENCES = (
    "{reviewer} a validé {post}. Elle est programmée et partira à la date prévue."
)
POST_APPROVED_QUOTE_LABEL = "Son commentaire :"
POST_APPROVED_BUTTON = "Voir la publication"

SUBMITTER_REASON = (
    "Vous recevez cet e-mail parce que vous avez soumis cette publication dans l’espace "
    "{workspace}."
)
"""Reason of the e-mails of a decision, to the member who submitted the post."""

CHANGES_REQUESTED_SUBJECT = "Des modifications sont demandées sur votre publication"
CHANGES_REQUESTED_TITLE = "Modifications demandées"
CHANGES_REQUESTED_SENTENCES = "{reviewer} demande des modifications sur {post} :"
CHANGES_REQUESTED_AFTER = (
    "La publication revient dans vos brouillons. Modifiez-la, puis soumettez-la de nouveau."
)
CHANGES_REQUESTED_BUTTON = "Modifier la publication"

PUBLISH_FAILED_SUBJECT = "Votre publication n’est pas partie sur {networks}"
PUBLISH_FAILED_TITLE = "Publication non envoyée sur {networks}"
PUBLISH_FAILED_SENTENCES = (
    "Fanal n’a pas pu publier {post} sur {networks}, malgré {attempts} tentatives."
)
PUBLISH_FAILED_AFTER = (
    "La réponse de chaque réseau est sur la page de la publication. Vous pouvez réessayer depuis "
    "cette page."
)
PUBLISH_FAILED_BUTTON = "Voir l’erreur et réessayer"
PUBLISH_FAILED_REASON = (
    "Vous recevez cet e-mail parce que vous êtes l’auteur de cette publication dans l’espace "
    "{workspace}."
)

POST_QUOTES = "« {name} »"
"""How an e-mail names a post, its title or the start of its text, always between quotes."""
