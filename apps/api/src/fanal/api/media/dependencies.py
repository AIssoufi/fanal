"""Dependencies of the routes of the media: the storage of their files and the services of their
use cases."""

from typing import Annotated

from fastapi import Depends, Request

from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.media import SqlMediaRepository
from fanal.adapters.storage.local import LocalMediaStorage
from fanal.api.dependencies import DatabaseSession, Resources
from fanal.application.media.ports import MediaServices, MediaStorage


def get_media_storage(request: Request, resources: Resources) -> MediaStorage:
    """Return the storage of the media files: R2 once its settings are set, otherwise the disk,
    whose addresses lead to the API of the request."""
    if resources.media_storage is not None:
        return resources.media_storage
    return LocalMediaStorage(files=resources.media_files, base_url=str(request.base_url))


Storage = Annotated[MediaStorage, Depends(get_media_storage)]
"""Storage of the media files."""


def get_media_services(
    session: DatabaseSession, resources: Resources, storage: Storage
) -> MediaServices:
    """Return the dependencies of the use cases, on the database session of the request."""
    return MediaServices(
        media=SqlMediaRepository(session),
        storage=storage,
        members=SqlAccountRepository(session),
        clock=resources.clock,
        unit_of_work=session,
    )


Services = Annotated[MediaServices, Depends(get_media_services)]
"""Dependencies of the use cases of the media."""
