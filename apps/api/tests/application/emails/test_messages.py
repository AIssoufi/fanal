"""Tests of the e-mails written from the payloads of their jobs, word for word from the Emails
mockup, in plain text and in HTML."""

import uuid

import pytest

from fanal.application.emails.layout import NO_BREAK_SPACE
from fanal.application.emails.messages import (
    POST_START_LENGTH,
    EmailMessage,
    InvalidEmailPayloadError,
    access_request_payload,
    changes_requested_payload,
    invitation_link,
    invitation_payload,
    list_networks,
    name_post,
    password_reset_link,
    password_reset_payload,
    post_approved_payload,
    publish_failed_payload,
    role_changed_payload,
    sent_payload,
    write_email,
)
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.emails.html_reading import read_html
from tests.application.emails.text_reading import read_text

WEB_APP_URL = "https://fanal.issoufi.fr"
"""Address of the web app in production."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the link of the tests."""

TOKEN_TO_ESCAPE = "a+b/c="  # noqa: S105 (token of the tests)
"""Token with characters that a query must escape."""

CAMILLE_ID = uuid.UUID("3f0e6c1a-7b2d-4e5f-9a8b-1c2d3e4f5a01")
"""Account of Camille Roux, admin of Maison Lumen."""

HUGO_ID = uuid.UUID("3f0e6c1a-7b2d-4e5f-9a8b-1c2d3e4f5a02")
"""Account of Hugo Martin, editor of Maison Lumen."""

PAUL_ID = uuid.UUID("3f0e6c1a-7b2d-4e5f-9a8b-1c2d3e4f5a03")
"""Account of Paul Garnier, viewer of Maison Lumen."""

PAYLOAD = password_reset_payload(
    to="camille@maisonlumen.fr", recipient_id=CAMILLE_ID, name="Camille Roux", token=TOKEN
)
"""Payload of the e-mail of a password reset link."""

POST_ID = uuid.UUID("6f1c2b9e-3d4a-4f5b-8c7d-9e0a1b2c3d4e")
"""Id of the failed post of the tests."""

FAILED_PAYLOAD = publish_failed_payload(
    to="hugo@maisonlumen.fr",
    recipient_id=HUGO_ID,
    name="Hugo Martin",
    workspace="Maison Lumen",
    post_id=POST_ID,
    post_name="Nouvelles suspensions",
    networks=[Network.FACEBOOK, Network.X],
)
"""Payload of the e-mail of a post that failed on Facebook and X."""


def footer(reason: str) -> str:
    """Return the end of the plain text of an e-mail: the signature, then the footer with the
    reason of the e-mail."""
    return (
        "Fanal\n"
        "\n"
        "--\n"
        f"{reason}\n"
        "Fanal, démo technique d’Adam Issoufi\n"
        "Confidentialité : https://fanal.issoufi.fr/confidentialite\n"
    )


PRIVACY_LINK = ("Confidentialité", "https://fanal.issoufi.fr/confidentialite")
"""Link of the footer of the HTML."""

SIGNATURE_BLOCK = ("p", "Fanal, démo technique d’Adam Issoufi · Confidentialité")
"""Last block of the HTML."""


def fallback(link: str) -> tuple[str, str]:
    """Return the block of the HTML that writes the link of the button in clear."""
    return ("p", f"Le bouton ne s’ouvre pas ? Copiez ce lien dans votre navigateur :\n{link}")


def html_links(*, label: str, link: str) -> list[tuple[str, str]]:
    """Return the links of the HTML: the button, the link in clear, then the privacy policy."""
    return [(label, link), (link, link), PRIVACY_LINK]


def html_blocks(message: EmailMessage) -> list[tuple[str, str]]:
    """Return the tag and the visible text of each block of the HTML of an e-mail."""
    return read_html(message.html).blocks


