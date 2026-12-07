"""Signed addresses of the S3 API, which R2 speaks: an address lets whoever holds it send one
request, such as the `PUT` of a file, without the keys of the bucket, until it expires.

The signature is the Signature Version 4 of Amazon, given in the query of the address, as the
documentation of S3 describes it in « Authenticating Requests: Using Query Parameters (AWS
Signature Version 4) ». Every header it signs must come with the request as signed: signing
`Content-Length` and `Content-Type` makes the storage refuse a file of another size or type.
"""

import hashlib
import hmac
import re
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from urllib.parse import quote

ALGORITHM = "AWS4-HMAC-SHA256"
"""Algorithm of the signature, named in the address."""

SCOPE_END = "aws4_request"
"""Last part of the scope of a signature."""

UNSIGNED_PAYLOAD = "UNSIGNED-PAYLOAD"
"""Hash of the body in a signed address: the body is not known when the address is signed."""

MIN_LIFETIME = timedelta(seconds=1)
"""Shortest validity of an address that S3 accepts."""

MAX_LIFETIME = timedelta(days=7)
"""Longest validity of an address that S3 accepts."""

DATE_FORMAT = "%Y%m%d"
"""Day of the signature, in its scope."""

TIMESTAMP_FORMAT = "%Y%m%dT%H%M%SZ"
"""Time of the signature, in `X-Amz-Date`."""

HOST_HEADER = "host"
"""Header that every signature signs: the storage that receives the request."""

BLANKS = re.compile(r"\s+")
"""Runs of blanks in a header value, which the signature reads as one space."""


@dataclass(frozen=True)
class AccessKeys:
    """Key of an API token of the storage, and the secret that signs with it."""

    key_id: str
    """Public part, written in each signed address."""
    secret: str
    """Secret part, which never leaves the API."""


def uri_encode(value: str, *, keep_slashes: bool = False) -> str:
    """Return a value encoded as the signature reads it: every byte but the letters, the digits
    and `-_.~` as `%XX`, in UTF-8, and the slashes too unless `keep_slashes`.

    Example:
        >>> uri_encode("a b/c")
        'a%20b%2Fc'
    """
    return quote(value, safe="/" if keep_slashes else "")


def canonical_header_value(value: str) -> str:
    """Return a header value as the signature reads it: without its surrounding blanks, each
    run of blanks inside as one space."""
    return BLANKS.sub(" ", value.strip())


def canonical_query_of(values: Mapping[str, str]) -> str:
    """Return a query as the signature reads it: each name and value encoded, sorted by name
    then by value.

    Example:
        >>> canonical_query_of({"b": "2", "a": "x y"})
        'a=x%20y&b=2'
    """
    pairs = sorted((uri_encode(name), uri_encode(value)) for name, value in values.items())
    return "&".join(f"{name}={value}" for name, value in pairs)


def signing_key(*, secret: str, day: str, region: str, service: str) -> bytes:
    """Return the key that signs on `day` (`YYYYMMDD`) for a region and a service, derived
    from the secret."""
    key = f"AWS4{secret}".encode()
    for part in (day, region, service, SCOPE_END):
        key = hmac.new(key, part.encode(), hashlib.sha256).digest()
    return key


def presign_url(
    *,
    method: str,
    host: str,
    path: str,
    headers: Mapping[str, str],
    region: str,
    service: str,
    signed_at: datetime,
    lifetime: timedelta,
    keys: AccessKeys,
) -> str:
    """Return the address of a request, signed in its query, valid for `lifetime` after
    `signed_at`.

    Args:
        method: HTTP method of the request, such as `PUT`.
        host: Host of the storage, such as `<account>.r2.cloudflarestorage.com`.
        path: Path of the object, not encoded, such as `/fanal-media/<key>`.
        headers: Headers that the request must carry as given, such as its `Content-Type`;
            `Host` is always signed, from `host`.
        region: Region of the storage, `auto` on R2.
        service: Service of the storage, `s3`.
        signed_at: Time of the signature, with its time zone; its microseconds are dropped.
        lifetime: Validity of the address, a whole number of seconds from 1 second to 7 days.
        keys: Keys of the API token that signs.

    Raises:
        ValueError: For a path that does not start with `/`, a time without time zone, or a
            lifetime outside of what S3 accepts.

    Example:
        >>> presign_url(
        ...     method="PUT",
        ...     host="account.r2.cloudflarestorage.com",
        ...     path="/fanal-media/photo.jpg",
        ...     headers={"Content-Type": "image/jpeg"},
        ...     region="auto",
        ...     service="s3",
        ...     signed_at=datetime(2026, 12, 3, 9, tzinfo=UTC),
        ...     lifetime=timedelta(minutes=15),
        ...     keys=AccessKeys(key_id="KEY", secret="SECRET"),
        ... ).split("?")[0]
        'https://account.r2.cloudflarestorage.com/fanal-media/photo.jpg'
    """
    if not path.startswith("/"):
        raise ValueError(f"The path {path!r} must start with /.")
    if signed_at.tzinfo is None:
        raise ValueError("The time of the signature needs its time zone.")
    is_whole_seconds = lifetime.microseconds == 0
    is_lifetime_accepted = MIN_LIFETIME <= lifetime <= MAX_LIFETIME and is_whole_seconds
    if not is_lifetime_accepted:
        raise ValueError(
            f"S3 accepts a lifetime of whole seconds from {MIN_LIFETIME} to {MAX_LIFETIME}."
        )

    moment = signed_at.astimezone(UTC)
    day = moment.strftime(DATE_FORMAT)
    timestamp = moment.strftime(TIMESTAMP_FORMAT)
    scope = f"{day}/{region}/{service}/{SCOPE_END}"

    signed_headers = {
        name.lower(): canonical_header_value(value)
        for name, value in headers.items()
        if name.lower() != HOST_HEADER
    }
    signed_headers[HOST_HEADER] = host
    header_names = sorted(signed_headers)
    signed_header_list = ";".join(header_names)

    query = {
        "X-Amz-Algorithm": ALGORITHM,
        "X-Amz-Credential": f"{keys.key_id}/{scope}",
        "X-Amz-Date": timestamp,
        "X-Amz-Expires": str(int(lifetime.total_seconds())),
        "X-Amz-SignedHeaders": signed_header_list,
    }
    canonical_query = canonical_query_of(query)
    encoded_path = uri_encode(path, keep_slashes=True)
    canonical_request = "\n".join(
        [
            method,
            encoded_path,
            canonical_query,
            "".join(f"{name}:{signed_headers[name]}\n" for name in header_names),
            signed_header_list,
            UNSIGNED_PAYLOAD,
        ]
    )
    string_to_sign = "\n".join(
        [ALGORITHM, timestamp, scope, hashlib.sha256(canonical_request.encode()).hexdigest()]
    )
    key = signing_key(secret=keys.secret, day=day, region=region, service=service)
    signature = hmac.new(key, string_to_sign.encode(), hashlib.sha256).hexdigest()
    return f"https://{host}{encoded_path}?{canonical_query}&X-Amz-Signature={signature}"
