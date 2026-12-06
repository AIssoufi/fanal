"""Tests of the common blocks of the e-mails and of their plain text."""

import pytest

from fanal.application.emails.layout import (
    NO_BREAK_SPACE,
    EmailButton,
    EmailContent,
    EmailQuote,
    greet,
    keep_french_punctuation,
    render_text,
)

NBSP = NO_BREAK_SPACE
"""Short name of the no-break space, for the expected texts."""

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
        f"Ouvrir{NBSP}:\n"
        "http://localhost:5173/\n"
        "\n"
        "Fanal\n"
        "\n"
        "--\n"
        "Vous recevez cet e-mail parce que …\n"
        "Fanal, démo technique d’Adam Issoufi\n"
        f"Confidentialité{NBSP}: http://localhost:5173/confidentialite\n"
    )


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

    assert f"Elle a écrit{NBSP}:\n\n«{NBSP}Ligne 1\nLigne 2{NBSP}»\n\nEnsuite.\n\n" in text
    assert f"Ensuite.\n\nOuvrir{NBSP}:\n" in text
    assert "http://localhost:5173/\n\nUne note.\n\nFanal\n\n--\n" in text


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("« Nouvelles suspensions »", f"«{NBSP}Nouvelles suspensions{NBSP}»"),
        ("navigateur :", f"navigateur{NBSP}:"),
        ("pas ? Copiez", f"pas{NBSP}? Copiez"),
        ("Attention ! Oui ; non", f"Attention{NBSP}! Oui{NBSP}; non"),
        ("Sans ponctuation", "Sans ponctuation"),
        ("", ""),
        ("deux  :", f"deux {NBSP}:"),
        ("--\nRaison.", "--\nRaison."),
        ("http://localhost:5173/?a=1", "http://localhost:5173/?a=1"),
    ],
    ids=[
        "quotes",
        "colon",
        "question mark",
        "exclamation and semicolon",
        "no punctuation",
        "empty",
        "two spaces",
        "footer separator",
        "link",
    ],
)
def test_keeps_french_punctuation_with_its_word(text: str, expected: str) -> None:
    assert keep_french_punctuation(text) == expected


def test_keeps_a_quoted_post_with_its_name_in_the_plain_text() -> None:
    content = EmailContent(
        greeting="Bonjour Hugo Martin,",
        title="Publication validée",
        sentences="Camille Roux a validé « Arrivage du jeudi ».",
        button=EmailButton(label="Voir la publication", link="http://localhost:5173/publier/1"),
        reason="Raison.",
    )

    text = render_text(content=content, web_app_url=WEB_APP_URL)

    assert f"a validé «{NBSP}Arrivage du jeudi{NBSP}».\n" in text
    assert f"Voir la publication{NBSP}:\nhttp://localhost:5173/publier/1\n" in text
    assert " :" not in text