def test_writes_the_e_mail_of_a_password_reset_link() -> None:
    message = write_email(payload=PAYLOAD, web_app_url=WEB_APP_URL)

    link = f"https://fanal.issoufi.fr/mot-de-passe-oublie?jeton={TOKEN}"
    assert message.to == "camille@maisonlumen.fr"
    assert message.subject == "Choisir un nouveau mot de passe Fanal"
    assert read_text(message.text) == (
        "Bonjour Camille Roux,\n"
        "\n"
        "Choisissez un nouveau mot de passe\n"
        "\n"
        "Vous avez demandé à changer le mot de passe de votre compte Fanal.\n"
        "\n"
        "Choisir un mot de passe :\n"
        f"{link}\n"
        "\n"
        "Ce lien reste valable une heure et ne sert qu’une fois. Si vous n’avez rien demandé, "
        "ignorez cet e-mail : votre mot de passe ne change pas.\n"
        "\n"
        + footer(
            "Vous recevez cet e-mail parce qu’un nouveau mot de passe a été demandé pour "
            "camille@maisonlumen.fr."
        )
    )
    email = read_html(message.html)
    assert email.title == "Choisir un nouveau mot de passe Fanal"
    assert email.blocks == [
        ("p", "Bonjour Camille Roux,"),
        ("h1", "Choisissez un nouveau mot de passe"),
        ("p", "Vous avez demandé à changer le mot de passe de votre compte Fanal."),
        fallback(link),
        (
            "p",
            "Ce lien reste valable une heure et ne sert qu’une fois. Si vous n’avez rien demandé, "
            "ignorez cet e-mail : votre mot de passe ne change pas.",
        ),
        (
            "p",
            "Vous recevez cet e-mail parce qu’un nouveau mot de passe a été demandé pour "
            "camille@maisonlumen.fr.",
        ),
        SIGNATURE_BLOCK,
    ]
    assert email.links == html_links(label="Choisir un mot de passe", link=link)


def test_escapes_the_token_in_the_link() -> None:
    link = password_reset_link(web_app_url="http://localhost:5173", token=TOKEN_TO_ESCAPE)

    assert link == "http://localhost:5173/mot-de-passe-oublie?jeton=a%2Bb%2Fc%3D"


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {**PAYLOAD, "template": "newsletter"},
        {key: value for key, value in PAYLOAD.items() if key != "token"},
        {**PAYLOAD, "to": None},
        {**PAYLOAD, "name": 42},
    ],
)
def test_refuses_a_payload_without_template_or_value(payload: dict[str, object]) -> None:
    with pytest.raises(InvalidEmailPayloadError):
        write_email(payload=payload, web_app_url=WEB_APP_URL)


def test_keeps_only_the_template_once_sent() -> None:
    assert sent_payload(PAYLOAD) == {"template": "password_reset"}
    assert sent_payload({}) == {"template": None}


