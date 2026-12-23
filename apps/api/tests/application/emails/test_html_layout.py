"""Tests of the HTML of the e-mails: tables, inline styles in the colors of the tokens, rules of
the narrow screens and escaped values."""

import re

import pytest

from fanal.application.emails import style
from fanal.application.emails.html_layout import keep_french_punctuation, render_html
from fanal.application.emails.layout import EmailButton, EmailContent, EmailQuote
from tests.application.emails.html_reading import read_html

WEB_APP_URL = "http://localhost:5173"
"""Address of the web app on a developer's machine."""

FULL = EmailContent(
    greeting="Bonjour Hugo Martin,",
    title="Modifications demandées",
    sentences="Camille Roux demande des modifications sur « Nouvelles suspensions » :",
    quote=EmailQuote(text="Ligne 1\nLigne 2", label="Son commentaire :"),
    after="Modifiez-la, puis soumettez-la de nouveau.",
    button=EmailButton(label="Modifier la publication", link="http://localhost:5173/publier/1"),
    note="Une note.",
    reason="Vous recevez cet e-mail parce que …",
)
"""E-mail with every block."""

BARE = EmailContent(
    greeting="Bonjour,",
    title="Titre",
    sentences="Une phrase.",
    button=EmailButton(label="Ouvrir", link="http://localhost:5173/"),
    reason="Raison.",
)
"""E-mail without any of the optional blocks."""

HEX_COLOR = re.compile(r"#[0-9A-Fa-f]{6}\b")
"""A color written in hexadecimal."""


def test_writes_every_block_in_the_order_of_the_mockup() -> None:
    html = render_html(content=FULL, subject="Sujet", web_app_url=WEB_APP_URL)

    email = read_html(html)
    assert email.title == "Sujet"
    assert email.blocks == [
        ("p", "Bonjour Hugo Martin,"),
        ("h1", "Modifications demandées"),
        ("p", "Camille Roux demande des modifications sur « Nouvelles suspensions » :"),
        ("p", "Son commentaire :"),
        ("blockquote", "Ligne 1\nLigne 2"),
        ("p", "Modifiez-la, puis soumettez-la de nouveau."),
        (
            "p",
            "Le bouton ne s’ouvre pas ? Copiez ce lien dans votre navigateur :\n"
            "http://localhost:5173/publier/1",
        ),
        ("p", "Une note."),
        ("p", "Vous recevez cet e-mail parce que …"),
        ("p", "Fanal, démo technique d’Adam Issoufi · Confidentialité"),
    ]
    assert email.links == [
        ("Modifier la publication", "http://localhost:5173/publier/1"),
        ("http://localhost:5173/publier/1", "http://localhost:5173/publier/1"),
        ("Confidentialité", "http://localhost:5173/confidentialite"),
    ]


def test_leaves_out_the_optional_blocks() -> None:
    html = render_html(content=BARE, subject="Sujet", web_app_url=WEB_APP_URL)

    assert [tag for tag, _ in read_html(html).blocks] == ["p", "h1", "p", "p", "p", "p"]
    assert "<blockquote" not in html


def test_lays_the_e_mail_out_in_tables_600_px_wide() -> None:
    html = render_html(content=FULL, subject="Sujet", web_app_url=WEB_APP_URL)

    assert '<table width="600" role="presentation"' in html
    assert "max-width:600px" in html
    assert html.count("<table") == html.count("</table>") == 4
    assert 'role="presentation"' in html
    assert "<div" not in html
    assert "<svg" not in html


def test_shows_the_logo_as_a_png_with_its_alternative_text() -> None:
    html = render_html(content=BARE, subject="Sujet", web_app_url="https://fanal.issoufi.fr")

    assert read_html(html).images == [
        {
            "src": "https://fanal.issoufi.fr/email-logo.png",
            "width": "28",
            "height": "28",
            "alt": "Fanal",
            "style": "display:block;border:0;outline:none",
        }
    ]


def test_writes_only_the_colors_of_the_tokens() -> None:
    html = render_html(content=FULL, subject="Sujet", web_app_url=WEB_APP_URL)

    assert set(HEX_COLOR.findall(html)) == set(style.COLORS.values())


