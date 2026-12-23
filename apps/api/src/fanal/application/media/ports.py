"""What the use cases of the media read, write and depend on."""

import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Protocol

from fanal.application.auth.ports import Clock, UnitOfWork
from fanal.application.members import MemberDirectory
from fanal.domain.media import MediaKind, media_kind


@dataclass(frozen=True)
class StoredMedia:
    """Image or video of the library of a workspace."""

    id: uuid.UUID
    name: str
    """Name that the library shows, from the name of the uploaded file."""
    mime_type: str
    size: int
    """Size of the file, in bytes."""
    alt_text: str | None
    """Description of the image for the people who cannot see it; none until it is written."""
    key: str
    """Key of the file in the storage."""
    created_at: datetime

    @property
    def kind(self) -> MediaKind:
        """Kind of the media, an image for a type that is no longer known."""
        return media_kind(self.mime_type) or MediaKind.IMAGE


@dataclass(frozen=True)
class NewMedia:
    """Values of a media whose file is about to be uploaded."""

    name: str
    mime_type: str
    size: int
    key: str


@dataclass(frozen=True)
class NewUpload:
    """File that a member is about to upload, as their browser describes it."""

    file_name: str
    mime_type: str
    size: int
    """Size of the file, in bytes."""


@dataclass(frozen=True)
class UploadTarget:
    """Where and how the browser sends the file, straight to the storage."""

    url: str
    method: str
    """HTTP method of the sending, such as `PUT`."""
    headers: dict[str, str]
    """Headers that the sending must carry, such as its `Content-Type`."""
    expires_at: datetime
    """End of the validity of the address."""


@dataclass(frozen=True)
class CreatedUpload:
    """Media written in the library, and where to send its file."""

    media: StoredMedia
    target: UploadTarget


class MediaRepository(Protocol):
    """Media of the workspaces."""

    async def create(self, *, workspace_id: uuid.UUID, media: NewMedia, now: datetime) -> uuid.UUID:
        """Save a media of a workspace, created at `now`, and return its id."""
        ...

    async def search(self, *, workspace_id: uuid.UUID) -> list[StoredMedia]:
        """Return the media of a workspace, the last created first."""
        ...

    async def find(self, *, workspace_id: uuid.UUID, media_id: uuid.UUID) -> StoredMedia | None:
        """Return a media of a workspace, or none when the workspace has no media of this id."""
        ...

    async def update_alt_text(
        self, *, workspace_id: uuid.UUID, media_id: uuid.UUID, alt_text: str | None
    ) -> None:
        """Change the description of a media of a workspace."""
        ...


class MediaStorage(Protocol):
    """Where the files of the media live: R2 online, a folder of the disk on a developer's
    machine."""

    def upload_target(self, *, key: str, mime_type: str, size: int, now: datetime) -> UploadTarget:
        """Return a signed address where the browser sends the file of this key, type and size,
        valid for a short while after `now`."""
        ...

    def public_url(self, key: str) -> str:
        """Return the address where the file of a key is read."""
        ...


class MediaFiles(Protocol):
    """Files of the media in their storage, as the dispatcher deletes them."""

    async def delete(self, *, key: str, now: datetime) -> None:
        """Delete the file of a key, at `now`. A file that is not there is no failure."""
        ...


@dataclass(frozen=True)
class MediaServices:
    """Everything that the use cases of the media depend on."""

    media: MediaRepository
    storage: MediaStorage
    members: MemberDirectory
    clock: Clock
    unit_of_work: UnitOfWork
