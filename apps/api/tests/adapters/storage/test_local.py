"""Tests of the storage of the media files on the disk: the signed addresses, the keys, and the
writing of the files."""

import secrets
import uuid
from collections.abc import AsyncIterator, Iterable
from dataclasses import replace
from datetime import timedelta
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlsplit

import pytest

from fanal.adapters.storage.constants import UPLOAD_LIFETIME
from fanal.adapters.storage.local import (
    LocalMediaFiles,
    LocalMediaStorage,
    SignedUpload,
    mime_type_of,
)
from tests.application.auth.fakes import START

SECRET = secrets.token_hex(32)
"""Secret of the signatures of the tests."""

KEY = f"{uuid.uuid4()}/{uuid.uuid4()}.jpg"
"""Key of a photo, as the use cases give it."""

SIZE = 5
"""Size of the photo of the tests, in bytes."""


@pytest.fixture
def files(tmp_path: Path) -> LocalMediaFiles:
    """Files of a folder of the test."""
    return LocalMediaFiles(folder=tmp_path / "uploads", secret=SECRET)


def signed_upload(files: LocalMediaFiles, **changes: Any) -> SignedUpload:
    """Return the sending of the photo, signed for one minute after `START`, with changes."""
    expires = int((START + timedelta(minutes=1)).timestamp())
    upload = SignedUpload(
        key=KEY,
        mime_type="image/jpeg",
        size=SIZE,
        expires=expires,
        signature=files.sign(key=KEY, mime_type="image/jpeg", size=SIZE, expires=expires),
    )
    return replace(upload, **changes)


async def chunks_of(parts: Iterable[bytes]) -> AsyncIterator[bytes]:
    """Return the chunks of a sending."""
    for part in parts:
        yield part


def test_signs_an_address_on_the_api_for_the_type_and_the_size(files: LocalMediaFiles) -> None:
    storage = LocalMediaStorage(files=files, base_url="https://api.test/")
    now = START.replace(microsecond=123_456)

    target = storage.upload_target(key=KEY, mime_type="image/jpeg", size=SIZE, now=now)

    address = urlsplit(target.url)
    query = parse_qs(address.query)
    expires = int(query["expires"][0])
    assert (
        f"{address.scheme}://{address.netloc}{address.path}"
        == f"https://api.test/media/files/{KEY}"
    )
    assert target.method == "PUT"
    assert target.headers == {"Content-Type": "image/jpeg"}
    assert target.expires_at == START + UPLOAD_LIFETIME
    assert expires == int((START + UPLOAD_LIFETIME).timestamp())
    upload = SignedUpload(
        key=KEY, mime_type="image/jpeg", size=SIZE, expires=expires, signature=query["signature"][0]
    )
    assert files.accepts(upload=upload, now=START)


def test_serves_the_files_on_the_api(files: LocalMediaFiles) -> None:
    storage = LocalMediaStorage(files=files, base_url="https://api.test/")

    assert storage.public_url(KEY) == f"https://api.test/media/files/{KEY}"


def test_accepts_a_sending_until_its_address_expires(files: LocalMediaFiles) -> None:
    upload = signed_upload(files)

    assert files.accepts(upload=upload, now=START)
    assert files.accepts(upload=upload, now=START + timedelta(minutes=1))
    assert not files.accepts(upload=upload, now=START + timedelta(minutes=1, microseconds=1))


@pytest.mark.parametrize(
    "changes",
    [
        {"key": f"{uuid.uuid4()}/{uuid.uuid4()}.jpg"},
        {"mime_type": "image/png"},
        {"mime_type": ""},
        {"size": SIZE + 1},
        {"size": -1},
        {"expires": int((START + timedelta(hours=1)).timestamp())},
        {"signature": "0" * 64},
        {"signature": ""},
    ],
)
def test_refuses_a_sending_that_its_address_was_not_signed_for(
    files: LocalMediaFiles, changes: dict[str, object]
) -> None:
    assert not files.accepts(upload=signed_upload(files, **changes), now=START)


def test_refuses_a_signature_of_another_secret(files: LocalMediaFiles, tmp_path: Path) -> None:
    other = LocalMediaFiles(folder=tmp_path, secret=secrets.token_hex(32))

    assert not files.accepts(upload=signed_upload(other), now=START)


