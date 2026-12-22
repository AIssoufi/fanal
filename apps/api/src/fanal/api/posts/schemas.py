"""Bodies of the routes of the posts, checked against the rules of the domain."""

import uuid
from datetime import UTC, datetime
from typing import Annotated

from pydantic import AfterValidator, AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints

from fanal.api.media.schemas import EXAMPLE_MEDIA_ID, MediaResponse
from fanal.domain.media import POST_MEDIA_MAX_COUNT
from fanal.domain.posts import (
    BODY_MAX_LENGTH,
    REVIEW_COMMENT_MAX_LENGTH,
    THREAD_MAX_COUNT,
    TITLE_MAX_LENGTH,
    MoveRefusal,
    PostEventKind,
    PostStatus,
    RepeatRule,
    TargetStatus,
)
from fanal.domain.social_accounts import Network

ACCOUNT_IDS_MAX_COUNT = 50
"""Most accounts that one request may name: more than a workspace connects."""

QUERY_MAX_LENGTH = 200
"""Longest text that a search of the posts takes."""

EXAMPLE_POST_ID = uuid.UUID("0b7f8a64-4f1e-4c63-9a55-5d0c1f6e2a10")
EXAMPLE_AUTHOR_ID = uuid.UUID("5a1c3e2b-8d4f-4b6a-9c7e-1f2d3b4a5c6d")
EXAMPLE_ACCOUNT_ID = uuid.UUID("9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b")
EXAMPLE_TITLE = "Live depuis l’atelier"
EXAMPLE_BODY = "Rendez-vous jeudi à 17 h 30 pour un live depuis l’atelier."
EXAMPLE_REPLY = "Le verrier cueille le verre en fusion à 1 100 °C, puis le souffle et le tourne."
EXAMPLE_SCHEDULED_AT = datetime(2026, 12, 4, 16, 30, tzinfo=UTC)
EXAMPLE_UPDATED_AT = datetime(2026, 12, 3, 8, 15, tzinfo=UTC)
EXAMPLE_FIRST_ATTEMPT_AT = datetime(2026, 12, 5, 9, 0, tzinfo=UTC)
EXAMPLE_LAST_ATTEMPT_AT = datetime(2026, 12, 5, 9, 36, tzinfo=UTC)


def to_utc(value: datetime) -> datetime:
    """Return a date with an offset as the same instant in UTC."""
    return value.astimezone(UTC)


PlannedDate = Annotated[
    AwareDatetime,
    AfterValidator(to_utc),
    Field(
        description=(
            "Planned date of publication, with its offset; answered in UTC. A draft only keeps "
            "it: nothing is published until the post is scheduled."
        ),
        examples=[EXAMPLE_SCHEDULED_AT],
    ),
]
"""Planned date of a post, stored in UTC."""

Title = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=TITLE_MAX_LENGTH),
    Field(
        description=(
            f"Name of the post in the lists, never published: up to {TITLE_MAX_LENGTH} "
            "characters once its surrounding blanks are removed. Blank or null: no title."
        ),
        examples=[EXAMPLE_TITLE],
    ),
]
"""Title of a post, without its surrounding blanks."""

Body = Annotated[
    str,
    Field(
        max_length=BODY_MAX_LENGTH,
        description=(
            f"Text of the post, up to {BODY_MAX_LENGTH} characters: the limit of each network "
            "applies when the post is scheduled."
        ),
        examples=[EXAMPLE_BODY],
    ),
]
"""Text of a post."""

AccountIds = Annotated[
    list[uuid.UUID],
    Field(
        max_length=ACCOUNT_IDS_MAX_COUNT,
        description=(
            "Social accounts of the workspace that the post goes out on, each counted once. An "
            "account of another workspace, or disconnected, answers 422."
        ),
        examples=[[EXAMPLE_ACCOUNT_ID]],
    ),
]
"""Social accounts of a post."""

MediaIds = Annotated[
    list[uuid.UUID],
    Field(
        max_length=POST_MEDIA_MAX_COUNT,
        description=(
            f"Media of the library of the workspace that the post shows, in their order: up to "
            f"{POST_MEDIA_MAX_COUNT}, each counted once. A media of another workspace answers "
            "422."
        ),
        examples=[[EXAMPLE_MEDIA_ID]],
    ),
]
"""Media of a post."""

Thread = Annotated[
    list[Annotated[str, StringConstraints(max_length=BODY_MAX_LENGTH)]],
    Field(
        max_length=THREAD_MAX_COUNT,
        description=(
            f"Next messages of a thread, after the body, in their order: up to "
            f"{THREAD_MAX_COUNT}, each as long as a body. Blank messages are dropped; an empty "
            "list makes the post a single one. On X the messages go out one after the other; on "
            "Facebook and LinkedIn the next ones become comments."
        ),
        examples=[[EXAMPLE_REPLY]],
    ),
]
"""Next messages of a thread."""


