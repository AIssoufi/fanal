"""Routes of the files of the local storage, which stand in for R2 on a developer's machine.

The browser sends a file to the signed address of `POST /media/upload-url`, then reads it at the
address of the media: nobody guesses a key. They stay out of the OpenAPI document, which
describes the API and not its storage.
"""

from http import HTTPStatus

from fastapi import APIRouter, Request, Response
from fastapi.responses import FileResponse

from fanal.adapters.storage.local import FILES_PATH, SignedUpload, mime_type_of
from fanal.api.dependencies import Resources
from fanal.api.problems import ProblemError

router = APIRouter(prefix=f"/{FILES_PATH}", include_in_schema=False)

CONTENT_TYPE_HEADER = "content-type"
"""Header of the type of the file sent."""

CONTENT_LENGTH_HEADER = "content-length"
"""Header of the size of the file sent, which browsers always give for a file."""

UNKNOWN_SIZE = -1
"""Size of a sending without a valid `Content-Length`: no address is signed for it."""


def read_content_length(request: Request) -> int:
    """Return the size that a sending announces, or `UNKNOWN_SIZE` without a valid one."""
    value = request.headers.get(CONTENT_LENGTH_HEADER, "").strip()
    if not value.isascii() or not value.isdigit():
        return UNKNOWN_SIZE
    return int(value)


def file_not_found() -> ProblemError:
    """Return the problem of a key that names no file."""
    return ProblemError(
        status=HTTPStatus.NOT_FOUND,
        code="media-file-not-found",
        title="Media file not found",
        detail="No file has this key.",
    )


@router.put("/{key:path}", status_code=HTTPStatus.NO_CONTENT)
async def put_media_file(
    key: str, request: Request, resources: Resources, expires: int = 0, signature: str = ""
) -> Response:
    """Receive the file of a signed address, and keep it under its key.

    Raises:
        ProblemError: 403 when the address is expired, or signed for another key, type or
            size than the `Content-Type` and the `Content-Length` of the sending; 400 when the
            file holds another number of bytes than its `Content-Length`.
    """
    files = resources.media_files
    upload = SignedUpload(
        key=key,
        mime_type=request.headers.get(CONTENT_TYPE_HEADER, "").strip().lower(),
        size=read_content_length(request),
        expires=expires,
        signature=signature,
    )
    if not files.accepts(upload=upload, now=resources.clock.now()):
        raise ProblemError(
            status=HTTPStatus.FORBIDDEN,
            code="invalid-upload-url",
            title="Upload address refused",
            detail=(
                "The address is expired, or signed for another type or size of file: ask "
                "POST /media/upload-url for a new one."
            ),
        )
    is_complete = await files.save(key=key, size=upload.size, chunks=request.stream())
    if not is_complete:
        raise ProblemError(
            status=HTTPStatus.BAD_REQUEST,
            code="upload-size-mismatch",
            title="Upload size mismatch",
            detail="The file does not hold the number of bytes that its Content-Length tells.",
        )
    return Response(status_code=HTTPStatus.NO_CONTENT)


@router.get("/{key:path}")
async def get_media_file(key: str, resources: Resources) -> FileResponse:
    """Serve the file of a key.

    Raises:
        ProblemError: 404 when no file has this key.
    """
    path = resources.media_files.file_path(key)
    mime_type = mime_type_of(key)
    if path is None or mime_type is None or not path.is_file():
        raise file_not_found()
    return FileResponse(path, media_type=mime_type)