def test_writes_the_e_mail_of_a_failed_post() -> None:
    message = write_email(payload=FAILED_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "hugo@maisonlumen.fr"
    assert message.subject == "Votre publication n’est pas partie sur Facebook et X"
    assert read_text(message.text) == (
        "Bonjour Hugo Martin,\n"
        "\n"
        "Publication non envoyée sur Facebook et X\n"
        "\n"
        "Fanal n’a pas pu publier « Nouvelles suspensions » sur Facebook et X, malgré 5 "
        "tentatives.\n"
        "\n"
        "La réponse de chaque réseau est sur la page de la publication. Vous pouvez réessayer "
        "depuis cette page.\n"
        "\n"
        "Voir l’erreur et réessayer :\n"
        f"https://fanal.issoufi.fr/publier/{POST_ID}\n"
        "\n"
        + footer(
            "Vous recevez cet e-mail parce que vous êtes l’auteur de cette publication dans "
            "l’espace Maison Lumen."
        )
    )
    link = f"https://fanal.issoufi.fr/publier/{POST_ID}"
    assert html_blocks(message) == [
        ("p", "Bonjour Hugo Martin,"),
        ("h1", "Publication non envoyée sur Facebook et X"),
        (
            "p",
            "Fanal n’a pas pu publier « Nouvelles suspensions » sur Facebook et X, malgré 5 "
            "tentatives.",
        ),
        (
            "p",
            "La réponse de chaque réseau est sur la page de la publication. Vous pouvez réessayer "
            "depuis cette page.",
        ),
        fallback(link),
        (
            "p",
            "Vous recevez cet e-mail parce que vous êtes l’auteur de cette publication dans "
            "l’espace Maison Lumen.",
        ),
        SIGNATURE_BLOCK,
    ]
    assert read_html(message.html).links == html_links(
        label="Voir l’erreur et réessayer", link=link
    )
    assert sent_payload(FAILED_PAYLOAD) == {"template": "publish_failed"}


@pytest.mark.parametrize(
    ("networks", "subject", "title"),
    [
        (
            ["x"],
            "Votre publication n’est pas partie sur X",
            "Publication non envoyée sur X",
        ),
        (
            ["facebook", "linkedin", "x"],
            "Votre publication n’est pas partie sur Facebook, LinkedIn et X",
            "Publication non envoyée sur Facebook, LinkedIn et X",
        ),
    ],
    ids=["one network", "three networks"],
)
def test_names_the_networks_of_a_failed_post(networks: list[str], subject: str, title: str) -> None:
    message = write_email(payload={**FAILED_PAYLOAD, "networks": networks}, web_app_url=WEB_APP_URL)

    assert message.subject == subject
    assert f"\n\n{title}\n\n" in read_text(message.text)
    assert ("h1", title) in html_blocks(message)


@pytest.mark.parametrize(
    "payload",
    [
        {**FAILED_PAYLOAD, "networks": []},
        {**FAILED_PAYLOAD, "networks": "x"},
        {**FAILED_PAYLOAD, "networks": ["x", "myspace"]},
        {**FAILED_PAYLOAD, "post_id": "demain"},
        {key: value for key, value in FAILED_PAYLOAD.items() if key != "post_id"},
        {key: value for key, value in FAILED_PAYLOAD.items() if key != "post_name"},
        {key: value for key, value in FAILED_PAYLOAD.items() if key != "workspace"},
    ],
    ids=[
        "no network",
        "networks not a list",
        "unknown network",
        "bad id",
        "no id",
        "no name",
        "no workspace",
    ],
)
def test_refuses_a_failure_payload_without_a_value(payload: dict[str, object]) -> None:
    with pytest.raises(InvalidEmailPayloadError):
        write_email(payload=payload, web_app_url=WEB_APP_URL)


@pytest.mark.parametrize(
    ("networks", "expected"),
    [
        ([], ""),
        ([Network.X], "X"),
        ([Network.LINKEDIN, Network.X], "LinkedIn et X"),
        ([Network.FACEBOOK, Network.YOUTUBE, Network.TIKTOK], "Facebook, YouTube et TikTok"),
    ],
)
def test_lists_the_networks_in_french(networks: list[Network], expected: str) -> None:
    assert list_networks(networks) == expected


@pytest.mark.parametrize(
    ("title", "body", "expected"),
    [
        ("Arrivage du jeudi", "Nos suspensions arrivent jeudi.", "Arrivage du jeudi"),
        (None, "Nos suspensions arrivent jeudi.", "Nos suspensions arrivent jeudi."),
        ("", "  Nos   suspensions\n\narrivent  ", "Nos suspensions arrivent"),
        (
            None,
            "Nos nouvelles suspensions en verre soufflé arrivent jeudi en boutique.",
            "Nos nouvelles suspensions en verre soufflé…",
        ),
        (
            None,
            "Ouverture, horaires : de 10 h à 19 h du mardi au samedi inclus !",
            "Ouverture, horaires : de 10 h à 19 h du mardi au…",
        ),
        (None, "a" * 60, "a" * POST_START_LENGTH + "…"),
        (None, "x" * 49 + " suite", "x" * 49 + "…"),
        (None, "x" * 50 + " suite", "x" * 50 + "…"),
        (None, "Fin, " + "y" * 46 + " suite", "Fin…"),
    ],
    ids=[
        "title",
        "short text",
        "blanks joined",
        "cut between words",
        "punctuation kept inside",
        "one long word",
        "word ending before the limit",
        "word ending at the limit",
        "punctuation dropped at the cut",
    ],
)
def test_names_a_post_by_its_title_or_the_start_of_its_text(
    title: str | None, body: str, expected: str
) -> None:
    assert name_post(title=title, body=body) == expected
    assert len(name_post(title=None, body=body)) <= POST_START_LENGTH + 1


INVITATION_PAYLOAD = invitation_payload(
    to="lea@maisonlumen.fr",
    inviter="Camille Roux",
    inviter_id=CAMILLE_ID,
    workspace="Maison Lumen",
    role=Role.EDITOR,
    token=TOKEN,
)
"""Payload of the e-mail of the invitation of the Emails mockup."""


def test_writes_the_e_mail_of_an_invitation() -> None:
    message = write_email(payload=INVITATION_PAYLOAD, web_app_url=WEB_APP_URL)

    link = f"https://fanal.issoufi.fr/invitation?jeton={TOKEN}"
    assert message.to == "lea@maisonlumen.fr"
    assert message.subject == "Camille Roux vous invite sur Fanal"
    assert read_text(message.text) == (
        "Bonjour,\n"
        "\n"
        "Rejoignez Maison Lumen sur Fanal\n"
        "\n"
        "Camille Roux vous invite à rejoindre l’espace Maison Lumen, avec le rôle rédacteur : "
        "vous écrirez et programmerez des publications.\n"
        "\n"
        "Accepter l’invitation :\n"
        f"{link}\n"
        "\n"
        "Ce lien reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette "
        "invitation, ignorez cet e-mail.\n"
        "\n"
        + footer("Vous recevez cet e-mail parce que Camille Roux a saisi votre adresse dans Fanal.")
    )
    assert html_blocks(message) == [
        ("p", "Bonjour,"),
        ("h1", "Rejoignez Maison Lumen sur Fanal"),
        (
            "p",
            "Camille Roux vous invite à rejoindre l’espace Maison Lumen, avec le rôle rédacteur : "
            "vous écrirez et programmerez des publications.",
        ),
        fallback(link),
        (
            "p",
            "Ce lien reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette "
            "invitation, ignorez cet e-mail.",
        ),
        ("p", "Vous recevez cet e-mail parce que Camille Roux a saisi votre adresse dans Fanal."),
        SIGNATURE_BLOCK,
    ]
    assert read_html(message.html).links == html_links(label="Accepter l’invitation", link=link)
    assert INVITATION_PAYLOAD["requires_review"] is False


def test_tells_an_editor_invited_with_a_review_that_an_admin_reads_their_posts() -> None:
    payload = {**INVITATION_PAYLOAD, "requires_review": True}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    sentences = (
        "Camille Roux vous invite à rejoindre l’espace Maison Lumen, avec le rôle rédacteur : "
        "vous écrirez et programmerez des publications. Un administrateur relira vos "
        "publications avant leur envoi."
    )
    assert f"\n\n{sentences}\n\n" in read_text(message.text)
    assert ("p", sentences) in html_blocks(message)


@pytest.mark.parametrize("requires_review", [None, "true", 1], ids=["missing", "text", "number"])
def test_tells_no_review_without_a_true_flag(requires_review: object) -> None:
    payload = {**INVITATION_PAYLOAD, "requires_review": requires_review}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert "Un administrateur relira" not in read_text(message.text)


@pytest.mark.parametrize(
    ("role", "sentence"),
    [
        (
            Role.ADMIN,
            "avec le rôle administrateur : vous inviterez des membres, gérerez les comptes et "
            "validerez les publications.",
        ),
        (Role.EDITOR, "avec le rôle rédacteur : vous écrirez et programmerez des publications."),
        (
            Role.VIEWER,
            "avec le rôle lecteur : vous lirez les publications de l’espace, sans en créer.",
        ),
    ],
)
def test_tells_what_the_role_of_the_invitation_allows(role: Role, sentence: str) -> None:
    payload = {**INVITATION_PAYLOAD, "role": role.value}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert sentence in read_text(message.text)
    assert f"{NO_BREAK_SPACE}: vous " in message.text
    assert any(sentence in text for _, text in read_html(message.html).blocks)


def test_escapes_the_token_of_an_invitation() -> None:
    link = invitation_link(web_app_url="http://localhost:5173", token=TOKEN_TO_ESCAPE)

    assert link == "http://localhost:5173/invitation?jeton=a%2Bb%2Fc%3D"


@pytest.mark.parametrize(
    "payload",
    [
        {**INVITATION_PAYLOAD, "role": "owner"},
        {**INVITATION_PAYLOAD, "role": None},
        {key: value for key, value in INVITATION_PAYLOAD.items() if key != "inviter"},
        {key: value for key, value in INVITATION_PAYLOAD.items() if key != "workspace"},
        {key: value for key, value in INVITATION_PAYLOAD.items() if key != "token"},
    ],
)
def test_refuses_an_invitation_payload_without_a_value(payload: dict[str, object]) -> None:
    with pytest.raises(InvalidEmailPayloadError):
        write_email(payload=payload, web_app_url=WEB_APP_URL)


def test_keeps_only_the_template_of_an_invitation_once_sent() -> None:
    assert sent_payload(INVITATION_PAYLOAD) == {"template": "invitation"}


ACCESS_REQUEST_PAYLOAD = access_request_payload(
    to="camille@maisonlumen.fr",
    recipient_id=CAMILLE_ID,
    admin="Camille Roux",
    requester="Paul Garnier",
    requester_id=PAUL_ID,
    requester_email="paul@maisonlumen.fr",
    workspace="Maison Lumen",
)
"""Payload of the e-mail of the request of the Emails mockup."""


def test_writes_the_e_mail_of_a_request_of_the_editor_role() -> None:
    message = write_email(payload=ACCESS_REQUEST_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "camille@maisonlumen.fr"
    assert message.subject == "Paul Garnier demande l’accès rédacteur sur Fanal"
    assert read_text(message.text) == (
        "Bonjour Camille Roux,\n"
        "\n"
        "Paul Garnier demande l’accès rédacteur\n"
        "\n"
        "Paul Garnier (paul@maisonlumen.fr) lit les publications de l’espace Maison Lumen et "
        "demande l’accès rédacteur, pour en créer.\n"
        "\n"
        "Ouvrir l’équipe :\n"
        "https://fanal.issoufi.fr/comptes\n"
        "\n"
        "Pour accepter, choisissez « Rédacteur » dans la liste de son rôle. Sans réponse de "
        "votre part, rien ne change.\n"
        "\n"
        + footer(
            "Vous recevez cet e-mail parce que vous êtes administrateur de l’espace Maison Lumen."
        )
    )
    link = "https://fanal.issoufi.fr/comptes"
    assert html_blocks(message) == [
        ("p", "Bonjour Camille Roux,"),
        ("h1", "Paul Garnier demande l’accès rédacteur"),
        (
            "p",
            "Paul Garnier (paul@maisonlumen.fr) lit les publications de l’espace Maison Lumen et "
            "demande l’accès rédacteur, pour en créer.",
        ),
        fallback(link),
        (
            "p",
            "Pour accepter, choisissez « Rédacteur » dans la liste de son rôle. Sans réponse de "
            "votre part, rien ne change.",
        ),
        (
            "p",
            "Vous recevez cet e-mail parce que vous êtes administrateur de l’espace Maison Lumen.",
        ),
        SIGNATURE_BLOCK,
    ]
    assert read_html(message.html).links == html_links(label="Ouvrir l’équipe", link=link)


@pytest.mark.parametrize("key", ["to", "admin", "requester", "requester_email", "workspace"])
def test_refuses_a_request_payload_without_a_value(key: str) -> None:
    payload = {name: value for name, value in ACCESS_REQUEST_PAYLOAD.items() if name != key}

    with pytest.raises(InvalidEmailPayloadError):
        write_email(payload=payload, web_app_url=WEB_APP_URL)


def test_keeps_only_the_template_of_a_request_once_sent() -> None:
    assert sent_payload(ACCESS_REQUEST_PAYLOAD) == {"template": "access_request"}


ROLE_CHANGED_PAYLOAD = role_changed_payload(
    to="paul@maisonlumen.fr",
    recipient_id=PAUL_ID,
    name="Paul Garnier",
    admin="Camille Roux",
    admin_id=CAMILLE_ID,
    workspace="Maison Lumen",
    role=Role.EDITOR,
)
"""Payload of the e-mail to Paul once Camille made him an editor."""


def test_writes_the_e_mail_of_a_changed_role() -> None:
    message = write_email(payload=ROLE_CHANGED_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "paul@maisonlumen.fr"
    assert message.subject == "Votre rôle sur Fanal a changé"
    assert read_text(message.text) == (
        "Bonjour Paul Garnier,\n"
        "\n"
        "Vous êtes maintenant rédacteur\n"
        "\n"
        "Camille Roux a changé votre rôle dans l’espace Maison Lumen. Vous pouvez désormais "
        "écrire et programmer des publications.\n"
        "\n"
        "Ouvrir Fanal :\n"
        "https://fanal.issoufi.fr/\n"
        "\n"
        + footer("Vous recevez cet e-mail parce que vous êtes membre de l’espace Maison Lumen.")
    )
    link = "https://fanal.issoufi.fr/"
    assert html_blocks(message) == [
        ("p", "Bonjour Paul Garnier,"),
        ("h1", "Vous êtes maintenant rédacteur"),
        (
            "p",
            "Camille Roux a changé votre rôle dans l’espace Maison Lumen. Vous pouvez désormais "
            "écrire et programmer des publications.",
        ),
        fallback(link),
        ("p", "Vous recevez cet e-mail parce que vous êtes membre de l’espace Maison Lumen."),
        SIGNATURE_BLOCK,
    ]
    assert read_html(message.html).links == html_links(label="Ouvrir Fanal", link=link)


@pytest.mark.parametrize(
    ("role", "title", "abilities"),
    [
        (
            Role.ADMIN,
            "Vous êtes maintenant administrateur",
            "Vous pouvez désormais inviter des membres, gérer les comptes et valider les "
            "publications.",
        ),
        (
            Role.EDITOR,
            "Vous êtes maintenant rédacteur",
            "Vous pouvez désormais écrire et programmer des publications.",
        ),
        (
            Role.VIEWER,
            "Vous êtes maintenant lecteur",
            "Vous pouvez lire les publications de l’espace, sans en créer.",
        ),
    ],
)
def test_tells_the_new_role_and_what_it_allows(role: Role, title: str, abilities: str) -> None:
    payload = {**ROLE_CHANGED_PAYLOAD, "role": role.value}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert f"\n\n{title}\n\n" in read_text(message.text)
    assert f"Maison Lumen. {abilities}\n" in read_text(message.text)
    assert ("h1", title) in html_blocks(message)


@pytest.mark.parametrize(
    "payload",
    [
        {**ROLE_CHANGED_PAYLOAD, "role": "owner"},
        {**ROLE_CHANGED_PAYLOAD, "role": None},
        {key: value for key, value in ROLE_CHANGED_PAYLOAD.items() if key != "to"},
        {key: value for key, value in ROLE_CHANGED_PAYLOAD.items() if key != "name"},
        {key: value for key, value in ROLE_CHANGED_PAYLOAD.items() if key != "admin"},
        {key: value for key, value in ROLE_CHANGED_PAYLOAD.items() if key != "workspace"},
    ],
)
def test_refuses_a_role_payload_without_a_value(payload: dict[str, object]) -> None:
    with pytest.raises(InvalidEmailPayloadError):
        write_email(payload=payload, web_app_url=WEB_APP_URL)


def test_keeps_only_the_template_of_a_changed_role_once_sent() -> None:
    assert sent_payload(ROLE_CHANGED_PAYLOAD) == {"template": "role_changed"}


REVIEWED_POST_ID = uuid.UUID("0b7f8a64-4f1e-4c63-9a55-5d0c1f6e2a10")
"""Post that Hugo submitted and Camille reviewed."""

POST_APPROVED_PAYLOAD = post_approved_payload(
    to="hugo@maisonlumen.fr",
    recipient_id=HUGO_ID,
    name="Hugo Martin",
    reviewer="Camille Roux",
    reviewer_id=CAMILLE_ID,
    workspace="Maison Lumen",
    post_id=REVIEWED_POST_ID,
    post_name="Nouvelles suspensions",
)
"""Payload of the e-mail to Hugo once Camille approved his post, without a comment."""

CHANGES_REQUESTED_PAYLOAD = changes_requested_payload(
    to="hugo@maisonlumen.fr",
    recipient_id=HUGO_ID,
    name="Hugo Martin",
    reviewer="Camille Roux",
    reviewer_id=CAMILLE_ID,
    workspace="Maison Lumen",
    post_id=REVIEWED_POST_ID,
    post_name="Nouvelles suspensions",
    comment="Peux-tu préciser les horaires du dimanche et retirer le lien du texte X ?",
)
"""Payload of the e-mail to Hugo once Camille asked for changes on his post."""

SUBMITTER_REASON = (
    "Vous recevez cet e-mail parce que vous avez soumis cette publication dans l’espace "
    "Maison Lumen."
)
"""Reason of the e-mails of a decision."""


def test_writes_the_e_mail_of_an_approved_post_with_its_comment() -> None:
    payload = {**POST_APPROVED_PAYLOAD, "comment": "Parfait, merci pour la photo de l’atelier."}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert message.to == "hugo@maisonlumen.fr"
    assert message.subject == "Votre publication est validée"
    assert read_text(message.text) == (
        "Bonjour Hugo Martin,\n"
        "\n"
        "Publication validée\n"
        "\n"
        "Camille Roux a validé « Nouvelles suspensions ». Elle est programmée et partira à la "
        "date prévue.\n"
        "\n"
        "Son commentaire :\n"
        "\n"
        "« Parfait, merci pour la photo de l’atelier. »\n"
        "\n"
        "Voir la publication :\n"
        f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}\n"
        "\n" + footer(SUBMITTER_REASON)
    )
    link = f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}"
    assert html_blocks(message) == [
        ("p", "Bonjour Hugo Martin,"),
        ("h1", "Publication validée"),
        (
            "p",
            "Camille Roux a validé « Nouvelles suspensions ». Elle est programmée et partira à la "
            "date prévue.",
        ),
        ("p", "Son commentaire :"),
        ("blockquote", "Parfait, merci pour la photo de l’atelier."),
        fallback(link),
        ("p", SUBMITTER_REASON),
        SIGNATURE_BLOCK,
    ]
    assert read_html(message.html).links == html_links(label="Voir la publication", link=link)


def test_leaves_out_the_comment_block_of_an_approval_without_one() -> None:
    message = write_email(payload=POST_APPROVED_PAYLOAD, web_app_url=WEB_APP_URL)

    assert read_text(message.text) == (
        "Bonjour Hugo Martin,\n"
        "\n"
        "Publication validée\n"
        "\n"
        "Camille Roux a validé « Nouvelles suspensions ». Elle est programmée et partira à la "
        "date prévue.\n"
        "\n"
        "Voir la publication :\n"
        f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}\n"
        "\n" + footer(SUBMITTER_REASON)
    )
    assert html_blocks(message) == [
        ("p", "Bonjour Hugo Martin,"),
        ("h1", "Publication validée"),
        (
            "p",
            "Camille Roux a validé « Nouvelles suspensions ». Elle est programmée et partira à la "
            "date prévue.",
        ),
        fallback(f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}"),
        ("p", SUBMITTER_REASON),
        SIGNATURE_BLOCK,
    ]


