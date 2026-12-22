"""Tests of the seed on the migrated database: what it writes, and what it replaces."""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

import pytest
from alembic import command
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from fanal.adapters.database.base import Base
from fanal.adapters.database.demo.catalog import TIKTOK_EXPIRES_IN, X_DUPLICATE_ERROR
from fanal.adapters.database.demo.seed import (
    DEMO_WORKSPACE_ID,
    EXTERNAL_ID_PREFIX,
    SeedSummary,
    demo_id,
    seed_demo,
)
from fanal.adapters.database.models import (
    Job,
    Membership,
    Post,
    PostTarget,
    Review,
    SocialAccount,
    StatsDaily,
    Submission,
    ThreadItem,
    User,
    Workspace,
)
from fanal.adapters.publishers.simulator_stats import simulated_figures
from fanal.cli import main
from fanal.domain.posts import PostStatus, ReviewDecision, TargetStatus
from fanal.domain.social_accounts import AccountSettings, Network, saved_settings
from fanal.domain.workspaces import Role
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config

pytestmark = pytest.mark.database

PARIS = ZoneInfo("Europe/Paris")

MOCKUP_DAY = datetime(2026, 12, 3, 8, 0, tzinfo=PARIS)
"""8 a.m. on Thursday 3 December 2026, the "today" of the mockups."""

NEXT_MONDAY = datetime(2026, 12, 7, 8, 0, tzinfo=PARIS)
"""Monday after the mockups, when the posts of the demo move a week on."""

FIRST_REVISION = "7822c43bc24a"
"""Migration that creates the tables, before posts had a title."""

ROW_COUNTS: dict[type[Base], int] = {
    Membership: 4,
    SocialAccount: 5,
    Post: 30,
    ThreadItem: 5,
    PostTarget: 62,
    Review: 12,
    Submission: 14,
    StatsDaily: 532,
}
"""Rows of each table of the demo workspace: the posts of Hugo out of the drafts, the review
aside, are approved by Camille; those and the two that wait for her were submitted."""


NEXT_MONDAY_STATS_ROWS = 420
"""Daily figures of the demo seeded on the Monday after the mockups: its posts move a week on
while the seed moves four days, so each published target has three days of figures fewer."""


def count_demo_rows(session: Session, model: type[Base]) -> int:
    """Return the number of rows of a table in the demo workspace."""
    workspace_id = model.__table__.c.workspace_id
    query = select(func.count()).select_from(model).where(workspace_id == DEMO_WORKSPACE_ID)
    return session.scalar(query) or 0


def demo_post(session: Session, key: str) -> Post:
    """Return a post of the demo by its key."""
    post = session.get(Post, demo_id("post", key))
    assert post is not None
    return post


def targets_of(session: Session, post: Post) -> dict[Network, PostTarget]:
    """Return the targets of a post, by network."""
    rows = session.execute(
        select(SocialAccount.network, PostTarget)
        .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
        .where(PostTarget.post_id == post.id)
    )
    return dict(rows.all())


def count_workspaces(url: str) -> int:
    """Return the number of workspaces of a database, none when it has no tables."""
    engine = create_engine(url)
    try:
        with engine.connect() as connection:
            has_table = engine.dialect.has_table(connection, "workspaces")
            if not has_table:
                return 0
            return connection.scalar(select(func.count()).select_from(Workspace)) or 0
    finally:
        engine.dispose()


def test_writes_the_demo_workspace(session: Session) -> None:
    summary = seed_demo(session, now=MOCKUP_DAY)

    assert summary == SeedSummary(workspace_id=DEMO_WORKSPACE_ID, members=4, accounts=5, posts=30)
    workspace = session.get(Workspace, DEMO_WORKSPACE_ID)
    assert workspace is not None
    assert workspace.name == "Maison Lumen"
    assert {model: count_demo_rows(session, model) for model in ROW_COUNTS} == ROW_COUNTS


def test_writes_the_figures_of_each_published_target_up_to_the_day_before(
    session: Session,
) -> None:
    seed_demo(session, now=MOCKUP_DAY)
    rows = session.execute(
        select(PostTarget, SocialAccount.network, StatsDaily)
        .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
        .join(StatsDaily, StatsDaily.post_target_id == PostTarget.id)
        .where(PostTarget.workspace_id == DEMO_WORKSPACE_ID)
    ).all()

    assert {target.status for target, _, _ in rows} == {TargetStatus.PUBLISHED}
    assert max(stats.day for _, _, stats in rows) == date(2026, 12, 2)
    for target, network, stats in rows:
        assert target.published_at is not None
        assert target.external_id is not None
        age = (stats.day - target.published_at.astimezone(UTC).date()).days
        assert age >= 0
        expected = simulated_figures(external_id=target.external_id, network=network, age_days=age)
        assert (stats.impressions, stats.interactions) == (
            expected.impressions,
            expected.interactions,
        )
        assert stats.workspace_id == DEMO_WORKSPACE_ID


