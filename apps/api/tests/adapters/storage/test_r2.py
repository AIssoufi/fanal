"""Tests of the storage of the media on R2: the addresses where the browser sends the files, and
those where anyone reads them."""

from datetime import timedelta
from urllib.parse import parse_qs, urlsplit

import pytest

from fanal.adapters.storage.constants import UPLOAD_LIFETIME
from fanal.adapters.storage.presigned_urls import AccessKeys
from fanal.adapters.storage.r2 import R2MediaStorage, host_of
from tests.application.auth.fakes import START

ENDPOINT = "https://account.r2.cloudflarestorage.com"
"""Address of the S3 API of a made-up account."""

PUBLIC_URL = "https://media.fanal.issoufi.fr"
"""Public address of the bucket of production."""

KEYS = AccessKeys(key_id="test-key-id", secret="test-secret")  # noqa: S106 (keys of the tests)
"""Keys of a made-up API token of R2."""

KEY = "0b0c7ae8-0f6a-4d5e-9d0c-6f1f2b9f8c11/6e1c3a7d-2b9a-4f0e-8c7d-5a4b3c2d1e0f.jpg"
"""Key of a file, as the use cases give it."""


@pytest.fixture
def storage() -> R2MediaStorage:
    """Storage on the bucket `fanal-media` of a made-up account."""
    return R2MediaStorage(
        endpoint=ENDPOINT,
        bucket="fanal-media",
        keys=KEYS,
        public_url=PUBLIC_URL,
    )


def test_signs_an_address_of_the_bucket_for_the_type_and_the_size(
    storage: R2MediaStorage,
) -> None:
    target = storage.upload_target(key=KEY, mime_type="image/jpeg", size=2_457_600, now=START)

    parts = urlsplit(target.url)
    query = parse_qs(parts.query)
    assert f"{parts.scheme}://{parts.netloc}" == ENDPOINT
    assert parts.path == f"/fanal-media/{KEY}"
    assert query["X-Amz-SignedHeaders"] == ["content-length;content-type;host"]
    assert query["X-Amz-Credential"] == ["test-key-id/20261203/auto/s3/aws4_request"]
    assert query["X-Amz-Expires"] == [str(int(UPLOAD_LIFETIME.total_seconds()))]
    assert target.method == "PUT"
    assert target.headers == {"Content-Type": "image/jpeg"}
    assert target.expires_at == START + UPLOAD_LIFETIME


def test_ends_the_address_at_the_whole_second_of_its_signature(storage: R2MediaStorage) -> None:
    now = START + timedelta(microseconds=750_000)

    target = storage.upload_target(key=KEY, mime_type="image/jpeg", size=1, now=now)

    assert target.expires_at == START + UPLOAD_LIFETIME


def test_signs_another_address_for_another_size(storage: R2MediaStorage) -> None:
    first = storage.upload_target(key=KEY, mime_type="image/jpeg", size=10, now=START)
    other = storage.upload_target(key=KEY, mime_type="image/jpeg", size=11, now=START)

    assert first.url != other.url


def test_reads_the_files_on_the_public_address_of_the_bucket(storage: R2MediaStorage) -> None:
    assert storage.public_url(KEY) == f"{PUBLIC_URL}/{KEY}"


def test_reads_a_public_address_with_a_trailing_slash() -> None:
    storage = R2MediaStorage(
        endpoint=f"{ENDPOINT}/",
        bucket=" fanal-media ",
        keys=KEYS,
        public_url=f"{PUBLIC_URL}/",
    )

    assert storage.public_url(KEY) == f"{PUBLIC_URL}/{KEY}"
    target = storage.upload_target(key=KEY, mime_type="image/png", size=3, now=START)
    assert urlsplit(target.url).path == f"/fanal-media/{KEY}"


@pytest.mark.parametrize(
    ("endpoint", "public_url"),
    [
        ("http://account.r2.cloudflarestorage.com", PUBLIC_URL),
        (ENDPOINT, "http://media.fanal.issoufi.fr"),
        ("", PUBLIC_URL),
        (ENDPOINT, "media.fanal.issoufi.fr"),
        ("https://", PUBLIC_URL),
    ],
)
def test_refuses_an_address_that_is_not_https(endpoint: str, public_url: str) -> None:
    with pytest.raises(ValueError, match="not an HTTPS address"):
        R2MediaStorage(
            endpoint=endpoint,
            bucket="fanal-media",
            keys=KEYS,
            public_url=public_url,
        )


@pytest.mark.parametrize("bucket", ["", "   "])
def test_refuses_a_bucket_without_a_name(bucket: str) -> None:
    with pytest.raises(ValueError, match="needs a name"):
        R2MediaStorage(
            endpoint=ENDPOINT,
            bucket=bucket,
            keys=KEYS,
            public_url=PUBLIC_URL,
        )


@pytest.mark.parametrize(
    ("address", "expected"),
    [
        (ENDPOINT, "account.r2.cloudflarestorage.com"),
        ("https://localhost:9000/", "localhost:9000"),
    ],
)
def test_reads_the_host_of_an_address(address: str, expected: str) -> None:
    assert host_of(address) == expected