def test_leaves_the_comment_out_of_the_payload_of_an_approval_without_one() -> None:
    assert "comment" not in POST_APPROVED_PAYLOAD
    assert (
        post_approved_payload(
            to="hugo@maisonlumen.fr",
            recipient_id=HUGO_ID,
            name="Hugo Martin",
            reviewer="Camille Roux",
            reviewer_id=CAMILLE_ID,
            workspace="Maison Lumen",
            post_id=REVIEWED_POST_ID,
            post_name="Nouvelles suspensions",
            comment="Parfait.",
        )["comment"]
        == "Parfait."
    )


def test_writes_the_e_mail_of_a_request_of_changes() -> None:
    message = write_email(payload=CHANGES_REQUESTED_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "hugo@maisonlumen.fr"
    assert message.subject == "Des modifications sont demandées sur votre publication"
    assert read_text(message.text) == (
        "Bonjour Hugo Martin,\n"
        "\n"
        "Modifications demandées\n"
        "\n"
        "Camille Roux demande des modifications sur « Nouvelles suspensions » :\n"
        "\n"
        "« Peux-tu préciser les horaires du dimanche et retirer le lien du texte X ? »\n"
        "\n"
        "La publication revient dans vos brouillons. Modifiez-la, puis soumettez-la de "
        "nouveau.\n"
        "\n"
        "Modifier la publication :\n"
        f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}\n"
        "\n" + footer(SUBMITTER_REASON)
    )
    link = f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}"
    assert html_blocks(message) == [
        ("p", "Bonjour Hugo Martin,"),
        ("h1", "Modifications demandées"),
        ("p", "Camille Roux demande des modifications sur « Nouvelles suspensions » :"),
        (
            "blockquote",
            "Peux-tu préciser les horaires du dimanche et retirer le lien du texte X ?",
        ),
        (
            "p",
            "La publication revient dans vos brouillons. Modifiez-la, puis soumettez-la de "
            "nouveau.",
        ),
        fallback(link),
        ("p", SUBMITTER_REASON),
        SIGNATURE_BLOCK,
    ]
    assert read_html(message.html).links == html_links(label="Modifier la publication", link=link)


