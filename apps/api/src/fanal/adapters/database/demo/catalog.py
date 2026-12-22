"""Content of the demo workspace: Maison Lumen, a glassblowing workshop that makes lamps.

The members, the accounts and the posts of the calendar come from the mockups
(`docs/maquettes`): Calendar, CalendarWeek, Drafts, Dashboard, Review, Thread, Accounts and
PublishFailed. Paul Garnier, the viewer, and the posts of the four weeks before are made up in
their tone, so that the statistics of the mockups add up: over the 30 days before Thursday
3 December 2026, 38 targets published, 12 on Facebook, 9 on LinkedIn, 10 on X, 2 on YouTube
and 5 on TikTok.

Each post has a slot, counted from the Monday of the week of the seed (see `planning`): week 0
is the current week, -1 the one before. On Thursday 3 December 2026, the "today" of the
mockups, week 0 starts on Monday 30 November.
"""

from calendar import FRIDAY, MONDAY, SATURDAY, SUNDAY, THURSDAY, TUESDAY, WEDNESDAY
from dataclasses import dataclass, field
from datetime import time, timedelta
from enum import StrEnum

from fanal.domain.demo import DEMO_VISITOR_EMAIL, DEMO_VISITOR_NAME
from fanal.domain.social_accounts import AccountSettings, Network
from fanal.domain.workspaces import Role

DAYS_PER_WEEK = 7
"""Weekdays count from 0, Monday, to 6, Sunday, as in `datetime.weekday()`."""

DATE_PLACEHOLDER = "{date}"
"""Stands in a text for the day of the post, written in French ("jeudi 17 décembre")."""

DEFAULT_EDITED_AGO = timedelta(days=1)
"""Time since the last change of a post that is not out yet, unless the catalog sets one."""

WORKSPACE_NAME = "Maison Lumen"
"""Name of the demo workspace, the brand of the mockups."""

REVIEWER = "camille"
"""Key of the admin who approves the posts of the members that need a review."""


class PostKind(StrEnum):
    """What becomes of a demo post, whatever the day of the seed."""

    DRAFT = "draft"
    """Stays a draft, with or without a planned date."""
    SUBMITTED = "submitted"
    """Waits for the review of an admin."""
    PLANNED = "planned"
    """Scheduled, then published once its time has passed."""
    FAILED = "failed"
    """Published on some accounts, refused by the others after the last try."""


@dataclass(frozen=True, slots=True)
class Slot:
    """Day and time of a post: a week counted from the week of the seed, a weekday, and a time
    of Paris.

    Raises:
        ValueError: When the weekday is not between 0, Monday, and 6, Sunday.
    """

    week: int
    weekday: int
    at: time

    def __post_init__(self) -> None:
        if not 0 <= self.weekday < DAYS_PER_WEEK:
            raise ValueError(f"A weekday goes from 0 (Monday) to 6 (Sunday), not {self.weekday}.")


@dataclass(frozen=True, slots=True)
class Refusal:
    """Answer of a network that refused a post after the last try."""

    network: Network
    error: str


@dataclass(frozen=True, slots=True)
class DemoMember:
    """Member of the demo workspace."""

    key: str
    name: str
    email: str
    role: Role
    requires_review: bool = False


@dataclass(frozen=True, slots=True)
class DemoAccount:
    """Social account of the demo, simulated: it holds no token."""

    network: Network
    display_name: str
    handle: str
    expires_in: timedelta | None = None
    """Time left before its connection expires, from the seed; none when it does not."""
    settings: AccountSettings = field(default_factory=AccountSettings)
    """Its settings in Fanal; none changed but on the account of the AccountSettings mockup."""