Repeat = Annotated[
    RepeatRule | None,
    Field(
        description=(
            "How the post comes back once published: `daily` publishes it again each day at "
            "the same time. Null: a single publication."
        ),
        examples=[RepeatRule.DAILY],
    ),
]
"""Repetition of a post."""


class PostAuthorResponse(BaseModel):
    """Member who wrote a post."""

    id: uuid.UUID = Field(examples=[EXAMPLE_AUTHOR_ID])
    name: str = Field(examples=["Hugo Lefèvre"])


class PostTargetResponse(BaseModel):
    """Social account that a post goes out on."""

    account_id: uuid.UUID = Field(examples=[EXAMPLE_ACCOUNT_ID])
    network: Network = Field(examples=[Network.TIKTOK])
    display_name: str = Field(
        description="Name of the account on the network.", examples=["Maison Lumen"]
    )
    handle: str = Field(description="Handle of the account.", examples=["@maisonlumen"])
    status: TargetStatus = Field(
        description="How the publishing went on this account: `pending` until it is sent.",
        examples=[TargetStatus.FAILED],
    )
    published_at: datetime | None = Field(
        description="When the post went out on this account, in UTC; none until then.",
        examples=[None],
    )
    network_answer: str | None = Field(
        description=(
            "Last answer of the network to a try that failed, kept until the post goes out on "
            "this account; none otherwise, and for an error of Fanal."
        ),
        examples=[
            "X a refusé la publication\u00a0: ce texte est identique à un post récent du compte. "
            "Modifiez quelques mots avant de republier."
        ],
    )
    attempts: int = Field(
        description=(
            "Tries of the publishing on this account since the post last went out, or was sent "
            "again: 5 at most before it fails."
        ),
        examples=[5],
    )
    first_attempt_at: datetime | None = Field(
        description="When the first of these tries started, in UTC; none before it.",
        examples=[EXAMPLE_FIRST_ATTEMPT_AT],
    )
    last_attempt_at: datetime | None = Field(
        description="When the last of these tries started, in UTC; none before the first.",
        examples=[EXAMPLE_LAST_ATTEMPT_AT],
    )


class PostMoveResponse(BaseModel):
    """Whether the signed-in user may move a post to another date."""

    allowed: bool = Field(
        description="Whether `POST /posts/{post_id}/move` takes the post, at a date ahead."
    )
    reason: MoveRefusal | None = Field(
        description=(
            "Why it does not, none when it does: `role_not_allowed` for a viewer, `admin_only` "
            "for an editor on a post that waits for a review, `review_required` for an editor "
            "on a scheduled post that a review covers, `published`, `being_sent` or `failed`."
        ),
        examples=[None],
    )


class PostResponse(BaseModel):
    """Post of the workspace, with its thread, the accounts it goes out on and its media."""

    id: uuid.UUID = Field(examples=[EXAMPLE_POST_ID])
    title: str | None = Field(
        description="Name of the post in the lists; none until the author gives one.",
        examples=[EXAMPLE_TITLE],
    )
    body: str = Field(description="Text of the post, or of the first message of a thread.")
    status: PostStatus = Field(examples=[PostStatus.DRAFT])
    scheduled_at: datetime | None = Field(
        description="Planned date of publication, in UTC; none for a post without a date.",
        examples=[EXAMPLE_SCHEDULED_AT],
    )
    repeat_rule: RepeatRule | None = Field(
        description="How the post comes back after its publication; none for a single one."
    )
    author: PostAuthorResponse | None = Field(
        description="Member who wrote the post; none once they deleted their account."
    )
    thread: list[str] = Field(
        description="Next messages of a thread, after the body, in their order; empty for a "
        "single post."
    )
    targets: list[PostTargetResponse] = Field(
        description="Accounts of the post, in the order of the networks: Facebook, LinkedIn, "
        "YouTube, TikTok, X."
    )
    media: list[MediaResponse] = Field(
        description="Media of the library that the post shows, in their order; empty without."
    )
    move: PostMoveResponse = Field(
        description="Whether the signed-in user may move the post to another date, and why not."
    )
    created_at: datetime = Field(description="When the post was written, in UTC.")
    updated_at: datetime = Field(
        description="When the post last changed, in UTC.", examples=[EXAMPLE_UPDATED_AT]
    )


