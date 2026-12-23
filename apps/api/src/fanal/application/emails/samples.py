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

CAMILLE_ID = uuid.UUID("5a0d3f3e-8c55-4f0b-9a52-0f5a3b1d7c01")
"""Account of Camille Roux in the previews."""

PAUL_ID = uuid.UUID("5a0d3f3e-8c55-4f0b-9a52-0f5a3b1d7c02")
"""Account of Paul Garnier in the previews."""

HUGO_ID = uuid.UUID("5a0d3f3e-8c55-4f0b-9a52-0f5a3b1d7c03")
"""Account of Hugo Martin in the previews."""


def sample_payloads() -> list[JobPayload]:
    """Return the payloads of the seven e-mails, in the order of the Emails mockup."""
    return [
        password_reset_payload(
            to="camille@maisonlumen.fr",
            recipient_id=CAMILLE_ID,
            name="Camille Roux",
            token=SAMPLE_TOKEN,
        ),
        invitation_payload(
            to="lea@maisonlumen.fr",
            inviter="Camille Roux",
            inviter_id=CAMILLE_ID,
            workspace=WORKSPACE,
            role=Role.EDITOR,
            token=SAMPLE_TOKEN,
        ),
        access_request_payload(
            to="camille@maisonlumen.fr",
            recipient_id=CAMILLE_ID,
            admin="Camille Roux",
            requester="Paul Garnier",
            requester_id=PAUL_ID,
            requester_email="paul@maisonlumen.fr",
            workspace=WORKSPACE,
        ),
        role_changed_payload(
            to="paul@maisonlumen.fr",
            recipient_id=PAUL_ID,
            name="Paul Garnier",
            admin="Camille Roux",
            admin_id=CAMILLE_ID,
            workspace=WORKSPACE,
            role=Role.EDITOR,
        ),
        post_approved_payload(
            to="hugo@maisonlumen.fr",
            recipient_id=HUGO_ID,
            name="Hugo Martin",
            reviewer="Camille Roux",
            reviewer_id=CAMILLE_ID,
            workspace=WORKSPACE,
            post_id=SAMPLE_POST_ID,
            post_name="Nouvelles suspensions",
            comment="Parfait, merci pour la photo de l’atelier.",
        ),
        changes_requested_payload(
            to="hugo@maisonlumen.fr",
            recipient_id=HUGO_ID,
            name="Hugo Martin",
            reviewer="Camille Roux",
            reviewer_id=CAMILLE_ID,
            workspace=WORKSPACE,
            post_id=SAMPLE_POST_ID,
            post_name="Nouvelles suspensions",
            comment="Peux-tu préciser les horaires du dimanche et retirer le lien du texte X ?",
        ),
        publish_failed_payload(
            to="hugo@maisonlumen.fr",
            recipient_id=HUGO_ID,
            name="Hugo Martin",
            workspace=WORKSPACE,
            post_id=SAMPLE_POST_ID,
            post_name="Nouvelles suspensions",
            networks=[Network.FACEBOOK, Network.X],
        ),
    ]
