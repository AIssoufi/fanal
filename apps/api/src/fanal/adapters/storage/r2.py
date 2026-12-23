"""Storage of the media files in Cloudflare R2, online.

The browser sends each file straight to the bucket, at an address of the S3 API of R2 that the
API signs for the type and the size of the file. Anyone then reads the file at the public address
of the bucket, its custom domain, as the files of the disk are read on a developer's machine.

The API itself only sends the requests that delete a file, signed in the same way.
"""

from datetime import datetime, timedelta
from urllib.parse import quote, urlsplit

import httpx

from fanal.adapters.storage.constants import UPLOAD_LIFETIME, UPLOAD_METHOD
from fanal.adapters.storage.presigned_urls import AccessKeys, presign_url
from fanal.application.media.ports import UploadTarget

R2_REGION = "auto"
"""Region of every bucket of R2 for the S3 API."""

S3_SERVICE = "s3"
"""Service of the S3 API, in the scope of the signatures."""

SECURE_SCHEME = "https"
"""Scheme of the addresses of R2 and of its custom domains."""

DELETE_METHOD = "DELETE"
"""HTTP method that deletes a file."""

DELETE_LIFETIME = timedelta(minutes=1)
"""How long the signed request that deletes a file stays valid: the API sends it at once."""

REQUEST_TIMEOUT_SECONDS = 10.0
"""Longest wait for R2: past it, the job tries again later rather than holding the run."""

MISSING_FILE_CODE = "NoSuchKey"
"""Code of the S3 API for a file that is not in the bucket."""

MAX_ERROR_LENGTH = 300
"""Most characters of the answer of R2 that an error keeps, for the `last_error` of a job."""


class MediaDeletionError(Exception):
    """R2 refused to delete a file, or failed to. The message holds its status and answer, never
    the signed address of the request."""


def host_of(address: str) -> str:
    """Return the host of an HTTPS address, such as `<account>.r2.cloudflarestorage.com`.

    Raises:
        ValueError: For an address that is not HTTPS, or has no host.
    """
    parts = urlsplit(address)
    if parts.scheme != SECURE_SCHEME or not parts.hostname:
        raise ValueError(f"{address!r} is not an HTTPS address.")
    return parts.netloc


class R2MediaStorage:
    """Storage of the use cases on a bucket of R2: signed addresses of its S3 API to send and
    delete the files, the public address of the bucket to read them."""

    def __init__(
        self,
        *,
        endpoint: str,
        bucket: str,
        keys: AccessKeys,
        public_url: str,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        """Check the addresses, at start rather than at the first upload.

        Args:
            endpoint: Address of the S3 API of the account, such as
                `https://<account>.r2.cloudflarestorage.com`.
            bucket: Name of the bucket, such as `fanal-media`.
            keys: Keys of an API token of R2 that may write and delete in the bucket.
            public_url: Public address of the bucket, such as `https://media.fanal.issoufi.fr`.
            transport: Transport of the HTTP client; the network by default, a fake one in tests.

        Raises:
            ValueError: When an address is not HTTPS, or the bucket has no name.
        """
        if not bucket.strip():
            raise ValueError("The bucket of R2 needs a name.")
        host_of(public_url)
        self._host = host_of(endpoint)
        self._bucket = bucket.strip()
        self._keys = keys
        self._public_url = public_url.rstrip("/")
        self._transport = transport

    def public_url(self, key: str) -> str:
        """Return the address where anyone reads the file of a key, on the public address of the
        bucket."""
        return f"{self._public_url}/{quote(key)}"

    def upload_target(self, *, key: str, mime_type: str, size: int, now: datetime) -> UploadTarget:
        """Return the address of R2 where the browser sends the file, signed for its type and its
        size, valid for `UPLOAD_LIFETIME` after `now`.

        The browser sends `Content-Length` itself, from the file: R2 refuses a file of another
        size or type than signed.
        """
        signed_at = now.replace(microsecond=0)
        url = presign_url(
            method=UPLOAD_METHOD,
            host=self._host,
            path=f"/{self._bucket}/{key}",
            headers={"Content-Type": mime_type, "Content-Length": str(size)},
            region=R2_REGION,
            service=S3_SERVICE,
            signed_at=signed_at,
            lifetime=UPLOAD_LIFETIME,
            keys=self._keys,
        )
        return UploadTarget(
            url=url,
            method=UPLOAD_METHOD,
            headers={"Content-Type": mime_type},
            expires_at=signed_at + UPLOAD_LIFETIME,
        )

    async def delete(self, *, key: str, now: datetime) -> None:
        """Delete the file of a key from the bucket, with a request signed at `now`. R2 answers
        the same whether the file was there or not.

        Raises:
            MediaDeletionError: When R2 answers with an error status, such as 403 for a token
                that may not delete.
            httpx.HTTPError: When R2 cannot be reached in time.
        """
        url = presign_url(
            method=DELETE_METHOD,
            host=self._host,
            path=f"/{self._bucket}/{key}",
            headers={},
            region=R2_REGION,
            service=S3_SERVICE,
            signed_at=now,
            lifetime=DELETE_LIFETIME,
            keys=self._keys,
        )
        async with httpx.AsyncClient(
            transport=self._transport, timeout=REQUEST_TIMEOUT_SECONDS
        ) as client:
            response = await client.delete(url)
        is_already_gone = (
            response.status_code == httpx.codes.NOT_FOUND and MISSING_FILE_CODE in response.text
        )
        if response.is_error and not is_already_gone:
            raise MediaDeletionError(
                f"R2 answered {response.status_code}: {response.text[:MAX_ERROR_LENGTH]}"
            )
