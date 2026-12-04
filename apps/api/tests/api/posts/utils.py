"""Helpers of the tests of the routes of the posts."""

import uuid
from datetime import timedelta
from typing import Any

from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import FakePostServices, workspace_of

PLANNED_AT = START + timedelta(days=1)
"""Planned date of the drafts of the tests."""

LATER = timedelta(minutes=10)
"""Time between the writing of a draft and its change, shorter than the life of a token."""


def utc_text(value: Any) -> str:
    """Return a date as the API writes it: in UTC, ending with `Z`."""
    return str(value.isoformat()).replace("+00:00", "Z")


def headers_of(fakes: FakeServices, user: FakeUser) -> dict[str, str]:
    """Return the header of an access token of a user."""
    token = fakes.access_tokens.issue(
        user_id=user.id, session_id=uuid.uuid4(), now=fakes.clock.now()
    )
    return {"Authorization": f"Bearer {token}"}


def member_headers(
    fakes: FakeServices, post_fakes: FakePostServices, *, owner: FakeUser, role: Role
) -> dict[str, str]:
    """Return the header of an access token of a new member of the workspace of `owner`."""
    member = post_fakes.add_member(
        email=f"{role.value}@maisonlumen.fr", workspace_id=workspace_of(owner), role=role
    )
    return headers_of(fakes, member)