def test_quotes_a_comment_as_written_and_escapes_it_in_the_html() -> None:
    comment = "Le prix <b>exact</b> & la teinte.\nÀ jeudi."
    payload = {**CHANGES_REQUESTED_PAYLOAD, "comment": comment}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert "\n\n« Le prix <b>exact</b> & la teinte.\nÀ jeudi. »\n\n" in read_text(message.text)
    assert ("blockquote", comment) in html_blocks(message)
    assert "Le prix &lt;b&gt;exact&lt;/b&gt; &amp; la teinte.<br>À jeudi.</blockquote>" in (
        message.html
    )
    assert "<b>exact</b>" not in message.html


@pytest.mark.parametrize(
    "payload",
    [
        *(
            {key: value for key, value in POST_APPROVED_PAYLOAD.items() if key != missing}
            for missing in ("to", "name", "reviewer", "workspace", "post_id", "post_name")
        ),
        *(
            {key: value for key, value in CHANGES_REQUESTED_PAYLOAD.items() if key != missing}
            for missing in (
                "to",
                "name",
                "reviewer",
                "workspace",
                "post_id",
                "post_name",
                "comment",
            )
        ),
        {**CHANGES_REQUESTED_PAYLOAD, "comment": None},
        {**POST_APPROVED_PAYLOAD, "post_id": "pas-un-uuid"},
        {**POST_APPROVED_PAYLOAD, "comment": 3},
    ],
)
def test_refuses_a_review_payload_without_a_value(payload: dict[str, object]) -> None:
    with pytest.raises(InvalidEmailPayloadError):
        write_email(payload=payload, web_app_url=WEB_APP_URL)