def test_refuses_a_key_that_it_never_gives(files: LocalMediaFiles) -> None:
    key = "../../etc/passwd"
    upload = SignedUpload(
        key=key,
        mime_type="image/jpeg",
        size=SIZE,
        expires=int(START.timestamp()),
        signature=files.sign(
            key=key, mime_type="image/jpeg", size=SIZE, expires=int(START.timestamp())
        ),
    )

    assert not files.accepts(upload=upload, now=START)


def test_keeps_a_file_under_its_key(files: LocalMediaFiles, tmp_path: Path) -> None:
    assert files.file_path(KEY) == tmp_path / "uploads" / KEY


@pytest.mark.parametrize(
    "key",
    [
        "../secret.jpg",
        f"{uuid.uuid4()}/../../{uuid.uuid4()}.jpg",
        f"{uuid.uuid4()}/{uuid.uuid4()}",
        f"{uuid.uuid4()}/{uuid.uuid4()}.jpg/extra",
        f"{str(uuid.uuid4()).upper()}/{uuid.uuid4()}.jpg",
        f"/{uuid.uuid4()}/{uuid.uuid4()}.jpg",
        f"{uuid.uuid4()}.jpg",
        "",
    ],
)
def test_names_no_file_for_another_key(files: LocalMediaFiles, key: str) -> None:
    assert files.file_path(key) is None


@pytest.mark.parametrize(
    ("key", "mime_type"),
    [
        ("a/b.jpg", "image/jpeg"),
        ("a/b.webp", "image/webp"),
        ("a/b.mov", "video/quicktime"),
        ("a/b.exe", None),
        ("a/b", None),
        ("", None),
    ],
)
def test_tells_the_type_of_a_file_from_its_key(key: str, mime_type: str | None) -> None:
    assert mime_type_of(key) == mime_type


@pytest.mark.anyio
async def test_writes_a_whole_file(files: LocalMediaFiles) -> None:
    saved = await files.save(key=KEY, size=SIZE, chunks=chunks_of([b"ab", b"", b"cde"]))

    path = files.file_path(KEY)
    assert saved
    assert path is not None
    assert path.read_bytes() == b"abcde"
    assert sorted(file.name for file in path.parent.iterdir()) == [path.name]


@pytest.mark.anyio
async def test_replaces_the_file_of_a_key(files: LocalMediaFiles) -> None:
    await files.save(key=KEY, size=SIZE, chunks=chunks_of([b"abcde"]))

    saved = await files.save(key=KEY, size=SIZE, chunks=chunks_of([b"vwxyz"]))

    path = files.file_path(KEY)
    assert saved
    assert path is not None
    assert path.read_bytes() == b"vwxyz"


@pytest.mark.anyio
@pytest.mark.parametrize("parts", [[b"abcd"], [b"abc", b"def"], [b""], []])
async def test_leaves_nothing_of_a_file_of_another_size(
    files: LocalMediaFiles, parts: list[bytes]
) -> None:
    saved = await files.save(key=KEY, size=SIZE, chunks=chunks_of(parts))

    path = files.file_path(KEY)
    assert not saved
    assert path is not None
    assert list(path.parent.iterdir()) == []


@pytest.mark.anyio
async def test_refuses_to_write_under_another_key(files: LocalMediaFiles, tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="No file has the key"):
        await files.save(key="../evil.jpg", size=SIZE, chunks=chunks_of([b"abcde"]))

    assert not (tmp_path / "evil.jpg").exists()


@pytest.mark.anyio
async def test_deletes_the_file_of_a_key(files: LocalMediaFiles) -> None:
    await files.save(key=KEY, size=SIZE, chunks=chunks_of([b"abcde"]))
    path = files.file_path(KEY)
    assert path is not None

    await files.delete(key=KEY, now=START)

    assert not path.exists()


@pytest.mark.anyio
async def test_deletes_a_missing_file_without_a_failure(files: LocalMediaFiles) -> None:
    await files.delete(key=KEY, now=START)


@pytest.mark.anyio
async def test_deletes_nothing_outside_of_its_folder(
    files: LocalMediaFiles, tmp_path: Path
) -> None:
    outside = tmp_path / "keep.jpg"
    outside.write_bytes(b"abcde")

    await files.delete(key="../keep.jpg", now=START)

    assert outside.exists()
