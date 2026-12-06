"""Payloads of the seven e-mails with the values of the Emails mockup, to preview them."""

import uuid

from fanal.application.emails.messages import (
    access_request_payload,
    changes_requested_payload,
    invitation_payload,
    password_reset_payload,
    post_approved_payload,
    publish_failed_payload,
    role_changed_payload,
)
from fanal.application.jobs.ports import JobPayload
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role

SAMPLE_TOKEN = "apercu"  # noqa: S105 (a token that opens nothing)
"""Token of the links of the previews, which no account knows."""

SAMPLE_POST_ID = uuid.UUID("0b7f8a64-4f1e-4c63-9a55-5d0c1f6e2a10")
"""Post of the previews."""

WORKSPACE = "Maison Lumen"
"""Workspace of the previews."""


def sample_payloads() -> list[JobPayload]:
    """Return the payloads of the seven e-mails, in the order of the Emails mockup."""
    return [
        password_reset_payload(
            to="camille@maisonlumen.fr", name="Camille Roux", token=SAMPLE_TOKEN
        ),
        invitation_payload(
            to="lea@maisonlumen.fr",
            inviter="Camille Roux",
            workspace=WORKSPACE,
            role=Role.EDITOR,
            token=SAMPLE_TOKEN,
        ),
        access_request_payload(
            to="camille@maisonlumen.fr",
            admin="Camille Roux",
            requester="Paul Garnier",
            requester_email="paul@maisonlumen.fr",
            workspace=WORKSPACE,
        ),
        role_changed_payload(
            to="paul@maisonlumen.fr",
            name="Paul Garnier",
            admin="Camille Roux",
            workspace=WORKSPACE,
            role=Role.EDITOR,
        ),
        post_approved_payload(
            to="hugo@maisonlumen.fr",
            name="Hugo Martin",
            reviewer="Camille Roux",
            workspace=WORKSPACE,
            post_id=SAMPLE_POST_ID,
            post_name="Nouvelles suspensions",
            comment="Parfait, merci pour la photo de l’atelier.",
        ),
        changes_requested_payload(
            to="hugo@maisonlumen.fr",
            name="Hugo Martin",
            reviewer="Camille Roux",
            workspace=WORKSPACE,
            post_id=SAMPLE_POST_ID,
            post_name="Nouvelles suspensions",
            comment="Peux-tu préciser les horaires du dimanche et retirer le lien du texte X ?",
        ),
        publish_failed_payload(
            to="hugo@maisonlumen.fr",
            name="Hugo Martin",
            workspace=WORKSPACE,
            post_id=SAMPLE_POST_ID,
            post_name="Nouvelles suspensions",
            networks=[Network.FACEBOOK, Network.X],
        ),
    ]
