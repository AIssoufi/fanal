"""Tests of the common layout of the e-mails, in plain text and in HTML."""

import pytest

from fanal.application.emails.layout import (
    EmailButton,
    EmailContent,
    EmailQuote,
    greet,
    render_html,
    render_text,
)

WEB_APP_URL = "http://localhost:5173"
"""Address of the web app on a developer's machine."""

BARE = EmailContent(
    greeting="Bonjour,",
    title="Titre",
    sentences="Une phrase.",
    button=EmailButton(label="Ouvrir", link="http://localhost:5173/"),
    reason="Vous recevez cet e-mail parce que …",
)
"""E-mail without any of the optional blocks."""


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("Camille Roux", "Bonjour Camille Roux,"),
        ("  Camille Roux ", "Bonjour Camille Roux,"),
        (None, "Bonjour,"),
        ("", "Bonjour,"),
        ("   ", "Bonjour,"),
    ],
)
def test_greets_the_person_by_name_when_it_is_known(name: str | None, expected: str) -> None:
    assert greet(name) == expected


def test_writes_an_e_mail_without_its_optional_blocks() -> None:
    assert render_text(content=BARE, web_app_url=WEB_APP_URL) == (
        "Bonjour,\n"
        "\n"
        "Titre\n"
        "\n"
        "Une phrase.\n"
        "\n"
        "Ouvrir :\n"
        "http://localhost:5173/\n"
        "\n"
        "Fanal\n"
        "\n"
        "--\n"
        "Vous recevez cet e-mail parce que …\n"
        "Fanal, démo technique d’Adam Issoufi\n"
        "Confidentialité : http://localhost:5173/confidentialite\n"
    )
    html = render_html(content=BARE, subject="Sujet", web_app_url=WEB_APP_URL)
    assert "<blockquote>" not in html
    assert html.count("<p>") == 7


def test_quotes_a_text_without_a_label_under_its_sentence() -> None:
    content = EmailContent(
        greeting="Bonjour,",
        title="Titre",
        sentences="Elle a écrit :",
        quote=EmailQuote(text="Ligne 1\nLigne 2"),
        after="Ensuite.",
        button=EmailButton(label="Ouvrir", link="http://localhost:5173/"),
        note="Une note.",
        reason="Raison.",
    )

    text = render_text(content=content, web_app_url=WEB_APP_URL)

    assert "Elle a écrit :\n\n« Ligne 1\nLigne 2 »\n\nEnsuite.\n\nOuvrir :\n" in text
    assert "http://localhost:5173/\n\nUne note.\n\nFanal\n\n--\n" in text


def test_escapes_every_value_of_the_html() -> None:
    content = EmailContent(
        greeting="Bonjour <Camille>,",
        title="Titre & co",
        sentences='Une "phrase".',
        button=EmailButton(label="Ouvrir <ici>", link='http://localhost:5173/?a=1&b="2"'),
        reason="Raison.",
    )

    html = render_html(content=content, subject="Sujet <1>", web_app_url=WEB_APP_URL)

    assert "<title>Sujet &lt;1&gt;</title>" in html
    assert "<p>Bonjour &lt;Camille&gt;,</p>" in html
    assert "<h1>Titre &amp; co</h1>" in html
    assert "<p>Une &quot;phrase&quot;.</p>" in html
    assert '<a href="http://localhost:5173/?a=1&amp;b=&quot;2&quot;">Ouvrir &lt;ici&gt;</a>' in html
