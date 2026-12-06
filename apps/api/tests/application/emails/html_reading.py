"""Reading of the HTML of an e-mail as a reader sees it: its title, the visible text of its
blocks, its links and its images, without the tables and styles of the layout."""

from dataclasses import dataclass, field
from html.parser import HTMLParser

BLOCK_TAGS = frozenset({"title", "h1", "p", "blockquote"})
"""Elements whose text the tests read as one block."""

NO_BREAK_SPACE = "\u00a0"
"""Space of `&nbsp;`, read as a plain space."""


@dataclass
class HtmlEmail:
    """What a reader sees of the HTML of an e-mail."""

    title: str = ""
    blocks: list[tuple[str, str]] = field(default_factory=list)
    """Tag and visible text of each block, in order; a `<br>` is a line break."""
    links: list[tuple[str, str]] = field(default_factory=list)
    """Visible text and address of each link, in order."""
    images: list[dict[str, str | None]] = field(default_factory=list)
    """Attributes of each image."""


class EmailReader(HTMLParser):
    """Collects the blocks, links and images of an HTML e-mail."""

    def __init__(self) -> None:
        super().__init__()
        self.email = HtmlEmail()
        self.block: tuple[str, list[str]] | None = None
        self.link: tuple[str, list[str]] | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        """Open a block or a link, or note an image or a line break."""
        if tag in BLOCK_TAGS:
            self.block = (tag, [])
        elif tag == "a":
            self.link = (dict(attrs).get("href") or "", [])
        elif tag == "img":
            self.email.images.append(dict(attrs))
        elif tag == "br":
            self.handle_data("\n")

    def handle_endtag(self, tag: str) -> None:
        """Close the block or the link that ends."""
        if tag == "a" and self.link is not None:
            href, parts = self.link
            self.email.links.append((read_text(parts), href))
            self.link = None
        if self.block is not None and tag == self.block[0]:
            name, parts = self.block
            if name == "title":
                self.email.title = read_text(parts)
            else:
                self.email.blocks.append((name, read_text(parts)))
            self.block = None

    def handle_data(self, data: str) -> None:
        """Add a text to the open block and link."""
        if self.block is not None:
            self.block[1].append(data)
        if self.link is not None:
            self.link[1].append(data)


def read_text(parts: list[str]) -> str:
    """Return the visible text of parts, a no-break space read as a space."""
    return "".join(parts).replace(NO_BREAK_SPACE, " ")


def read_html(html: str) -> HtmlEmail:
    """Return what a reader sees of the HTML of an e-mail."""
    reader = EmailReader()
    reader.feed(html)
    reader.close()
    return reader.email
