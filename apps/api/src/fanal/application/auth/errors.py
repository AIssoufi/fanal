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


class InvalidResetLinkError(AuthError):
    """The password reset link is unknown, already used, replaced or expired."""

    def __init__(self) -> None:
        super().__init__("This password reset link is no longer valid: ask for a new one.")


class InvalidAccessTokenError(AuthError):
    """The access token is missing, malformed, forged, expired or names no account."""

    def __init__(self, reason: str = "Send a valid access token.") -> None:
        super().__init__(reason)


class WrongPasswordError(AuthError):
    """The current password given to change it is wrong."""

    def __init__(self) -> None:
        super().__init__("The current password is wrong.")


class CurrentPasswordMissingError(AuthError):
    """The account has a password, but the request to change it gave no current one."""

    def __init__(self) -> None:
        super().__init__("Give the current password: this account has one.")


class GoogleSignInUnavailableError(AuthError):
    """The API has no OAuth client of Google, so no one can sign in with Google."""

    def __init__(self) -> None:
        super().__init__("The sign-in with Google is off on this API: sign in with a password.")


class DemoUnavailableError(AuthError):
    """The shared account of the demo is missing, or belongs to no workspace: the demo data
    is not there, as before its first seed."""

    def __init__(self) -> None:
        super().__init__("The demo is not available right now: try again later.")


class DemoAccountLockedError(AuthError):
    """The shared account of the demo keeps its address and its password, so that no visitor
    locks the others out."""

    def __init__(self) -> None:
        super().__init__("The shared demo account keeps its e-mail address and its password.")


class DemoAccountDeletionError(DemoAccountLockedError):
    """The shared account of the demo cannot be deleted. The detail is the text of the designer,
    in French, since the deletion can also be asked for by a direct call."""

    def __init__(self) -> None:
        AuthError.__init__(
            self,
            "Compte de démonstration partagé\u00a0: il ne se supprime pas. Rien n’est supprimé.",
        )


class DeletionPasswordError(AuthError):
    """The password given to delete an account is wrong."""

    def __init__(self) -> None:
        super().__init__("The password is wrong: nothing is deleted.")


class DeletionProofMissingError(AuthError):
    """A deletion came without a password, and the browser holds no proof from Google, or one that
    served already."""

    def __init__(self) -> None:
        super().__init__("Confirm with Google first: nothing is deleted.")


class DeletionProofExpiredError(AuthError):
    """The proof from Google of a deletion is too old."""

    def __init__(self) -> None:
        super().__init__("The proof from Google expired: nothing is deleted, confirm again.")


class GoogleSignUpExpiredError(AuthError):
    """The browser has no address that Google verified for a sign-up, or it waited too long:
    the user must sign in with Google again."""

    def __init__(self) -> None:
        super().__init__("The sign-up with Google expired: sign in with Google again.")


class NameRequiredError(AuthError):
    """Google gave no name for the account, and the step of the sign-up sent none either."""

    def __init__(self) -> None:
        super().__init__("Give a name that is not blank: Google did not give one.")