class PostListResponse(BaseModel):
    """Posts of the workspace that the filters keep, in the order asked."""

    items: list[PostResponse]


EXAMPLE_COMMENT = "Ajoutez le prix des suspensions et la teinte de la photo."
EXAMPLE_SUBMITTED_AT = datetime(2026, 12, 2, 16, 42, tzinfo=UTC)


class ApprovalRequest(BaseModel):
    """What an admin adds when they approve a submitted post."""

    comment: str | None = Field(
        default=None,
        max_length=REVIEW_COMMENT_MAX_LENGTH,
        description=(
            "Optional word for the member who submitted the post, kept trimmed in its history "
            "and quoted in their e-mail; a blank comment counts as none."
        ),
        examples=["Parfait, merci Hugo."],
    )


class ChangesRequest(BaseModel):
    """What an admin asks the author of a submitted post to change."""

    comment: str = Field(
        max_length=REVIEW_COMMENT_MAX_LENGTH,
        description=(
            "What to change, sent to the member who submitted the post; a blank comment "
            "answers 422 `blank_comment`."
        ),
        examples=[EXAMPLE_COMMENT],
    )


class PostEventResponse(BaseModel):
    """Something that happened to a post."""

    kind: PostEventKind = Field(
        description=(
            "`created`: a member wrote the draft; `submitted`: an editor sent it to the admins; "
            "`approved`: an admin approved and scheduled it; `changes_requested`: an admin sent "
            "it back, with a comment."
        )
    )
    member: PostAuthorResponse | None = Field(
        description="Member who did it, or null once they deleted their account."
    )
    at: datetime = Field(examples=[EXAMPLE_SUBMITTED_AT])
    comment: str | None = Field(
        description="Comment of a request of changes; null for the other events.",
        examples=[EXAMPLE_COMMENT],
    )


class PostHistoryResponse(BaseModel):
    """History of a post, the latest event first, down to the writing of its draft."""

    items: list[PostEventResponse]
    can_cancel_decision: bool = Field(
        description=(
            "Whether the caller may cancel the last decision on the post, « Annuler ma décision » "
            "of the Review screen (`POST /posts/{post_id}/cancel-decision`): they took it, as an "
            "admin, and the post stays as the decision left it, an approved post before its date, "
            "a post sent back before its author changes or submits it."
        ),
        examples=[False],
    )


class PostCreateRequest(BaseModel):
    """New post, saved as a draft. A field left out is empty."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "title": EXAMPLE_TITLE,
                    "body": EXAMPLE_BODY,
                    "scheduled_at": "2026-12-04T17:30:00+01:00",
                    "account_ids": [str(EXAMPLE_ACCOUNT_ID)],
                    "thread": [EXAMPLE_REPLY],
                    "media_ids": [str(EXAMPLE_MEDIA_ID)],
                }
            ]
        }
    )

    title: Title | None = None
    body: Body = ""
    scheduled_at: PlannedDate | None = None
    account_ids: AccountIds = Field(default_factory=list)
    repeat_rule: Repeat = None
    thread: Thread = Field(default_factory=list)
    media_ids: MediaIds = Field(default_factory=list)


class PostUpdateRequest(BaseModel):
    """New values of a post. A field left out keeps its value; `title`, `scheduled_at` and
    `repeat_rule` set to null are cleared, while `body`, `account_ids`, `thread` and `media_ids`
    set to null are kept. A new thread replaces every old message, and new media the old
    ones."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {"title": EXAMPLE_TITLE, "scheduled_at": None},
                {"body": EXAMPLE_BODY, "account_ids": [str(EXAMPLE_ACCOUNT_ID)]},
                {"thread": [EXAMPLE_REPLY]},
                {"media_ids": [str(EXAMPLE_MEDIA_ID)]},
            ]
        }
    )

    title: Title | None = None
    body: Body | None = None
    scheduled_at: PlannedDate | None = None
    account_ids: AccountIds | None = None
    repeat_rule: Repeat = None
    thread: Thread | None = None
    media_ids: MediaIds | None = None


class PostMoveRequest(BaseModel):
    """New date of a post, and the one that the user saw."""

    scheduled_at: Annotated[AwareDatetime, AfterValidator(to_utc)] = Field(
        description="New planned date, ahead of now, with its offset; answered in UTC.",
        examples=[EXAMPLE_SCHEDULED_AT],
    )
    seen_scheduled_at: Annotated[AwareDatetime, AfterValidator(to_utc)] | None = Field(
        description=(
            "Planned date that the user saw, as `scheduled_at` of the post gave it; null for a "
            "draft without a date."
        ),
        examples=[EXAMPLE_UPDATED_AT],
    )
