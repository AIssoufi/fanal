"""Refusals of the use cases of the media, which the API turns into problem details."""

from fanal.domain.media import UploadIssue


class MediaError(Exception):
    """A use case of the media refused the request."""


class MediaNotFoundError(MediaError):
    """The workspace of the user has no media of this id, whether it never existed or belongs to
    another workspace: the error does not tell which."""

    def __init__(self) -> None:
        super().__init__("Your workspace has no media of this id.")


class MediaRoleNotAllowedError(MediaError):
    """The role of the user in their workspace does not let them change the media."""

    def __init__(self) -> None:
        super().__init__("Your role in the workspace lets you read the media, not change them.")


UPLOAD_ISSUE_MESSAGES = {
    UploadIssue.UNSUPPORTED_TYPE: (
        "Only JPEG, PNG, WebP and GIF images, and MP4 and QuickTime videos, can be uploaded."
    ),
    UploadIssue.EMPTY_FILE: "The file is empty.",
    UploadIssue.TOO_LARGE: "The file is larger than its kind allows.",
}
"""Explanation of each issue of an upload, for the developers."""


class UploadRefusedError(MediaError):
    """The file may not be uploaded: its type or its size breaks the rules."""

    def __init__(self, issue: UploadIssue) -> None:
        super().__init__(UPLOAD_ISSUE_MESSAGES[issue])
        self.issue = issue
