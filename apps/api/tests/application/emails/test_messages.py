"""Tests of the e-mails written from the payloads of their jobs."""

import uuid

import pytest

from fanal.application.emails.messages import (
    POST_START_LENGTH,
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

WEB_APP_URL = "https://fanal.issoufi.fr"
"""Address of the web app in production."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the link of the tests."""

TOKEN_TO_ESCAPE = "a+b/c="  # noqa: S105 (token of the tests)
"""Token with characters that a query must escape."""

PAYLOAD = password_reset_payload(to="camille@maisonlumen.fr", name="Camille Roux", token=TOKEN)
"""Payload of the e-mail of a password reset link."""

POST_ID = uuid.UUID("6f1c2b9e-3d4a-4f5b-8c7d-9e0a1b2c3d4e")
"""Id of the failed post of the tests."""

FAILED_PAYLOAD = publish_failed_payload(
    to="camille@maisonlumen.fr",
    name="Camille Roux",
    post_id=POST_ID,
    post_name="Arrivage du jeudi",
    networks=[Network.FACEBOOK, Network.X],
)
"""Payload of the e-mail of a post that failed on Facebook and X."""


def test_writes_the_e_mail_of_a_password_reset_link() -> None:
    message = write_email(payload=PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "camille@maisonlumen.fr"
    assert message.subject == "Choisir un nouveau mot de passe Fanal"
    assert message.text == (
        "Bonjour Camille Roux,\n"
        "\n"
        "Pour choisir un nouveau mot de passe, ouvrez ce lien :\n"
        f"https://fanal.issoufi.fr/mot-de-passe-oublie?jeton={TOKEN}\n"
        "\n"
        "Il reste valable une heure et ne sert qu’une fois. Si vous n’avez rien demandé, "
        "ignorez ce message : votre mot de passe ne change pas.\n"
        "\n"
        "Fanal\n"
    )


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

    assert message.to == "camille@maisonlumen.fr"
    assert message.subject == "Votre publication n’est pas partie sur Facebook et X"
    assert message.text == (
        "Bonjour Camille Roux,\n"
        "\n"
        "Fanal n’a pas pu publier « Arrivage du jeudi » sur Facebook et X, malgré 5 "
        "tentatives.\n"
        "\n"
        "Pour lire la réponse du réseau et réessayer, ouvrez ce lien :\n"
        f"https://fanal.issoufi.fr/publier/{POST_ID}\n"
        "\n"
        "Fanal\n"
    )
    assert sent_payload(FAILED_PAYLOAD) == {"template": "publish_failed"}


@pytest.mark.parametrize(
    "payload",
    [
        {**FAILED_PAYLOAD, "networks": []},
        {**FAILED_PAYLOAD, "networks": "x"},
        {**FAILED_PAYLOAD, "networks": ["x", "myspace"]},
        {**FAILED_PAYLOAD, "post_id": "demain"},
        {key: value for key, value in FAILED_PAYLOAD.items() if key != "post_id"},
        {key: value for key, value in FAILED_PAYLOAD.items() if key != "post_name"},
    ],
    ids=["no network", "networks not a list", "unknown network", "bad id", "no id", "no name"],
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
    workspace="Maison Lumen",
    role=Role.EDITOR,
    token=TOKEN,
)
"""Payload of the e-mail of the invitation of the InviteMember mockup."""


def test_writes_the_e_mail_of_an_invitation() -> None:
    message = write_email(payload=INVITATION_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "lea@maisonlumen.fr"
    assert message.subject == "Camille Roux vous invite sur Fanal"
    assert message.text == (
        "Bonjour,\n"
        "\n"
        "Camille Roux vous invite à rejoindre l’espace Maison Lumen sur Fanal, avec le rôle "
        "rédacteur.\n"
        "\n"
        "Pour accepter l’invitation, ouvrez ce lien :\n"
        f"https://fanal.issoufi.fr/invitation?jeton={TOKEN}\n"
        "\n"
        "Il reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette "
        "invitation, ignorez ce message.\n"
        "\n"
        "Fanal\n"
    )


@pytest.mark.parametrize(
    ("role", "name"),
    [(Role.ADMIN, "administrateur"), (Role.EDITOR, "rédacteur"), (Role.VIEWER, "lecteur")],
)
def test_names_the_role_of_the_invitation(role: Role, name: str) -> None:
    payload = {**INVITATION_PAYLOAD, "role": role.value}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert f"avec le rôle {name}." in message.text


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
    admin="Camille Roux",
    requester="Inès Leroy",
    requester_email="ines@maisonlumen.fr",
    workspace="Maison Lumen",
)
"""Payload of the e-mail of the request of the AccessDenied mockup."""


def test_writes_the_e_mail_of_a_request_of_the_editor_role() -> None:
    message = write_email(payload=ACCESS_REQUEST_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "camille@maisonlumen.fr"
    assert message.subject == "Inès Leroy demande l’accès rédacteur sur Fanal"
    assert message.text == (
        "Bonjour Camille Roux,\n"
        "\n"
        "Inès Leroy (ines@maisonlumen.fr) a un accès en lecture à l’espace Maison Lumen et "
        "demande l’accès rédacteur, pour créer des publications.\n"
        "\n"
        "Pour lui répondre, ouvrez l’équipe :\n"
        "https://fanal.issoufi.fr/comptes\n"
        "\n"
        "Fanal\n"
    )


@pytest.mark.parametrize("key", ["to", "admin", "requester", "requester_email", "workspace"])
def test_refuses_a_request_payload_without_a_value(key: str) -> None:
    payload = {name: value for name, value in ACCESS_REQUEST_PAYLOAD.items() if name != key}

    with pytest.raises(InvalidEmailPayloadError):
        write_email(payload=payload, web_app_url=WEB_APP_URL)


def test_keeps_only_the_template_of_a_request_once_sent() -> None:
    assert sent_payload(ACCESS_REQUEST_PAYLOAD) == {"template": "access_request"}


ROLE_CHANGED_PAYLOAD = role_changed_payload(
    to="ines@maisonlumen.fr",
    name="Inès Leroy",
    admin="Camille Roux",
    workspace="Maison Lumen",
    role=Role.EDITOR,
)
"""Payload of the e-mail to Inès once Camille made her an editor."""


def test_writes_the_e_mail_of_a_changed_role() -> None:
    message = write_email(payload=ROLE_CHANGED_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "ines@maisonlumen.fr"
    assert message.subject == "Votre rôle sur Fanal a changé"
    assert message.text == (
        "Bonjour Inès Leroy,\n"
        "\n"
        "Camille Roux a changé votre rôle dans l’espace Maison Lumen : vous êtes maintenant "
        "rédacteur.\n"
        "\n"
        "Pour ouvrir Fanal :\n"
        "https://fanal.issoufi.fr/\n"
        "\n"
        "Fanal\n"
    )


@pytest.mark.parametrize(
    ("role", "name"),
    [(Role.ADMIN, "administrateur"), (Role.EDITOR, "rédacteur"), (Role.VIEWER, "lecteur")],
)
def test_names_the_new_role(role: Role, name: str) -> None:
    payload = {**ROLE_CHANGED_PAYLOAD, "role": role.value}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert f"vous êtes maintenant {name}." in message.text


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
    name="Hugo Martin",
    reviewer="Camille Roux",
    post_id=REVIEWED_POST_ID,
    post_name="Nouvelles suspensions",
)
"""Payload of the e-mail to Hugo once Camille approved his post."""

CHANGES_REQUESTED_PAYLOAD = changes_requested_payload(
    to="hugo@maisonlumen.fr",
    name="Hugo Martin",
    reviewer="Camille Roux",
    post_id=REVIEWED_POST_ID,
    post_name="Nouvelles suspensions",
    comment="Ajoutez le prix des suspensions.\nEt la teinte de la photo.",
)
"""Payload of the e-mail to Hugo once Camille asked for changes on his post."""


def test_writes_the_e_mail_of_an_approved_post() -> None:
    message = write_email(payload=POST_APPROVED_PAYLOAD, web_app_url=WEB_APP_URL)

    assert message.to == "hugo@maisonlumen.fr"
    assert message.subject == "Votre publication est validée"
    assert message.text == (
        "Bonjour Hugo Martin,\n"
        "\n"
        "Camille Roux a validé « Nouvelles suspensions ». Elle est programmée et partira à la "
        "date prévue.\n"
        "\n"
        "Pour la retrouver :\n"
        f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}\n"
        "\n"
        "Fanal\n"
    )


def test_quotes_the_comment_of_an_approval() -> None:
    payload = {**POST_APPROVED_PAYLOAD, "comment": "Parfait, merci Hugo.\nÀ jeudi."}

    message = write_email(payload=payload, web_app_url=WEB_APP_URL)

    assert message.text == (
        "Bonjour Hugo Martin,\n"
        "\n"
        "Camille Roux a validé « Nouvelles suspensions ». Elle est programmée et partira à la "
        "date prévue.\n"
        "\n"
        "Son commentaire :\n"
        "\n"
        "Parfait, merci Hugo.\n"
        "À jeudi.\n"
        "\n"
        "Pour la retrouver :\n"
        f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}\n"
        "\n"
        "Fanal\n"
    )


def test_leaves_the_comment_out_of_the_payload_of_an_approval_without_one() -> None:
    assert "comment" not in POST_APPROVED_PAYLOAD
    assert (
        post_approved_payload(
            to="hugo@maisonlumen.fr",
            name="Hugo Martin",
            reviewer="Camille Roux",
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
    assert message.text == (
        "Bonjour Hugo Martin,\n"
        "\n"
        "Camille Roux demande des modifications sur « Nouvelles suspensions » :\n"
        "\n"
        "Ajoutez le prix des suspensions.\n"
        "Et la teinte de la photo.\n"
        "\n"
        "La publication revient dans vos brouillons. Modifiez-la puis soumettez-la de nouveau :\n"
        f"https://fanal.issoufi.fr/publier/{REVIEWED_POST_ID}\n"
        "\n"
        "Fanal\n"
    )


@pytest.mark.parametrize(
    "payload",
    [
        *(
            {key: value for key, value in POST_APPROVED_PAYLOAD.items() if key != missing}
            for missing in ("to", "name", "reviewer", "post_id", "post_name")
        ),
        *(
            {key: value for key, value in CHANGES_REQUESTED_PAYLOAD.items() if key != missing}
            for missing in ("to", "name", "reviewer", "post_id", "post_name", "comment")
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
