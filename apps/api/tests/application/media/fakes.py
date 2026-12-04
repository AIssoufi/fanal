"""In-memory doubles of the media, to test their use cases alone and their routes."""

import uuid
from dataclasses import dataclass, field, replace
from datetime import datetime, timedelta

from fanal.application.auth.ports import AccessClaims
from fanal.application.media.ports import MediaServices, NewMedia, StoredMedia, UploadTarget
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeServices, FakeUser

STORAGE_URL = "https://storage.test"
"""Address of the storage of the doubles."""

UPLOAD_LIFETIME = timedelta(minutes=15)
"""Validity of the upload addresses of the doubles."""


@dataclass
class InMemoryMedia:
    """Media of the workspaces, in memory."""

    media: list[tuple[uuid.UUID, StoredMedia]] = field(default_factory=list)
    """Each media with the id of its workspace, in their order of creation."""

    def of(self, workspace_id: uuid.UUID) -> list[StoredMedia]:
        """Return the media of a workspace, in their order of creation."""
        return [media for owner, media in self.media if owner == workspace_id]

    def add(
        self,
        *,
        workspace_id: uuid.UUID,
        name: str = "Suspension Opaline",
        mime_type: str = "image/jpeg",
        created_at: datetime,
    ) -> StoredMedia:
        """Add a media of a workspace, as a past upload would."""
        media = StoredMedia(
            id=uuid.uuid4(),
            name=name,
            mime_type=mime_type,
            size=2_457_600,
            alt_text=None,
            key=f"{workspace_id}/{uuid.uuid4()}.jpg",
            created_at=created_at,
        )
        self.media.append((workspace_id, media))
        return media

    async def create(self, *, workspace_id: uuid.UUID, media: NewMedia, now: datetime) -> uuid.UUID:
        stored = StoredMedia(
            id=uuid.uuid4(),
            name=media.name,
            mime_type=media.mime_type,
            size=media.size,
            alt_text=None,
            key=media.key,
            created_at=now,
        )
        self.media.append((workspace_id, stored))
        return stored.id

    async def search(self, *, workspace_id: uuid.UUID) -> list[StoredMedia]:
        found = self.of(workspace_id)
        return sorted(found, key=lambda media: (-media.created_at.timestamp(), media.name))

    async def find(self, *, workspace_id: uuid.UUID, media_id: uuid.UUID) -> StoredMedia | None:
        return next((media for media in self.of(workspace_id) if media.id == media_id), None)

    async def update_alt_text(
        self, *, workspace_id: uuid.UUID, media_id: uuid.UUID, alt_text: str | None
    ) -> None:
        self.media = [
            (owner, replace(media, alt_text=alt_text))
            if (owner, media.id) == (workspace_id, media_id)
            else (owner, media)
            for owner, media in self.media
        ]


class FakeStorage:
    """Storage whose addresses lead nowhere, signed with the key alone."""

    def upload_target(self, *, key: str, mime_type: str, size: int, now: datetime) -> UploadTarget:
        return UploadTarget(
            url=f"{STORAGE_URL}/{key}?size={size}",
            method="PUT",
            headers={"Content-Type": mime_type},
            expires_at=now + UPLOAD_LIFETIME,
        )

    def public_url(self, key: str) -> str:
        return f"{STORAGE_URL}/{key}"


@dataclass
class FakeMediaServices:
    """Doubles of a test of the media, on the accounts of the doubles of the authentication."""

    auth: FakeServices = field(default_factory=FakeServices)
    media: InMemoryMedia = field(default_factory=InMemoryMedia)
    storage: FakeStorage = field(default_factory=FakeStorage)

    @property
    def services(self) -> MediaServices:
        """Services of the use cases of the media, on these doubles."""
        return MediaServices(
            media=self.media,
            storage=self.storage,
            members=self.auth.accounts,
            clock=self.auth.clock,
            unit_of_work=self.auth.unit_of_work,
        )

    def add_member(self, *, email: str, workspace_id: uuid.UUID, role: Role) -> FakeUser:
        """Add a user who joins an existing workspace with a role."""
        user = self.auth.accounts.add_user(email=email, workspace=None)
        user.workspaces.append((workspace_id, "Maison Lumen", role))
        return user


def workspace_of(user: FakeUser) -> uuid.UUID:
    """Return the id of the first workspace of a user of the doubles."""
    return user.workspaces[0][0]


def caller_of(user: FakeUser) -> AccessClaims:
    """Return what an access token of a user tells."""
    return AccessClaims(user_id=user.id, session_id=uuid.uuid4())
