"""Tests of the signed addresses of the S3 API, on the example of the documentation of Amazon S3,
then on the rules that R2 relies on: the signed headers, the encoding and the lifetimes."""

from datetime import UTC, datetime, timedelta, timezone
from typing import Any
from urllib.parse import parse_qs, urlsplit

import pytest

from fanal.adapters.storage.presigned_urls import (
    AccessKeys,
    canonical_header_value,
    canonical_query_of,
    presign_url,
    uri_encode,
)

EXAMPLE_SECRET = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"  # noqa: S105 (example of Amazon)
"""Secret of the examples of the documentation of Amazon, which opens no account."""

EXAMPLE_KEYS = AccessKeys(key_id="AKIAIOSFODNN7EXAMPLE", secret=EXAMPLE_SECRET)
"""Keys of the examples of the documentation of Amazon."""

OTHER_SECRET = "another secret"  # noqa: S105 (secret of the tests)
"""Secret of another API token."""

EXAMPLE_SIGNATURE = "aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404"
"""Signature of the example « Authenticating Requests: Using Query Parameters » of S3."""

SIGNED_AT = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the signatures of the tests."""

PUT_VALUES: dict[str, Any] = {
    "method": "PUT",
    "host": "account.r2.cloudflarestorage.com",
    "path": "/fanal-media/workspace/photo.jpg",
    "headers": {"Content-Type": "image/jpeg", "Content-Length": "2457600"},
    "region": "auto",
    "service": "s3",
    "signed_at": SIGNED_AT,
    "lifetime": timedelta(minutes=15),
    "keys": EXAMPLE_KEYS,
}
"""Sending of a photo to R2, as the API signs it."""


def sign(**changes: Any) -> str:
    """Return the address of the sending of the photo, with some values changed."""
    return presign_url(**{**PUT_VALUES, **changes})


def query_of(url: str) -> dict[str, str]:
    """Return the query of an address, one value per name."""
    return {name: value for name, [value] in parse_qs(urlsplit(url).query).items()}


def test_signs_the_example_of_the_documentation_of_s3() -> None:
    url = presign_url(
        method="GET",
        host="examplebucket.s3.amazonaws.com",
        path="/test.txt",
        headers={},
        region="us-east-1",
        service="s3",
        signed_at=datetime(2013, 5, 24, tzinfo=UTC),
        lifetime=timedelta(days=1),
        keys=EXAMPLE_KEYS,
    )

    assert url == (
        "https://examplebucket.s3.amazonaws.com/test.txt"
        "?X-Amz-Algorithm=AWS4-HMAC-SHA256"
        "&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request"
        "&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host"
        f"&X-Amz-Signature={EXAMPLE_SIGNATURE}"
    )


def test_signs_the_type_and_the_length_of_a_sending() -> None:
    query = query_of(sign())

    assert query["X-Amz-SignedHeaders"] == "content-length;content-type;host"
    assert query["X-Amz-Credential"] == "AKIAIOSFODNN7EXAMPLE/20261203/auto/s3/aws4_request"
    assert query["X-Amz-Date"] == "20261203T090000Z"
    assert query["X-Amz-Expires"] == "900"
    assert len(query["X-Amz-Signature"]) == 64


@pytest.mark.parametrize(
    "changes",
    [
        {"headers": {"Content-Type": "image/png", "Content-Length": "2457600"}},
        {"headers": {"Content-Type": "image/jpeg", "Content-Length": "2457601"}},
        {"path": "/fanal-media/workspace/other.jpg"},
        {"method": "GET"},
        {"host": "other.r2.cloudflarestorage.com"},
        {"signed_at": SIGNED_AT + timedelta(seconds=1)},
        {"lifetime": timedelta(minutes=16)},
        {"keys": AccessKeys(key_id="AKIAIOSFODNN7EXAMPLE", secret=OTHER_SECRET)},
    ],
)
def test_signs_each_value_of_the_sending(changes: dict[str, Any]) -> None:
    signature = query_of(sign())["X-Amz-Signature"]

    assert query_of(sign(**changes))["X-Amz-Signature"] != signature


def test_reads_the_names_of_the_headers_whatever_their_case_and_their_blanks() -> None:
    url = sign(headers={"content-TYPE": "  image/jpeg ", "CONTENT-LENGTH": "2457600"})

    assert url == sign()


def test_signs_the_host_from_its_own_value_only() -> None:
    url = sign(headers={**PUT_VALUES["headers"], "Host": "elsewhere.example"})

    assert url == sign()


def test_reads_a_time_of_another_zone_as_the_same_moment() -> None:
    paris = timezone(timedelta(hours=1))

    assert sign(signed_at=SIGNED_AT.astimezone(paris)) == sign()


def test_drops_the_microseconds_of_the_time() -> None:
    assert sign(signed_at=SIGNED_AT.replace(microsecond=999_999)) == sign()


def test_encodes_the_path_but_its_slashes() -> None:
    url = sign(path="/fanal-media/le four/été.jpg")

    assert urlsplit(url).path == "/fanal-media/le%20four/%C3%A9t%C3%A9.jpg"


@pytest.mark.parametrize("lifetime", [timedelta(seconds=1), timedelta(days=7)])
def test_signs_for_the_lifetimes_that_s3_accepts(lifetime: timedelta) -> None:
    query = query_of(sign(lifetime=lifetime))

    assert query["X-Amz-Expires"] == str(int(lifetime.total_seconds()))


@pytest.mark.parametrize(
    "lifetime",
    [
        timedelta(0),
        timedelta(seconds=-60),
        timedelta(days=7, seconds=1),
        timedelta(minutes=15, milliseconds=500),
    ],
)
def test_refuses_a_lifetime_that_s3_refuses(lifetime: timedelta) -> None:
    with pytest.raises(ValueError, match="lifetime"):
        sign(lifetime=lifetime)


def test_refuses_a_time_without_its_zone() -> None:
    with pytest.raises(ValueError, match="time zone"):
        sign(signed_at=datetime(2026, 12, 3, 9, 0))


@pytest.mark.parametrize("path", ["", "fanal-media/photo.jpg"])
def test_refuses_a_path_that_does_not_start_with_a_slash(path: str) -> None:
    with pytest.raises(ValueError, match="must start with /"):
        sign(path=path)


@pytest.mark.parametrize(
    ("value", "keep_slashes", "expected"),
    [
        ("AZaz09-_.~", False, "AZaz09-_.~"),
        ("a b+c=d&e", False, "a%20b%2Bc%3Dd%26e"),
        ("a/b", False, "a%2Fb"),
        ("a/b", True, "a/b"),
        ("é", False, "%C3%A9"),
        ("", False, ""),
    ],
)
def test_encodes_as_the_signature_reads(value: str, keep_slashes: bool, expected: str) -> None:
    assert uri_encode(value, keep_slashes=keep_slashes) == expected


@pytest.mark.parametrize(
    ("value", "expected"),
    [("image/jpeg", "image/jpeg"), ("  a   b \t c ", "a b c"), ("", ""), ("   ", "")],
)
def test_reads_a_header_value_without_its_extra_blanks(value: str, expected: str) -> None:
    assert canonical_header_value(value) == expected


def test_sorts_and_encodes_a_query() -> None:
    assert canonical_query_of({"b": "2", "a": "x y", "A": "z"}) == "A=z&a=x%20y&b=2"


def test_writes_an_empty_query_as_nothing() -> None:
    assert canonical_query_of({}) == ""