@pytest.mark.parametrize(
    ("payload", "template"),
    [(POST_APPROVED_PAYLOAD, "post_approved"), (CHANGES_REQUESTED_PAYLOAD, "changes_requested")],
)
def test_keeps_only_the_template_of_a_review_once_sent(
    payload: dict[str, object], template: str
) -> None:
    assert sent_payload(payload) == {"template": template}


@pytest.mark.parametrize(
    "payload",
    [
        PAYLOAD,
        FAILED_PAYLOAD,
        INVITATION_PAYLOAD,
        ACCESS_REQUEST_PAYLOAD,
        ROLE_CHANGED_PAYLOAD,
        POST_APPROVED_PAYLOAD,
        CHANGES_REQUESTED_PAYLOAD,
    ],
    ids=lambda payload: str(payload["template"]),
)
def test_writes_every_e_mail_as_a_whole_html_document(payload: dict[str, object]) -> None:
    message = write_email(payload=payload, web_app_url="http://localhost:5173")

    assert message.html.startswith(
        '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">'
    )
    assert message.html.endswith("</body>\n</html>\n")
    email = read_html(message.html)
    assert email.title == message.subject
    assert [tag for tag, _ in email.blocks].count("h1") == 1
    assert email.links[-1] == ("Confidentialité", "http://localhost:5173/confidentialite")
    assert email.images == [
        {
            "src": "http://localhost:5173/email-logo.png",
            "width": "28",
            "height": "28",
            "alt": "Fanal",
            "style": "display:block;border:0;outline:none",
        }
    ]
    assert read_text(message.text).endswith(
        "Confidentialité : http://localhost:5173/confidentialite\n"
    )


