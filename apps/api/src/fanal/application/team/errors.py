"""Refusals of the use cases of the team, which the API turns into problem details."""

from dataclasses import dataclass


class TeamError(Exception):
    """A use case of the team refused the request."""


class TeamRoleNotAllowedError(TeamError):
    """The role of the user in their workspace does not let them manage its team."""

    def __init__(self) -> None:
        super().__init__("Only the admins of the workspace invite members and change their roles.")


class MemberNotFoundError(TeamError):
    """The workspace has no member of this id, whether the user does not exist or belongs to
    another workspace: the error does not tell which."""

    def __init__(self) -> None:
        super().__init__("Your workspace has no member of this id.")


class LastAdminError(TeamError):
    """The change would leave the workspace without an admin."""

    def __init__(self) -> None:
        super().__init__("The workspace keeps at least one admin: make another member admin first.")


class AlreadyMemberError(TeamError):
    """The account of the address is already a member of the workspace."""

    def __init__(self) -> None:
        super().__init__("The account of this address is already a member of the workspace.")


class MemberElsewhereError(TeamError):
    """The account of the address belongs to another workspace: an account joins only one."""

    def __init__(self) -> None:
        super().__init__(
            "The account of this address belongs to another workspace, and an account works "
            "in one workspace only."
        )


class InvitationNotFoundError(TeamError):
    """No invitation may be accepted with this token: it never existed, was accepted, or
    expired. The error does not tell which."""

    def __init__(self) -> None:
        super().__init__("This invitation does not exist, was accepted already, or expired.")


class AccessNotNeededError(TeamError):
    """The caller already creates posts: only a viewer asks for the editor role."""

    def __init__(self) -> None:
        super().__init__("Your role already lets you create posts: only a viewer asks for it.")


class NoAdminError(TeamError):
    """The workspace has no admin left to answer a request, once their accounts are gone."""

    def __init__(self) -> None:
        super().__init__("Your workspace has no admin to send the request to.")


@dataclass(frozen=True)
class AcceptanceIssue:
    """One value that breaks the rules of a new account, to accept an invitation."""

    field: str
    """Field of the body, such as `name` or `password`."""
    code: str
    """Rule broken, with the codes of the sign-up: `blank_name`, `password_rules`…"""
    message: str
    """Explanation, in English, for the developers."""


class InvalidAcceptanceError(TeamError):
    """The values that create the account of an invitation break the rules of an account."""

    def __init__(self, issues: list[AcceptanceIssue]) -> None:
        super().__init__("Some values break the rules of an account.")
        self.issues = issues