def test_falls_back_on_arial_and_helvetica() -> None:
    html = render_html(content=FULL, subject="Sujet", web_app_url=WEB_APP_URL)

    families = set(re.findall(r"font-family:([^;\"]+)", html))
    assert families == {
        "Inter, Arial, Helvetica, sans-serif",
        "'Space Grotesk', Arial, Helvetica, sans-serif",
    }


def test_spaces_the_letters_of_the_word_fanal_only() -> None:
    html = render_html(content=FULL, subject="Sujet", web_app_url=WEB_APP_URL)

    assert re.findall(r'letter-spacing:([^;"]+)[^>]*>([^<]*)<', html) == [("-0.01em", "Fanal")]


def test_gives_the_button_its_height_and_the_accent_color() -> None:
    html = render_html(content=BARE, subject="Sujet", web_app_url=WEB_APP_URL)

    assert '<table class="fanal-button"' in html
    assert 'bgcolor="#0F6B60"' in html
    assert "line-height:48px" in html
    assert html.count("<a ") == 3


def test_keeps_the_corners_of_the_card_with_a_margin_of_16_px_under_480_px() -> None:
    html = render_html(content=BARE, subject="Sujet", web_app_url=WEB_APP_URL)

    rules = html[html.index("<style>") : html.index("</style>")]
    assert "@media only screen and (max-width: 480px)" in rules
    assert ".fanal-page { padding: 20px 16px !important; }" in rules
    assert ".fanal-card { padding: 20px !important; }" in rules
    assert "font-size: 20px !important;" in rules
    assert "line-height: 26px !important;" in rules
    assert "border-radius" not in rules
    assert "border-left" not in rules
    assert ".fanal-button { width: 100% !important; }" in rules
    assert ".fanal-button a { display: block !important; }" in rules
    for name in ("fanal-page", "fanal-card", "fanal-title"):
        assert f'class="{name}"' in html


def test_escapes_every_value() -> None:
    content = EmailContent(
        greeting="Bonjour <Camille>,",
        title="Titre & co",
        sentences='Une "phrase".',
        quote=EmailQuote(text="<script>alert(1)</script>", label="<b>Libellé</b>"),
        button=EmailButton(label="Ouvrir <ici>", link='http://localhost:5173/?a=1&b="2"'),
        note="<i>Note</i>",
        reason="<u>Raison</u>",
    )

    html = render_html(content=content, subject="Sujet <1>", web_app_url=WEB_APP_URL)

    email = read_html(html)
    assert email.title == "Sujet <1>"
    assert ("p", "Bonjour <Camille>,") in email.blocks
    assert ("h1", "Titre & co") in email.blocks
    assert ("blockquote", "<script>alert(1)</script>") in email.blocks
    assert ("Ouvrir <ici>", 'http://localhost:5173/?a=1&b="2"') in email.links
    for raw in ("<Camille>", "<script>", "<b>", "<i>", "<u>", 'b="2"'):
        assert raw not in html


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("« Nouvelles suspensions »", "«&nbsp;Nouvelles suspensions&nbsp;»"),
        ("navigateur :", "navigateur&nbsp;:"),
        ("pas ? Copiez", "pas&nbsp;? Copiez"),
        ("Attention ! Oui ; non", "Attention&nbsp;! Oui&nbsp;; non"),
        ("Tom &amp; Jerry", "Tom &amp; Jerry"),
        ("Sans ponctuation", "Sans ponctuation"),
        ("", ""),
        ("deux  :", "deux &nbsp;:"),
    ],
    ids=[
        "quotes",
        "colon",
        "question mark",
        "exclamation and semicolon",
        "escaped ampersand",
        "no punctuation",
        "empty",
        "two spaces",
    ],
)
def test_keeps_french_punctuation_with_its_word(text: str, expected: str) -> None:
    assert keep_french_punctuation(text) == expected


def test_keeps_the_quotes_with_the_name_of_a_post_on_a_narrow_screen() -> None:
    html = render_html(content=FULL, subject="Sujet", web_app_url=WEB_APP_URL)

    assert "sur «&nbsp;Nouvelles suspensions&nbsp;»&nbsp;:</p>" in html
