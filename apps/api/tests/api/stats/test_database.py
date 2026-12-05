"""Tests of the route of the statistics on Postgres: the figures of a published post, read
through the real dependencies, and the isolation of the workspaces, which no figure crosses."""

from collections.abc import Iterator
from dataclasses import replace
from datetime import UTC, date, datetime
from http import HTTPStatus

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.models import Post, PostTarget, SocialAccount, StatsDaily, Workspace
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import Network
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.api.utils import BASE_URL
from tests.application.auth.fakes import PASSWORD, FixedClock

pytestmark = pytest.mark.database

TABLES = "users, workspaces, auth_attempts"
"""Tables that the tests empty, the others with them (`CASCADE`)."""

LAST_DAY = date(2026, 12, 2)
"""Last day collected at the time of the fixed clock, December 3 at 9 a.m. in UTC."""


@pytest.fixture(scope="module")
def stats_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("stats")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, stats_engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = stats_engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL) as test_client:
            yield test_client
    finally:
        with stats_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


def sign_up(client: TestClient, *, email: str, workspace: str) -> dict[str, str]:
    """Sign up the admin of a new workspace, and return the header of their access token."""
    response = client.post(
        "/auth/signup",
        json={
            "name": "Camille Roux",
            "email": email,
            "password": PASSWORD,
            "workspace_name": workspace,
        },
    )
    assert response.status_code == HTTPStatus.CREATED
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def publish_with_figures(engine: Engine, *, workspace: str) -> None:
    """Give a workspace a LinkedIn page and a post that it published on December 1, with the
    figures of its first two days."""
    with Session(engine) as session:
        workspace_id = session.scalars(
            select(Workspace.id).where(Workspace.name == workspace)
        ).one()
        account = SocialAccount(
            workspace_id=workspace_id,
            network=Network.LINKEDIN,
            display_name=workspace,
            handle="@lumen",
        )
        post = Post(
            workspace_id=workspace_id,
            title="Coulisses de l’atelier",
            body="Une journée à l’atelier.",
            status=PostStatus.PUBLISHED,
        )
        session.add_all([account, post])
        session.flush()
        target = PostTarget(
            workspace_id=workspace_id,
            post_id=post.id,
            social_account_id=account.id,
            status=TargetStatus.PUBLISHED,
            external_id="sim-coulisses",
            published_at=datetime(2026, 12, 1, 9, 0, tzinfo=UTC),
        )
        session.add(target)
        session.flush()
        session.add_all(
            StatsDaily(
                post_target_id=target.id,
                workspace_id=workspace_id,
                day=day,
                impressions=impressions,
                interactions=interactions,
            )
            for day, impressions, interactions in (
                (date(2026, 12, 1), 480, 25),
                (LAST_DAY, 240, 12),
            )
        )
        session.commit()


def test_reads_the_figures_of_the_workspace_alone(stats_engine: Engine, client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    other = sign_up(client, email="lea@verrerie-garnier.fr", workspace="Verrerie Garnier")
    publish_with_figures(stats_engine, workspace="Maison Lumen")

    ours = client.get("/stats", params={"period": "7d"}, headers=camille).json()
    theirs = client.get("/stats", params={"period": "7d"}, headers=other).json()

    assert (ours["posts"], ours["accounts"], ours["impressions"], ours["interactions"]) == (
        1,
        1,
        720,
        37,
    )
    assert [bar["interactions"] for bar in ours["chart"]] == [0, 0, 0, 0, 0, 25, 12]
    assert [(top["title"], top["interactions"]) for top in ours["top_posts"]] == [
        ("Coulisses de l’atelier", 37)
    ]
    assert ours["networks"] == [
        {"network": "linkedin", "posts": 1, "impressions": 720, "interactions": 37}
    ]
    assert (theirs["posts"], theirs["interactions"], theirs["top_posts"], theirs["networks"]) == (
        0,
        0,
        [],
        [],
    )