@dataclass(frozen=True, slots=True)
class DemoPost:
    """Post of the demo, whose dates and statuses `planning` computes.

    Raises:
        ValueError: When the post cannot happen as described: a post out of the drafts without
            a slot or an account, a failed post that no network refused, a refusal by an
            account it does not target, or a date in the text of a post without a slot.
    """

    key: str
    """Stable name of the post, which its id derives from."""
    title: str
    body: str
    """Text of the post, or of the first message of a thread. `DATE_PLACEHOLDER` stands for the
    day of the post."""
    author: str
    """Key of the member who wrote it."""
    networks: tuple[Network, ...]
    """Accounts it targets, one per network."""
    kind: PostKind
    slot: Slot | None = None
    """When it goes out; none for a draft without a date."""
    thread: tuple[str, ...] = ()
    """Next messages of a thread, after the body."""
    edited_ago: timedelta = DEFAULT_EDITED_AGO
    """Time since its last change, for a post that is not out yet."""
    refusals: tuple[Refusal, ...] = ()
    """Networks that refused a failed post."""

    def __post_init__(self) -> None:
        is_out_of_drafts = self.kind is not PostKind.DRAFT
        if is_out_of_drafts and self.slot is None:
            raise ValueError(f"The {self.kind.value} post {self.key!r} needs a slot.")
        if is_out_of_drafts and not self.networks:
            raise ValueError(f"The {self.kind.value} post {self.key!r} needs an account.")
        is_failed = self.kind is PostKind.FAILED
        if is_failed and not self.refusals:
            raise ValueError(f"The failed post {self.key!r} needs a network that refused it.")
        if self.refusals and not is_failed:
            raise ValueError(f"Only a failed post is refused, not {self.key!r}.")
        if any(refusal.network not in self.networks for refusal in self.refusals):
            raise ValueError(f"The post {self.key!r} is refused by an account it does not target.")
        texts = (self.body, *self.thread)
        if self.slot is None and any(DATE_PLACEHOLDER in text for text in texts):
            raise ValueError(f"The post {self.key!r} gives its date but has no slot.")


MEMBERS: tuple[DemoMember, ...] = (
    DemoMember(key="camille", name="Camille Roux", email="camille@maisonlumen.fr", role=Role.ADMIN),
    DemoMember(
        key="hugo",
        name="Hugo Martin",
        email="hugo@maisonlumen.fr",
        role=Role.EDITOR,
        requires_review=True,
    ),
    DemoMember(key="paul", name="Paul Garnier", email="paul@maisonlumen.fr", role=Role.VIEWER),
    DemoMember(key="visitor", name=DEMO_VISITOR_NAME, email=DEMO_VISITOR_EMAIL, role=Role.EDITOR),
)
"""Camille and Hugo come from the team of the Accounts mockup. Paul, the verrier of "Portrait de
verrier", is the viewer that no mockup shows; Léa stays out, since InviteMember invites her. The
visitor is the shared account that "Essayer la démo" opens, an editor whose posts need no review;
like every member of the demo, it has no password."""

TIKTOK_EXPIRES_IN = timedelta(days=5)
"""The TikTok connection expires 5 days after the seed: "Connexion expire dans 5 jours"."""

FACEBOOK_SETTINGS = AccountSettings(
    slots=("09:30", "12:00", "18:00"),
    signature="Maison Lumen, atelier de luminaires · #maisonlumen",
    requires_review=True,
)
"""Settings of the Facebook page in the AccountSettings mockup."""

ACCOUNTS: tuple[DemoAccount, ...] = (
    DemoAccount(
        network=Network.FACEBOOK,
        display_name="Maison Lumen",
        handle="@maisonlumen",
        settings=FACEBOOK_SETTINGS,
    ),
    DemoAccount(network=Network.LINKEDIN, display_name="Maison Lumen", handle="Page entreprise"),
    DemoAccount(network=Network.X, display_name="Maison Lumen", handle="@maisonlumen"),
    DemoAccount(network=Network.YOUTUBE, display_name="Lumen Atelier", handle="@lumenatelier"),
    DemoAccount(
        network=Network.TIKTOK,
        display_name="lumen.atelier",
        handle="@lumen.atelier",
        expires_in=TIKTOK_EXPIRES_IN,
    ),
)
"""The five accounts of the Accounts mockup, in its order."""

X_DUPLICATE_ERROR = (
    "X a refusé la publication\u00a0: ce texte est identique à un post récent du compte. "
    "Modifiez quelques mots avant de republier."
)
"""Answer of X in the PublishFailed mockup."""

