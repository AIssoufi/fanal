"""Storage of the media files on the disk, in place of R2 on a developer's machine.

The API signs the addresses where the browser sends the files, as R2 would, then receives and
serves the files itself under `/media/files/`.
"""

import hashlib
import hmac
import re
from collections.abc import AsyncIterable
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from urllib.parse import urlencode

import anyio

from fanal.adapters.storage.constants import UPLOAD_LIFETIME, UPLOAD_METHOD
from fanal.application.media.ports import UploadTarget
from fanal.domain.media import MEDIA_EXTENSIONS

FILES_PATH = "media/files"
"""Path of the files on the API, after its base address."""

UUID_PATTERN = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
"""A UUID as Python writes it."""

KEY_PATTERN = re.compile(rf"{UUID_PATTERN}/{UUID_PATTERN}\.[a-z0-9]{{2,5}}")
"""Key of a stored file: the folder of its workspace, a random name and its extension. Any other
key names no file, so no path leaves the folder."""

SIGNING_PURPOSE = b"fanal media upload"
"""Purpose that derives the key of the signatures from the secret, apart from the access tokens."""

PART_SUFFIX = ".part"
"""Suffix of a file being received, renamed once complete."""

MIME_TYPES_BY_EXTENSION = {
    extension: mime_type for mime_type, extension in MEDIA_EXTENSIONS.items()
}
"""Type of a stored file, from the extension of its key."""


@dataclass(frozen=True)
class SignedUpload:
    """Sending of a file, as its address and its headers describe it."""

    key: str
    mime_type: str
    """`Content-Type` of the sending."""
    size: int
    """Size that the address was signed for, in bytes."""
    expires: int
    """End of the validity of the address, in seconds since the epoch."""
    signature: str


class LocalMediaFiles:
    """Files of the media in a folder of the disk, with the key that signs their upload
    addresses."""

    def __init__(self, *, folder: Path, secret: str) -> None:
        self.folder = folder
        self._signing_key = hmac.new(secret.encode(), SIGNING_PURPOSE, hashlib.sha256).digest()

    def sign(self, *, key: str, mime_type: str, size: int, expires: int) -> str:
        """Return the signature of the sending of a file of this key, type and size, valid until
        `expires`."""
        message = f"{key}\n{mime_type}\n{size}\n{expires}".encode()
        return hmac.new(self._signing_key, message, hashlib.sha256).hexdigest()

    def accepts(self, *, upload: SignedUpload, now: datetime) -> bool:
        """Tell whether a sending carries a signature of this storage that is still valid, for its
        key, its type and its size."""
        if self.file_path(upload.key) is None:
            return False
        is_expired = upload.expires < now.timestamp()
        if is_expired:
            return False
        expected = self.sign(
            key=upload.key, mime_type=upload.mime_type, size=upload.size, expires=upload.expires
        )
        return hmac.compare_digest(expected, upload.signature)

    def file_path(self, key: str) -> Path | None:
        """Return where the file of a key lives, or none for a key that this storage never
        gives."""
        if KEY_PATTERN.fullmatch(key) is None:
            return None
        return self.folder / key

    async def save(self, *, key: str, size: int, chunks: AsyncIterable[bytes]) -> bool:
        """Write the file of a key from its chunks, and tell whether it held `size` bytes.

        The file appears only once complete: a sending of another size leaves nothing, and a
        new sending of the key replaces the file.

        Raises:
            ValueError: When the key is not one that this storage gives.
        """
        path = self.file_path(key)
        if path is None:
            raise ValueError(f"No file has the key {key!r}.")
        await anyio.Path(path.parent).mkdir(parents=True, exist_ok=True)
        part = anyio.Path(path.with_name(f"{path.name}{PART_SUFFIX}"))
        received = 0
        async with await anyio.open_file(part, "wb") as file:
            async for chunk in chunks:
                received += len(chunk)
                if received > size:
                    break
                await file.write(chunk)
        if received != size:
            await part.unlink(missing_ok=True)
            return False
        await part.replace(path)
        return True

    async def delete(self, *, key: str, now: datetime) -> None:
        """Delete the file of a key, or do nothing without one, `now` left out: only R2 signs its
        requests. A key that this storage never gives names no file."""
        path = self.file_path(key)
        if path is not None:
            await anyio.Path(path).unlink(missing_ok=True)


def mime_type_of(key: str) -> str | None:
    """Return the type of the file of a key, from its extension, or none for an unknown one."""
    return MIME_TYPES_BY_EXTENSION.get(Path(key).suffix)


class LocalMediaStorage:
    """Storage of the use cases on `LocalMediaFiles`, whose addresses lead to the API itself."""

    def __init__(self, *, files: LocalMediaFiles, base_url: str) -> None:
        self._files = files
        self._base_url = base_url.rstrip("/")

    def public_url(self, key: str) -> str:
        """Return the address where the API serves the file of a key."""
        return f"{self._base_url}/{FILES_PATH}/{key}"

    def upload_target(self, *, key: str, mime_type: str, size: int, now: datetime) -> UploadTarget:
        """Return the address where the browser sends the file, signed for its type and its
        size, valid for `UPLOAD_LIFETIME` after `now`."""
        expires_at = (now + UPLOAD_LIFETIME).replace(microsecond=0)
        expires = int(expires_at.timestamp())
        signature = self._files.sign(key=key, mime_type=mime_type, size=size, expires=expires)
        query = urlencode({"expires": expires, "signature": signature})
        return UploadTarget(
            url=f"{self.public_url(key)}?{query}",
            method=UPLOAD_METHOD,
            headers={"Content-Type": mime_type},
            expires_at=expires_at,
        )
