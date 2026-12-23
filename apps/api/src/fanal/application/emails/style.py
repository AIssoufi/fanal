"""Values of the design tokens that the HTML of the e-mails writes in its inline styles.

A messaging client reads neither the theme of the web app nor CSS variables, and the image of the
API holds no copy of `docs/design-system/tokens.json`: the values are copied here, in the light
theme, and a test checks them against the tokens. The EmailTemplate mockup names the colors:
ground for the page, surface for the card, accent for the button and the links, ink, ink-soft
and ink-muted for the texts.
"""

from dataclasses import dataclass

GROUND = "#F4F5F3"
"""Token ground: background of the page and of a quote."""

SURFACE = "#FFFFFF"
"""Token surface: background of the card."""

BORDER = "#E3E5E1"
"""Token border: outline of the card and of a quote."""

INK = "#15181C"
"""Token ink: title, wordmark and quoted text."""

INK_SOFT = "#3E444A"
"""Token ink-soft: greeting, sentences and label of a quote."""

INK_MUTED = "#5B6168"
"""Token ink-muted: link in clear, note and footer."""

ACCENT = "#0F6B60"
"""Token accent: background of the button and links."""

ON_ACCENT = "#FFFFFF"
"""Token on-accent: label of the button."""

COLORS = {
    "ground": GROUND,
    "surface": SURFACE,
    "border": BORDER,
    "ink": INK,
    "ink-soft": INK_SOFT,
    "ink-muted": INK_MUTED,
    "accent": ACCENT,
    "on-accent": ON_ACCENT,
}
"""Each color of the e-mails by the name of its token."""


@dataclass(frozen=True)
class TextStyle:
    """Size, line height, weight and letter spacing of a type style of the tokens."""

    font_size: int
    """In px."""
    line_height: int
    """In px."""
    font_weight: int
    letter_spacing: str | None = None
    """In em, such as `-0.01em`, or `None` for a token without one."""

    @property
    def css(self) -> str:
        """Return the style as inline CSS declarations, the letter spacing only when it has one."""
        declarations = (
            f"font-size:{self.font_size}px;line-height:{self.line_height}px;"
            f"font-weight:{self.font_weight}"
        )
        if self.letter_spacing is None:
            return declarations
        return f"{declarations};letter-spacing:{self.letter_spacing}"


DISPLAY_MD = TextStyle(font_size=24, line_height=30, font_weight=600)
"""Token display-md: the title of the e-mail."""

DISPLAY_SM = TextStyle(font_size=20, line_height=26, font_weight=600)
"""Token display-sm: the title of the e-mail under 480 px."""

WORDMARK = TextStyle(font_size=22, line_height=28, font_weight=700, letter_spacing="-0.01em")
"""Token wordmark: the word Fanal beside the logo."""

BODY_LG = TextStyle(font_size=15, line_height=23, font_weight=400)
"""Token body-lg: greeting, sentences, quote and button."""

LABEL = TextStyle(font_size=13, line_height=18, font_weight=600)
"""Token label: label of a quote."""

CAPTION = TextStyle(font_size=12, line_height=16, font_weight=400)
"""Token caption: footer."""

SMALL = TextStyle(font_size=LABEL.font_size, line_height=LABEL.line_height, font_weight=400)
"""Size of the token label at the regular weight: the link in clear and the note, in 13 px in
the mockup."""

TEXT_STYLES = {
    "display-md": DISPLAY_MD,
    "display-sm": DISPLAY_SM,
    "wordmark": WORDMARK,
    "body-lg": BODY_LG,
    "label": LABEL,
    "caption": CAPTION,
}
"""Each type style of the e-mails by the name of its token."""

BUTTON_WEIGHT = 600
"""Weight of the label of the button, as the buttons of the web app (body in 600)."""

SPACE_2 = 8
"""Token space-2, in px."""

SPACE_3 = 12
"""Token space-3, in px."""

SPACE_4 = 16
"""Token space-4, in px."""

SPACE_5 = 20
"""Token space-5, in px."""

SPACE_6 = 24
"""Token space-6, in px."""

SPACE_8 = 32
"""Token space-8, in px."""

SPACES = {
    "space-2": SPACE_2,
    "space-3": SPACE_3,
    "space-4": SPACE_4,
    "space-5": SPACE_5,
    "space-6": SPACE_6,
    "space-8": SPACE_8,
}
"""Each spacing of the e-mails by the name of its token."""

RADIUS_MD = 10
"""Token radius-md, in px: the button and a quote."""

RADIUS_XL = 14
"""Token radius-xl, in px: the card."""

RADII = {"radius-md": RADIUS_MD, "radius-xl": RADIUS_XL}
"""Each radius of the e-mails by the name of its token."""

FONT_DISPLAY = "'Space Grotesk', Arial, Helvetica, sans-serif"
"""Family of the title and the wordmark: Space Grotesk when the client has it, as the mockup
asks, else Arial or Helvetica."""

FONT_SANS = "Inter, Arial, Helvetica, sans-serif"
"""Family of the texts: Inter when the client has it, else Arial or Helvetica."""

EMAIL_WIDTH = 600
"""Width of the e-mail, in px, from the EmailTemplate mockup."""

NARROW_SCREEN = 480
"""Width under which the margins shrink, the button takes the whole width and the title takes
display-sm, in px."""

BUTTON_HEIGHT = 48
"""Height of the button, in px, from the EmailTemplate mockup."""

LOGO_SIZE = 28
"""Size at which the logo shows, in px; the PNG is twice as large, for sharp screens."""

LOGO_PATH = "/email-logo.png"
"""Address of the PNG logo, 56 x 56 px, served with the web app (`apps/web/public`)."""

BORDER_WIDTH = 1
"""Width of the borders, in px, as `BORDER_WIDTH` of `@fanal/ui`."""
