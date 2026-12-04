"""Media of the workspaces, in Postgres."""

import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import Media
from fanal.application.media.ports import NewMedia, StoredMedia


def stored_media(row: Media) -> StoredMedia:
    """Return a media as the use cases read it."""
    return StoredMedia(
        id=row.id,
        name=row.name,
        mime_type=row.mime_type,
        size=row.size,
        alt_text=row.alt_text,
        key=row.r2_key,
        created_at=row.created_at,
    )


class SqlMediaRepository:
    """Media, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(self, *, workspace_id: uuid.UUID, media: NewMedia, now: datetime) -> uuid.UUID:
        """Save a media of a workspace, created at `now`, and return its id."""
        saved = Media(
            workspace_id=workspace_id,
            name=media.name,
            r2_key=media.key,
            mime_type=media.mime_type,
            size=media.size,
            created_at=now,
        )
        self._session.add(saved)
        await self._session.flush()
        return saved.id

    async def search(self, *, workspace_id: uuid.UUID) -> list[StoredMedia]:
        """Return the media of a workspace, the last created first, then by name."""
        rows = await self._session.scalars(
            select(Media)
            .where(Media.workspace_id == workspace_id)
            .order_by(Media.created_at.desc(), Media.name, Media.id)
        )
        return [stored_media(row) for row in rows]

    async def find(self, *, workspace_id: uuid.UUID, media_id: uuid.UUID) -> StoredMedia | None:
        """Return a media of a workspace, or none when the workspace has no media of this id."""
        row = await self._session.scalar(
            select(Media).where(Media.workspace_id == workspace_id, Media.id == media_id)
        )
        return stored_media(row) if row is not None else None

    async def update_alt_text(
        self, *, workspace_id: uuid.UUID, media_id: uuid.UUID, alt_text: str | None
    ) -> None:
        """Change the description of a media of a workspace."""
        row = await self._session.scalar(
            select(Media).where(Media.workspace_id == workspace_id, Media.id == media_id)
        )
        if row is None:
            return
        row.alt_text = alt_text
        await self._session.flush()
