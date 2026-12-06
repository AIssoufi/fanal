"""HTML of the e-mails of Fanal, from the EmailTemplate mockup.

Messaging clients read HTML of another age: the layout is made of tables, 600 px wide, with
inline styles in the colors of the tokens and fonts that fall back on Arial or Helvetica. The
head only adds the rules of the screens under 480 px, which the clients that ignore them do not
need: the e-mail shrinks there anyway. The blocks are those of the plain text, in the same order.
"""

import re
from html import escape

from fanal.application.emails import style
from fanal.application.emails.layout import (
    FOOTER_SIGNATURE,
    PRIVACY_LABEL,
    SIGNATURE,
    EmailContent,
    privacy_link,
)

LINK_FALLBACK = "Le bouton ne s’ouvre pas ? Copiez ce lien dans votre navigateur :"
"""Sentence above the link of the button, written in clear."""

FOOTER_SPACER = " · "
"""Separator of the signature and the privacy link in the footer."""

LOGO_ALT = "Fanal"
"""Alternative text of the logo, from the EmailTemplate mockup."""

PRESENTATION = 'role="presentation" cellpadding="0" cellspacing="0" border="0"'
"""Attributes of a layout table, which screen readers skip."""

NARROW_RULES = f"""@media only screen and (max-width: {style.NARROW_SCREEN}px) {{
  .fanal-page {{ padding: {style.SPACE_4}px 0 !important; }}
  .fanal-card {{
    padding: {style.SPACE_6}px {style.SPACE_5}px !important;
    border-radius: 0 !important;
    border-left: 0 !important;
    border-right: 0 !important;
  }}
  .fanal-header, .fanal-footer {{
    padding-left: {style.SPACE_5}px !important;
    padding-right: {style.SPACE_5}px !important;
  }}
  .fanal-title {{
    font-size: {style.NARROW_TITLE.font_size}px !important;
    line-height: {style.NARROW_TITLE.line_height}px !important;
  }}
  .fanal-button {{ width: 100% !important; }}
  .fanal-button a {{ display: block !important; }}
}}"""
"""Rules of the screens under 480 px: smaller margins, the card over the whole width, the button
over the whole width and the title at 21 px."""


def css(*declarations: str) -> str:
    """Return inline CSS declarations joined by semicolons."""
    return ";".join(declarations)


FRENCH_SPACES = re.compile(r"(?<=«) | (?=[»:;!?])")
"""Spaces after « and before », :, ;, ! and ?, which French typography never ends a line on."""

NO_BREAK_SPACE = "&nbsp;"
"""Space that keeps the words on both sides on the same line."""


def keep_french_punctuation(text: str) -> str:
    """Return an escaped text whose spaces around French punctuation do not break, so that a
    narrow screen never leaves « or : alone at the start or the end of a line."""
    return FRENCH_SPACES.sub(NO_BREAK_SPACE, text)


def html_text(text: str) -> str:
    """Return a text escaped for HTML, its line breaks kept as `<br>` and its French punctuation
    kept with its word."""
    return "<br>".join(keep_french_punctuation(escape(line)) for line in text.split("\n"))


def html_link(*, link: str, label: str, link_style: str) -> str:
    """Return an HTML link, its address and its label escaped."""
    return f'<a href="{escape(link)}" style="{link_style}">{escape(label)}</a>'


def paragraph(*, text: str, paragraph_style: str) -> str:
    """Return a paragraph of the card, its text escaped."""
    return f'<p style="{paragraph_style}">{html_text(text)}</p>'


def text_style(
    *, text: style.TextStyle, color: str, margin: str, family: str = style.FONT_SANS
) -> str:
    """Return the inline style of a text: its family, type style, color and margin."""
    return css(f"margin:{margin}", f"font-family:{family}", text.css, f"color:{color}")