def test_gives_the_last_published_post_its_two_days_of_figures(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)
    facebook = targets_of(session, demo_post(session, "workshop-behind-the-scenes"))[
        Network.FACEBOOK
    ]

    days = session.scalars(
        select(StatsDaily.day)
        .where(StatsDaily.post_target_id == facebook.id)
        .order_by(StatsDaily.day)
    ).all()

    assert days == [date(2026, 12, 1), date(2026, 12, 2)]


@pytest.mark.parametrize("now", [MOCKUP_DAY, NEXT_MONDAY])
def test_queues_each_target_of_a_scheduled_post_at_its_date(
    session: Session, now: datetime
) -> None:
    seed_demo(session, now=MOCKUP_DAY)
    seed_demo(session, now=now)

    jobs = session.scalars(select(Job).where(Job.workspace_id == DEMO_WORKSPACE_ID)).all()
    expected = session.execute(
        select(PostTarget.post_id, PostTarget.social_account_id, Post.scheduled_at)
        .join(Post, Post.id == PostTarget.post_id)
        .where(
            Post.workspace_id == DEMO_WORKSPACE_ID,
            Post.status == PostStatus.SCHEDULED,
            PostTarget.status == TargetStatus.PENDING,
        )
    ).all()

    assert expected
    assert {job.kind for job in jobs} == {"publish_target"}
    assert sorted(
        (job.payload["post_id"], job.payload["account_id"], job.run_at) for job in jobs
    ) == sorted((str(post_id), str(account_id), at) for post_id, account_id, at in expected)


def test_writes_the_team_of_the_accounts_mockup_and_the_visitor(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)

    rows = session.execute(
        select(User.name, User.email, Membership.role, Membership.requires_review)
        .join(Membership, Membership.user_id == User.id)
        .where(Membership.workspace_id == DEMO_WORKSPACE_ID)
        .order_by(User.name)
    )

    assert [tuple(row) for row in rows] == [
        ("Camille Roux", "camille@maisonlumen.fr", Role.ADMIN, False),
        ("Hugo Martin", "hugo@maisonlumen.fr", Role.EDITOR, True),
        ("Paul Garnier", "paul@maisonlumen.fr", Role.VIEWER, False),
        ("Visiteur Démo", "demo@maisonlumen.fr", Role.EDITOR, False),
    ]


def test_lets_the_tiktok_connection_expire_in_five_days(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)

    accounts = session.scalars(
        select(SocialAccount).where(SocialAccount.workspace_id == DEMO_WORKSPACE_ID)
    )
    expiries = {account.network: account.expires_at for account in accounts}

    assert expiries.pop(Network.TIKTOK) == MOCKUP_DAY + TIKTOK_EXPIRES_IN
    assert set(expiries.values()) == {None}


def test_saves_the_settings_of_the_facebook_page(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)

    accounts = session.scalars(
        select(SocialAccount).where(SocialAccount.workspace_id == DEMO_WORKSPACE_ID)
    )
    settings = {account.network: account.settings for account in accounts}

    assert settings.pop(Network.FACEBOOK) == {
        "slots": ["09:30", "12:00", "18:00"],
        "signature": "Maison Lumen, atelier de luminaires · #maisonlumen",
        "requires_review": True,
    }
    assert list(settings.values()) == [saved_settings(AccountSettings())] * 4


def test_writes_a_thread_in_its_order(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)
    post = demo_post(session, "blown-glass-thread")

    items = session.scalars(
        select(ThreadItem).where(ThreadItem.post_id == post.id).order_by(ThreadItem.position)
    ).all()

    assert post.title == "Fil\u00a0: 5 étapes du verre soufflé"
    assert [item.position for item in items] == [1, 2]
    assert items[1].body.endswith("Résultat jeudi en boutique.")


def test_writes_the_failure_of_the_publish_failed_mockup(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)
    post = demo_post(session, "saturday-opening")
    targets = targets_of(session, post)

    assert post.status is PostStatus.FAILED
    assert targets[Network.X].status is TargetStatus.FAILED
    assert targets[Network.X].last_error == X_DUPLICATE_ERROR
    assert targets[Network.X].external_id is None
    assert targets[Network.FACEBOOK].status is TargetStatus.PUBLISHED
    assert targets[Network.FACEBOOK].published_at == post.scheduled_at
    assert (targets[Network.FACEBOOK].external_id or "").startswith(EXTERNAL_ID_PREFIX)


def test_has_the_posts_of_hugo_approved_by_camille(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)

    reviews = session.scalars(select(Review).where(Review.workspace_id == DEMO_WORKSPACE_ID)).all()
    reviewed_posts = {review.post_id for review in reviews}

    assert {review.reviewer_id for review in reviews} == {demo_id("user", "camille")}
    assert {review.decision for review in reviews} == {ReviewDecision.APPROVED}
    assert demo_id("post", "weekend-opening") in reviewed_posts
    assert demo_id("post", "new-pendants") not in reviewed_posts
    assert demo_id("post", "glassblower-portrait") not in reviewed_posts