@pytest.mark.parametrize(
    ("payload", "key", "expected"),
    [
        (ROLE_CHANGED_PAYLOAD, "admin", "Un ancien membre a changé votre rôle dans l’espace"),
        (POST_APPROVED_PAYLOAD, "reviewer", "Un ancien membre a validé « Nouvelles suspensions »."),
        (
            CHANGES_REQUESTED_PAYLOAD,
            "reviewer",
            "Un ancien membre demande des modifications sur « Nouvelles suspensions »",
        ),
    ],
    ids=["role", "approval", "changes"],
)
def test_names_a_former_member_without_their_name(
    payload: dict[str, object], key: str, expected: str
) -> None:
    message = write_email(payload={**payload, key: None}, web_app_url=WEB_APP_URL)

    assert expected in read_text(message.text)
    assert any(expected in text for _, text in read_html(message.html).blocks)
    assert "Camille" not in message.subject + message.text + message.html


def test_names_the_workspace_alone_in_the_invitation_of_a_former_member() -> None:
    message = write_email(payload={**INVITATION_PAYLOAD, "inviter": None}, web_app_url=WEB_APP_URL)

    link = f"https://fanal.issoufi.fr/invitation?jeton={TOKEN}"
    assert message.to == "lea@maisonlumen.fr"
    assert message.subject == "Rejoignez Maison Lumen sur Fanal"
    assert read_text(message.text) == (
        "Bonjour,\n"
        "\n"
        "Rejoignez Maison Lumen sur Fanal\n"
        "\n"
        "L’espace Maison Lumen vous invite à le rejoindre sur Fanal, avec le rôle rédacteur : "
        "vous écrirez et programmerez des publications.\n"
        "\n"
        "Accepter l’invitation :\n"
        f"{link}\n"
        "\n"
        "Ce lien reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette "
        "invitation, ignorez cet e-mail.\n"
        "\n"
        + footer(
            "Vous recevez cet e-mail parce que votre adresse a été saisie dans Fanal pour "
            "rejoindre l’espace Maison Lumen."
        )
    )
    written = message.subject + message.text + message.html
    assert "Camille" not in written
    assert "ancien membre" not in written


@pytest.mark.parametrize(
    ("role", "sentence"),
    [
        (
            Role.EDITOR,
            "avec le rôle rédacteur : vous écrirez et programmerez des publications. Un "
            "administrateur relira vos publications avant leur envoi.",
        ),
        (
            Role.VIEWER,
            "avec le rôle lecteur : vous lirez les publications de l’espace, sans en créer. Un "
            "administrateur relira vos publications avant leur envoi.",
        ),
    ],
)
def test_keeps_the_role_and_the_review_in_the_invitation_of_a_former_member(
    role: Role, sentence: str
) -> None:
    payload = {
        **INVITATION_PAYLOAD,
        "inviter": None,
        "role": role.value,
        "requires_review": True,
    }

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert f"L’espace Maison Lumen vous invite à le rejoindre sur Fanal, {sentence}" in read_text(
        message.text
    )