def render_header(web_app_url: str) -> str:
    """Return the row of the logo and the word Fanal, above the card."""
    logo = (
        f'<img src="{escape(web_app_url + style.LOGO_PATH)}" width="{style.LOGO_SIZE}" '
        f'height="{style.LOGO_SIZE}" alt="{LOGO_ALT}" '
        f'style="{css("display:block", "border:0", "outline:none")}">'
    )
    wordmark_style = text_style(
        text=style.WORDMARK, color=style.INK, margin="0", family=style.FONT_DISPLAY
    )
    logo_cell_style = css(f"padding:0 {style.SPACE_2}px 0 0", "vertical-align:middle")
    return (
        f'<tr><td class="fanal-header" style="{css(f"padding:0 0 {style.SPACE_5}px")}">'
        f"<table {PRESENTATION}><tr>"
        f'<td style="{logo_cell_style}">{logo}</td>'
        f'<td style="{css("vertical-align:middle", wordmark_style)}">{escape(SIGNATURE)}</td>'
        "</tr></table></td></tr>"
    )


def render_quote(content: EmailContent) -> str:
    """Return the quoted text and its label, or nothing without a quote."""
    quote = content.quote
    if quote is None:
        return ""
    label = ""
    if quote.label:
        label_style = text_style(
            text=style.LABEL, color=style.INK_SOFT, margin=f"0 0 {style.SPACE_2}px"
        )
        label = paragraph(text=quote.label, paragraph_style=label_style)
    quote_style = css(
        f"margin:0 0 {style.SPACE_5}px",
        f"padding:{style.SPACE_3}px {style.SPACE_4}px",
        f"border:{style.BORDER_WIDTH}px solid {style.BORDER}",
        f"border-radius:{style.RADIUS_MD}px",
        f"background:{style.GROUND}",
        f"font-family:{style.FONT_SANS}",
        style.BODY_LG.css,
        f"color:{style.INK}",
    )
    return f'{label}<blockquote style="{quote_style}">{html_text(quote.text)}</blockquote>'


def render_button(content: EmailContent) -> str:
    """Return the button, a table whose cell keeps its color where a link would lose it, then
    its link in clear."""
    button = content.button
    link_style = css(
        "display:inline-block",
        f"padding:0 {style.SPACE_6}px",
        f"font-family:{style.FONT_SANS}",
        f"font-size:{style.BODY_LG.font_size}px",
        f"line-height:{style.BUTTON_HEIGHT}px",
        f"font-weight:{style.BUTTON_WEIGHT}",
        f"color:{style.ON_ACCENT}",
        "text-align:center",
        "text-decoration:none",
        f"border-radius:{style.RADIUS_MD}px",
    )
    cell_style = css(f"border-radius:{style.RADIUS_MD}px", f"background:{style.ACCENT}")
    fallback_style = text_style(
        text=style.SMALL, color=style.INK_MUTED, margin=f"{style.SPACE_4}px 0 0"
    )
    clear_link_style = css(f"color:{style.ACCENT}", "word-break:break-all")
    clear_link = html_link(link=button.link, label=button.link, link_style=clear_link_style)
    return (
        f'<table class="fanal-button" {PRESENTATION}><tr>'
        f'<td align="center" bgcolor="{style.ACCENT}" style="{cell_style}">'
        f"{html_link(link=button.link, label=button.label, link_style=link_style)}"
        "</td></tr></table>"
        f'<p style="{fallback_style}">{html_text(LINK_FALLBACK)}<br>{clear_link}</p>'
    )


