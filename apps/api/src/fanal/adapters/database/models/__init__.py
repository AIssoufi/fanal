"""Every table of Fanal. Importing this package registers them all on `Base.metadata`, which
Alembic compares with the database."""

from fanal.adapters.database.models.accounts import (
    Invitation,
    Membership,
    RefreshToken,
    User,
    Workspace,
)
from fanal.adapters.database.models.operations import Job, StatsDaily
from fanal.adapters.database.models.posts import (
    Media,
    Post,
    PostMedia,
    PostTarget,
    Review,
    ThreadItem,
)
from fanal.adapters.database.models.social import SocialAccount

__all__ = [
    "Invitation",
    "Job",
    "Media",
    "Membership",
    "Post",
    "PostMedia",
    "PostTarget",
    "RefreshToken",
    "Review",
    "SocialAccount",
    "StatsDaily",
    "ThreadItem",
    "User",
    "Workspace",
]
