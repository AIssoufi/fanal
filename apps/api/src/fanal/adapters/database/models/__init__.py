"""Every table of Fanal. Importing this package registers them all on `Base.metadata`, which
Alembic compares with the database."""

from fanal.adapters.database.models.accounts import (
    AccountDeletionProof,
    AuthAttempt,
    Invitation,
    Membership,
    PasswordReset,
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
    Submission,
    ThreadItem,
)
from fanal.adapters.database.models.social import AccountConnection, SocialAccount

__all__ = [
    "AccountConnection",
    "AccountDeletionProof",
    "AuthAttempt",
    "Invitation",
    "Job",
    "Media",
    "Membership",
    "PasswordReset",
    "Post",
    "PostMedia",
    "PostTarget",
    "RefreshToken",
    "Review",
    "SocialAccount",
    "StatsDaily",
    "Submission",
    "ThreadItem",
    "User",
    "Workspace",
]