def render_card(content: EmailContent) -> str:
    """Return the card: greeting, title, sentences, quote, sentence after, button and note."""
    soft = text_style(text=style.BODY_LG, color=style.INK_SOFT, margin=f"0 0 {style.SPACE_4}px")
    title_style = text_style(
        text=style.DISPLAY_MD,
        color=style.INK,
        margin=f"0 0 {style.SPACE_4}px",
        family=style.FONT_DISPLAY,
    )
    parts = [
        paragraph(
            text=content.greeting,
            paragraph_style=text_style(
                text=style.BODY_LG, color=style.INK_SOFT, margin=f"0 0 {style.SPACE_2}px"
            ),
        ),
        f'<h1 class="fanal-title" style="{title_style}">{html_text(content.title)}</h1>',
        paragraph(text=content.sentences, paragraph_style=soft),
        render_quote(content),
    ]
    if content.after:
        after_style = text_style(
            text=style.BODY_LG, color=style.INK_SOFT, margin=f"0 0 {style.SPACE_5}px"
        )
        parts.append(paragraph(text=content.after, paragraph_style=after_style))
    parts.append(render_button(content))
    if content.note:
        note_style = text_style(
            text=style.SMALL, color=style.INK_MUTED, margin=f"{style.SPACE_5}px 0 0"
        )
        parts.append(paragraph(text=content.note, paragraph_style=note_style))
    card_style = css(
        f"padding:{style.SPACE_8}px",
        f"background:{style.SURFACE}",
        f"border:{style.BORDER_WIDTH}px solid {style.BORDER}",
        f"border-radius:{style.RADIUS_XL}px",
    )
    return f'<tr><td class="fanal-card" style="{card_style}">{"".join(parts)}</td></tr>'


def render_footer(*, content: EmailContent, web_app_url: str) -> str:
    """Return the footer under the card: the reason of the e-mail, the signature and the link to
    the privacy policy."""
    footer_style = css(f"padding:{style.SPACE_5}px {style.SPACE_2}px 0")
    reason_style = text_style(
        text=style.CAPTION, color=style.INK_MUTED, margin=f"0 0 {style.SPACE_2}px"
    )
    signature_style = text_style(text=style.CAPTION, color=style.INK_MUTED, margin="0")
    privacy = html_link(
        link=privacy_link(web_app_url),
        label=PRIVACY_LABEL,
        link_style=css(f"color:{style.INK_MUTED}"),
    )
    return (
        f'<tr><td class="fanal-footer" style="{footer_style}">'
        f"{paragraph(text=content.reason, paragraph_style=reason_style)}"
        f'<p style="{signature_style}">{escape(FOOTER_SIGNATURE)}{FOOTER_SPACER}{privacy}</p>'
        "</td></tr>"
    )


def render_html(*, content: EmailContent, subject: str, web_app_url: str) -> str:
    """Return the HTML of an e-mail: the logo, the card of its blocks and the footer, each value
    escaped.

    Args:
        content: Blocks of the e-mail.
        subject: Subject of the e-mail, as the title of the document.
        web_app_url: Address of the web app, for the logo and the link to the privacy policy.
    """
    page_style = css(f"padding:{style.SPACE_8}px {style.SPACE_6}px", f"background:{style.GROUND}")
    body_style = css("margin:0", "padding:0", f"background:{style.GROUND}")
    rows = "".join(
        [
            render_header(web_app_url),
            render_card(content),
            render_footer(content=content, web_app_url=web_app_url),
        ]
    )
    return (
        "<!DOCTYPE html>\n"
        '<html lang="fr">\n'
        "<head>\n"
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<meta name="color-scheme" content="light">\n'
        f"<title>{escape(subject)}</title>\n"
        f"<style>\n{NARROW_RULES}\n</style>\n"
        "</head>\n"
        f'<body style="{body_style}">\n'
        f'<table width="100%" {PRESENTATION} style="{css(f"background:{style.GROUND}")}"><tr>'
        f'<td align="center" class="fanal-page" style="{page_style}">'
        f'<table width="{style.EMAIL_WIDTH}" {PRESENTATION} '
        f'style="{css("width:100%", f"max-width:{style.EMAIL_WIDTH}px")}">'
        f"{rows}"
        "</table></td></tr></table>\n"
        "</body>\n"
        "</html>\n"
    )