SATURDAY_OPENING_TEXT = (
    "L’atelier est ouvert ce samedi de 10 h à 18 h. "
    "Venez voir les dernières pièces sorties du four."
)
"""Text sent twice to X, which refused the second one as a duplicate."""

EARLIER_POSTS: tuple[DemoPost, ...] = (
    DemoPost(
        key="amber-is-back",
        title="Retour de la teinte ambre",
        body=(
            "La teinte ambre revient à l’atelier\u00a0: une lumière chaude, presque dorée, pour "
            "les soirées d’hiver. Disponible sur nos suspensions et nos lampes à poser. "
            "#verresouffle #luminaire"
        ),
        author="camille",
        networks=(Network.FACEBOOK, Network.LINKEDIN, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=-4, weekday=THURSDAY, at=time(9, 30)),
    ),
    DemoPost(
        key="open-saturday",
        title="Atelier ouvert ce samedi",
        body=SATURDAY_OPENING_TEXT,
        author="hugo",
        networks=(Network.FACEBOOK, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=-4, weekday=SATURDAY, at=time(10, 0)),
    ),
    DemoPost(
        key="glassblower-gesture",
        title="Le geste du verrier",
        body=(
            "Cueillir, souffler, tourner\u00a0: trente secondes du geste de Paul, sans montage. "
            "#verresouffle #artisanat"
        ),
        author="hugo",
        networks=(Network.TIKTOK, Network.FACEBOOK),
        kind=PostKind.PLANNED,
        slot=Slot(week=-3, weekday=TUESDAY, at=time(12, 0)),
    ),
    DemoPost(
        key="choosing-a-pendant",
        title="Fil\u00a0: bien choisir sa suspension",
        body=(
            "Bien choisir sa suspension en trois questions. Un fil pour s’y retrouver avant de "
            "passer en boutique."
        ),
        thread=(
            "Quelle hauteur\u00a0? Comptez 70 à 80 cm entre le bas de la suspension et la table.",
            "Quelle teinte\u00a0? Le verre clair éclaire, l’ambre et le fumé créent une ambiance.",
            "Une ou plusieurs\u00a0? Au-dessus d’une grande table, deux ou trois petites "
            "suspensions valent mieux qu’une grande.",
        ),
        author="camille",
        networks=(Network.X,),
        kind=PostKind.PLANNED,
        slot=Slot(week=-3, weekday=WEDNESDAY, at=time(9, 0)),
    ),
    DemoPost(
        key="one-lamp-three-tints",
        title="Une lampe, trois teintes",
        body=(
            "Clair, ambre ou fumé\u00a0: la même lampe à poser, trois lumières différentes. "
            "Laquelle irait chez vous\u00a0? #luminaire #decoration"
        ),
        author="hugo",
        networks=(Network.FACEBOOK, Network.LINKEDIN),
        kind=PostKind.PLANNED,
        slot=Slot(week=-3, weekday=THURSDAY, at=time(18, 0)),
    ),
    DemoPost(
        key="workshop-tour",
        title="Visite de l’atelier",
        body=(
            "Samedi, visite guidée de l’atelier à 11 h et à 15 h\u00a0: le four, les cannes, les "
            "moules en bois. Entrée libre, sans réservation. #artisanat #maisonlumen"
        ),
        author="camille",
        networks=(Network.FACEBOOK, Network.LINKEDIN, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=-3, weekday=SATURDAY, at=time(10, 0)),
    ),
    DemoPost(
        key="hiring",
        title="L’atelier recrute",
        body=(
            "Maison Lumen recrute un verrier ou une verrière pour rejoindre l’atelier. "
            "Expérience du soufflage à la canne souhaitée. Écrivez-nous pour en parler. "
            "#artisanat"
        ),
        author="camille",
        networks=(Network.LINKEDIN, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=-2, weekday=MONDAY, at=time(11, 0)),
    ),
    DemoPost(
        key="from-sand-to-glass",
        title="Du sable au verre",
        body=(
            "Sable, soude, chaux et 1 100 °C\u00a0: en quatre minutes, comment le verre naît dans "
            "notre four. #verresouffle #faitmain"
        ),
        author="hugo",
        networks=(Network.YOUTUBE, Network.TIKTOK),
        kind=PostKind.PLANNED,
        slot=Slot(week=-2, weekday=TUESDAY, at=time(17, 30)),
    ),
    DemoPost(
        key="opaline-in-the-kitchen",
        title="L’Opaline en cuisine",
        body=(
            "Trois suspensions Opaline au-dessus d’un îlot de cuisine\u00a0: la lumière est douce, "
            "le verre se fait oublier. Merci à Claire pour la photo. #luminaire #decoration"
        ),
        author="camille",
        networks=(Network.FACEBOOK, Network.LINKEDIN, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=-2, weekday=THURSDAY, at=time(9, 30)),
    ),
    DemoPost(
        key="makers-market",
        title="Marché de créateurs",
        body=(
            "Retrouvez-nous ce samedi au marché de créateurs du quartier, de 10 h à 19 h, avec "
            "une sélection de petites lampes. #faitmain"
        ),
        author="hugo",
        networks=(Network.FACEBOOK, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=-2, weekday=SATURDAY, at=time(10, 0)),
    ),
    DemoPost(
        key="caring-for-glass-lamps",
        title="Entretenir sa lampe en verre",
        body=(
            "Pour entretenir une lampe en verre soufflé\u00a0: un chiffon doux, de l’eau tiède, "
            "jamais de produit abrasif. Et l’ampoule toujours éteinte et froide. #luminaire"
        ),
        author="camille",
        networks=(Network.LINKEDIN, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=-1, weekday=MONDAY, at=time(12, 0)),
    ),
    DemoPost(
        key="pendant-blowing",
        title="Soufflage d’une suspension",
        body=(
            "Une suspension Opaline prend forme en moins d’une minute. Le son est d’origine. "
            "#verresouffle #faitmain"
        ),
        author="hugo",
        networks=(Network.TIKTOK,),
        kind=PostKind.PLANNED,
        slot=Slot(week=-1, weekday=TUESDAY, at=time(18, 0)),
    ),
    DemoPost(
        key="glass-colours",
        title="D’où vient la couleur du verre\u00a0?",
        body=(
            "D’où vient la couleur du verre\u00a0? D’oxydes métalliques ajoutés à la fonte\u00a0: "
            "le cuivre pour le bleu, le fer pour le vert, le manganèse pour le violet. "
            "#verresouffle"
        ),
        author="camille",
        networks=(Network.X,),
        kind=PostKind.PLANNED,
        slot=Slot(week=-1, weekday=WEDNESDAY, at=time(9, 0)),
    ),
    DemoPost(
        key="the-furnace",
        title="Le four de l’atelier",
        body=(
            "Allumé jour et nuit, notre four ne s’éteint qu’une fois par an. Visite du cœur de "
            "l’atelier en vidéo. #artisanat #maisonlumen"
        ),
        author="hugo",
        networks=(Network.YOUTUBE, Network.FACEBOOK, Network.LINKEDIN),
        kind=PostKind.PLANNED,
        slot=Slot(week=-1, weekday=THURSDAY, at=time(11, 0)),
    ),
    DemoPost(
        key="one-piece-one-story",
        title="Une pièce, une histoire",
        body=(
            "Chaque lampe porte la signature de son verrier, gravée sous le pied. Une pièce, une "
            "histoire, jamais deux fois la même. #faitmain #artisanat"
        ),
        author="camille",
        networks=(Network.FACEBOOK, Network.LINKEDIN, Network.TIKTOK),
        kind=PostKind.PLANNED,
        slot=Slot(week=-1, weekday=FRIDAY, at=time(9, 30)),
    ),
    DemoPost(
        key="saturday-opening",
        title="Ouverture du samedi",
        body=SATURDAY_OPENING_TEXT,
        author="hugo",
        networks=(Network.FACEBOOK, Network.X),
        kind=PostKind.FAILED,
        slot=Slot(week=-1, weekday=SATURDAY, at=time(10, 0)),
        refusals=(Refusal(network=Network.X, error=X_DUPLICATE_ERROR),),
    ),
    DemoPost(
        key="sunday-at-the-shop",
        title="Dimanche à la boutique",
        body=(
            "La boutique est ouverte ce dimanche de 10 h à 13 h. Café offert et toutes les "
            "teintes allumées. #maisonlumen"
        ),
        author="hugo",
        networks=(Network.FACEBOOK, Network.X, Network.TIKTOK),
        kind=PostKind.PLANNED,
        slot=Slot(week=-1, weekday=SUNDAY, at=time(10, 0)),
    ),
)
"""Posts of the four weeks before the seed, published but one: "Ouverture du samedi" went out
on Facebook, and X refused it as a copy of "Atelier ouvert ce samedi". "Soufflage d’une
suspension" and "Ouverture du samedi" are the top posts of the Stats mockup."""

