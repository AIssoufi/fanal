"""Tests of the e-mails written from the payloads of their jobs."""

import pytest

from fanal.application.emails.messages import (
    InvalidEmailPayloadError,
    password_reset_link,
    password_reset_payload,
    sent_payload,
    write_email,
)

WEB_APP_URL = "https://fanal.issoufi.fr"
"""Address of the web app in production."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the link of the tests."""

TOKEN_TO_ESCAPE = "a+b/c="  # noqa: S105 (token of the tests)
"""Token with characters that a query must escape."""

PAYLOAD = password_reset_payload(to="camille@maisonlumen.fr", name="Camille Roux", token=TOKEN)
"""Payload of the e-mail of a password reset link."""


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
