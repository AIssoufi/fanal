"""Tests of the e-mails written in the logs."""

import logging

import pytest

from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.application.emails.messages import EmailMessage

pytestmark = pytest.mark.anyio


async def test_writes_the_plain_text_of_the_e_mail_in_the_logs(
    caplog: pytest.LogCaptureFixture,
) -> None:
    caplog.set_level(logging.INFO, logger="fanal.adapters.email")
    message = EmailMessage(
        to="camille@maisonlumen.fr",
        subject="Choisir un nouveau mot de passe Fanal",
        text="Bonjour Camille Roux,\n\nhttp://localhost:5173/mot-de-passe-oublie?jeton=abc\n",
        html="<p>Bonjour Camille Roux,</p>",
    )

    await LoggingEmailSender().send(message)

    [record] = caplog.records
    assert record.levelno == logging.INFO
    assert record.getMessage() == (
        "E-mail to camille@maisonlumen.fr\n"
        "Subject: Choisir un nouveau mot de passe Fanal\n"
        "\n"
        "Bonjour Camille Roux,\n\nhttp://localhost:5173/mot-de-passe-oublie?jeton=abc\n"
    )