CALENDAR_POSTS: tuple[DemoPost, ...] = (
    DemoPost(
        key="workshop-behind-the-scenes",
        title="Coulisses de l’atelier",
        body=(
            "Une journée à l’atelier, du four à la boutique. Merci à toute l’équipe qui rend "
            "chaque pièce unique."
        ),
        author="camille",
        networks=(Network.FACEBOOK, Network.LINKEDIN),
        kind=PostKind.PLANNED,
        slot=Slot(week=0, weekday=TUESDAY, at=time(9, 30)),
    ),
    DemoPost(
        key="glassblower-portrait",
        title="Portrait de verrier",
        body=(
            "Rencontre avec Paul, verrier chez Maison Lumen depuis douze ans. Il nous parle de "
            "son métier et de sa pièce préférée."
        ),
        author="camille",
        networks=(Network.LINKEDIN,),
        kind=PostKind.PLANNED,
        slot=Slot(week=0, weekday=THURSDAY, at=time(12, 0)),
    ),
    DemoPost(
        key="live-glassblowing",
        title="Soufflage en direct",
        body="Ce soir, on souffle une suspension Opaline en direct de l’atelier.",
        author="hugo",
        networks=(Network.TIKTOK,),
        kind=PostKind.PLANNED,
        slot=Slot(week=0, weekday=THURSDAY, at=time(18, 0)),
    ),
    DemoPost(
        key="weekend-opening",
        title="Ouverture du week-end",
        body="L’atelier est ouvert ce samedi de 10 h à 18 h. Venez voir les nouvelles teintes.",
        author="hugo",
        networks=(Network.FACEBOOK, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=0, weekday=SATURDAY, at=time(10, 0)),
    ),
    DemoPost(
        key="blown-glass-thread",
        title="Fil\u00a0: 5 étapes du verre soufflé",
        body=(
            "Comment naît une suspension en verre soufflé\u00a0? Les 5 étapes, de la canne à "
            "souffler jusqu’au luminaire allumé."
        ),
        thread=(
            "Le verrier cueille le verre en fusion à 1 100 °C, puis le souffle et le tourne pour "
            "lui donner sa forme. Chaque pièce est unique.",
            "Après une nuit de refroidissement lent, on monte la douille et le câble textile. "
            "Résultat jeudi en boutique.",
        ),
        author="camille",
        networks=(Network.X,),
        kind=PostKind.DRAFT,
        slot=Slot(week=1, weekday=TUESDAY, at=time(9, 0)),
        edited_ago=timedelta(hours=2),
    ),
    DemoPost(
        key="new-pendants",
        title="Nouvelles suspensions",
        body=(
            "Nos nouvelles suspensions en verre soufflé arrivent jeudi en boutique.\n\n"
            "L’atelier reste ouvert samedi et dimanche de 10 h à 18 h\u00a0: venez les voir "
            "allumées et choisir la teinte qui vous ressemble.\n\n"
            "#artisanat #luminaire #faitmain"
        ),
        author="hugo",
        networks=(Network.FACEBOOK, Network.LINKEDIN, Network.X),
        kind=PostKind.SUBMITTED,
        slot=Slot(week=1, weekday=THURSDAY, at=time(9, 30)),
        edited_ago=timedelta(days=1),
    ),
    DemoPost(
        key="pendant-assembly",
        title="Montage d’une suspension",
        body=(
            "Douille, câble textile, rosace\u00a0: pas à pas, le montage d’une suspension Opaline, "
            "de l’établi au plafond."
        ),
        author="hugo",
        networks=(Network.YOUTUBE,),
        kind=PostKind.SUBMITTED,
        slot=Slot(week=1, weekday=SATURDAY, at=time(14, 0)),
        edited_ago=timedelta(days=2),
    ),
    DemoPost(
        key="christmas-gift-ideas",
        title="Idées cadeaux de Noël",
        body=(
            "Une lampe à poser, une suspension, une veilleuse\u00a0: nos idées de cadeaux faits "
            "main, à retrouver en boutique et à l’atelier. #faitmain #decoration"
        ),
        author="camille",
        networks=(Network.FACEBOOK, Network.LINKEDIN),
        kind=PostKind.PLANNED,
        slot=Slot(week=2, weekday=TUESDAY, at=time(11, 0)),
    ),
    DemoPost(
        key="workshop-live",
        title="Live depuis l’atelier",
        body=(
            f"Rendez-vous {DATE_PLACEHOLDER} à 17 h 30 pour suivre en direct la fabrication "
            "d’une suspension Opaline."
        ),
        author="hugo",
        networks=(Network.TIKTOK, Network.YOUTUBE),
        kind=PostKind.DRAFT,
        slot=Slot(week=2, weekday=THURSDAY, at=time(17, 30)),
        edited_ago=timedelta(days=1),
    ),
    DemoPost(
        key="customer-story",
        title="Témoignage client\u00a0: la suspension Opaline",
        body=(
            "Claire nous raconte comment la suspension Opaline a transformé sa cuisine. "
            "[CITATION À CONFIRMER AVEC LA CLIENTE]"
        ),
        author="camille",
        networks=(Network.LINKEDIN,),
        kind=PostKind.DRAFT,
        edited_ago=timedelta(days=3),
    ),
    DemoPost(
        key="last-weekend-before-christmas",
        title="Dernier week-end avant Noël",
        body=(
            "Dernier week-end avant Noël\u00a0: l’atelier est ouvert samedi et dimanche de 10 h à "
            "18 h. Emballage cadeau offert. #maisonlumen"
        ),
        author="hugo",
        networks=(Network.FACEBOOK, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=2, weekday=SATURDAY, at=time(10, 0)),
    ),
    DemoPost(
        key="holiday-hours",
        title="Horaires des fêtes",
        body=(
            "Pendant les fêtes, la boutique ouvre du mardi au samedi de 11 h à 17 h. L’atelier "
            "fait une pause du 25 décembre au 3 janvier."
        ),
        author="camille",
        networks=(Network.FACEBOOK, Network.LINKEDIN, Network.X),
        kind=PostKind.PLANNED,
        slot=Slot(week=3, weekday=WEDNESDAY, at=time(9, 0)),
    ),
    DemoPost(
        key="happy-new-year",
        title="Bonne année 2027",
        body="Merci d’avoir allumé nos lampes cette année. L’atelier rouvre le 4 janvier.",
        author="hugo",
        networks=(Network.FACEBOOK, Network.LINKEDIN, Network.X, Network.TIKTOK),
        kind=PostKind.DRAFT,
        slot=Slot(week=4, weekday=THURSDAY, at=time(16, 0)),
        edited_ago=timedelta(days=5),
    ),
)
"""Posts of the Calendar mockup, plus "Témoignage client", the draft without a date. "Nouvelles
suspensions" and "Montage d’une suspension" wait for a review, as on the Dashboard; their texts,
authors and times since the last change come from the Review, CalendarWeek and Drafts mockups."""

POSTS: tuple[DemoPost, ...] = EARLIER_POSTS + CALENDAR_POSTS
"""Every post of the demo, the oldest first."""
