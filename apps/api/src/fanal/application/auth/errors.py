"""Refusals of the use cases of the authentication, which the API turns into problem details."""

from datetime import timedelta


class AuthError(Exception):
    """A use case of the authentication refused the request."""


class InvalidCredentialsError(AuthError):
    """No account matches this address and this password; the error does not tell which."""

    def __init__(self) -> None:
        super().__init__("The e-mail address or the password is wrong.")


class EmailTakenError(AuthError):
    """Another account already uses this e-mail address."""

    def __init__(self) -> None:
        super().__init__("An account already uses this e-mail address.")


class NoWorkspaceError(AuthError):
    """The user belongs to no workspace, so no session can open on one."""

    def __init__(self) -> None:
        super().__init__("This account belongs to no workspace.")


class InvalidSessionError(AuthError):
    """The refresh token is missing, unknown, expired or no longer valid."""

    def __init__(self) -> None:
        super().__init__("The session is closed: sign in again.")


class TooManyAttemptsError(AuthError):
    """Too many attempts in a short time: the next one must wait."""

    def __init__(self, retry_after: timedelta) -> None:
        super().__init__("Too many attempts: try again later.")
        self.retry_after = retry_after
        """How long the client must wait before the next attempt."""