def test_has_the_posts_of_hugo_submitted_by_him(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)

    submissions = session.scalars(
        select(Submission).where(Submission.workspace_id == DEMO_WORKSPACE_ID)
    ).all()
    submitted_posts = {submission.post_id for submission in submissions}
    reviewed_posts = set(
        session.scalars(select(Review.post_id).where(Review.workspace_id == DEMO_WORKSPACE_ID))
    )

    assert {submission.submitter_id for submission in submissions} == {demo_id("user", "hugo")}
    assert submitted_posts == reviewed_posts | {
        demo_id("post", "new-pendants"),
        demo_id("post", "pendant-assembly"),
    }


def test_keeps_the_dates_of_the_seed_in_the_database(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)
    post = demo_post(session, "pendant-blowing")
    session.refresh(post)

    assert post.scheduled_at == datetime(2026, 11, 24, 18, 0, tzinfo=PARIS)
    assert post.updated_at == post.scheduled_at
    assert post.created_at < post.updated_at


def test_replaces_the_previous_demo(session: Session) -> None:
    seed_demo(session, now=MOCKUP_DAY)
    first_ids = set(session.scalars(select(Post.id).where(Post.workspace_id == DEMO_WORKSPACE_ID)))

    seed_demo(session, now=NEXT_MONDAY)

    post_ids = set(session.scalars(select(Post.id).where(Post.workspace_id == DEMO_WORKSPACE_ID)))
    portrait = demo_post(session, "glassblower-portrait")
    expected_counts: dict[type[Base], int] = {**ROW_COUNTS, StatsDaily: NEXT_MONDAY_STATS_ROWS}
    assert post_ids == first_ids
    assert {model: count_demo_rows(session, model) for model in ROW_COUNTS} == expected_counts
    assert portrait.scheduled_at == datetime(2026, 12, 10, 12, 0, tzinfo=PARIS)
    assert session.scalar(select(func.count()).select_from(Workspace)) == 1


def test_keeps_the_other_workspaces(session: Session) -> None:
    other = Workspace(name="Maison Lumen")
    user = User(email="claire@example.com", name="Claire")
    session.add_all([other, user])
    session.flush()
    session.add(Post(workspace_id=other.id, author_id=user.id, body="Ailleurs"))
    session.flush()

    seed_demo(session, now=MOCKUP_DAY)

    assert session.scalar(select(func.count()).where(Post.workspace_id == other.id)) == 1
    assert session.scalar(select(func.count()).where(User.email == "claire@example.com")) == 1


def test_takes_back_the_address_of_a_demo_member(session: Session) -> None:
    session.add(User(email="hugo@maisonlumen.fr", name="Autre Hugo"))
    session.flush()

    seed_demo(session, now=MOCKUP_DAY)

    hugo = session.scalars(select(User).where(User.email == "hugo@maisonlumen.fr")).one()
    assert hugo.id == demo_id("user", "hugo")
    assert hugo.name == "Hugo Martin"


def test_refuses_a_time_without_a_time_zone(session: Session) -> None:
    with pytest.raises(ValueError, match="needs a time zone"):
        seed_demo(session, now=datetime(2026, 12, 3, 8, 0))

    assert session.get(Workspace, DEMO_WORKSPACE_ID) is None


def test_command_seeds_the_database_of_the_settings(
    make_database: DatabaseFactory, settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    url = make_database("seed")
    command.upgrade(alembic_config(url), "head")
    settings = settings.model_copy(update={"database_url": url})

    exit_codes = [
        main(["seed", "--now", MOCKUP_DAY.isoformat()], settings=settings) for _ in range(2)
    ]

    engine = create_engine(url)
    with Session(engine) as session:
        posts = session.scalar(select(func.count()).select_from(Post))
    engine.dispose()
    assert exit_codes == [0, 0]
    assert posts == 30
    assert "4 members, 5 social accounts, 30 posts" in capsys.readouterr().out


@pytest.mark.parametrize("revision", [None, FIRST_REVISION], ids=["no-tables", "no-title"])
def test_command_asks_for_the_migrations(
    make_database: DatabaseFactory,
    settings: Settings,
    capsys: pytest.CaptureFixture[str],
    revision: str | None,
) -> None:
    url = make_database("unmigrated")
    if revision is not None:
        command.upgrade(alembic_config(url), revision)
    settings = settings.model_copy(update={"database_url": url})

    exit_code = main(["seed"], settings=settings)

    assert exit_code == 1
    assert "uv run alembic upgrade head" in capsys.readouterr().err
    assert count_workspaces(url) == 0
