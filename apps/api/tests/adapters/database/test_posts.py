"""Tests of the repository of the posts on the migrated database: what the in-memory doubles
cannot show, such as the search in Postgres, the order of the rows and the isolation of the
workspaces."""

import uuid
from collections.abc import AsyncIterator
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import (
    Media,
    Membership,
    Post,
    PostMedia,
    PostTarget,
    Review,
    SocialAccount,
    ThreadItem,
    User,
    Workspace,
)
from fanal.adapters.database.repositories.posts import SqlPostRepository, contains_pattern
from fanal.application.posts.ports import (
    NewPost,
    Period,
    PostAuthor,
    PostChanges,
    PostFilters,
    StoredPost,
    StoredReview,
)
from fanal.domain.posts import PostSort, PostStatus, RepeatRule, ReviewDecision, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.adapters.database.utils import rolled_back_session

pytestmark = [pytest.mark.database, pytest.mark.anyio]

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the tests."""

STORED_HASH = "$argon2id$stored"
"""Hash of the accounts of the tests; the repositories store it as given."""


@dataclass(frozen=True)
class Brand:
    """Workspace of the tests, with its admin and its social accounts by network."""

    workspace_id: uuid.UUID
    author: User
    accounts: dict[Network, uuid.UUID]


@pytest.fixture
async def session(migrated_engine: Engine) -> AsyncIterator[AsyncSession]:
    """Async session inside a transaction rolled back after the test."""
    async with rolled_back_session(migrated_engine) as test_session:
        yield test_session


async def add_brand(session: AsyncSession, *, name: str, email: str) -> Brand:
    """Save a workspace, its admin and one social account per network."""
    workspace = Workspace(name=name)
    author = User(email=email, name="Camille Roux", password_hash=STORED_HASH)
    session.add_all([workspace, author])
    await session.flush()
    session.add(Membership(workspace_id=workspace.id, user_id=author.id, role=Role.ADMIN))
    accounts = {
        network: SocialAccount(
            workspace_id=workspace.id,
            network=network,
            display_name=name,
            handle=f"@{network.value}",
        )
        for network in Network
    }
    session.add_all(accounts.values())
    await session.flush()
    return Brand(
        workspace_id=workspace.id,
        author=author,
        accounts={network: account.id for network, account in accounts.items()},
    )


@pytest.fixture
async def lumen(session: AsyncSession) -> Brand:
    """Maison Lumen."""
    return await add_brand(session, name="Maison Lumen", email="camille@maisonlumen.fr")


@pytest.fixture
async def morel(session: AsyncSession) -> Brand:
    """Atelier Morel, another workspace."""
    return await add_brand(session, name="Atelier Morel", email="ines@atelier-morel.fr")


async def write(
    posts: SqlPostRepository,
    brand: Brand,
    *,
    title: str | None = "Live depuis l’atelier",
    body: str = "Rendez-vous jeudi.",
    scheduled_at: datetime | None = None,
    networks: tuple[Network, ...] = (),
    at: datetime = NOW,
    repeat_rule: RepeatRule | None = None,
    thread: tuple[str, ...] = (),
    media_ids: tuple[uuid.UUID, ...] = (),
) -> uuid.UUID:
    """Save a draft of the admin of a brand, written at `at`, and return its id."""
    return await posts.create(
        workspace_id=brand.workspace_id,
        author_id=brand.author.id,
        post=NewPost(
            title=title,
            body=body,
            scheduled_at=scheduled_at,
            account_ids=tuple(brand.accounts[network] for network in networks),
            repeat_rule=repeat_rule,
            thread=thread,
            media_ids=media_ids,
        ),
        now=at,
    )


async def add_media(
    session: AsyncSession, brand: Brand, *, name: str, alt_text: str | None = None
) -> uuid.UUID:
    """Save a photo in the library of a brand, and return its id."""
    media = Media(
        workspace_id=brand.workspace_id,
        name=name,
        r2_key=f"{brand.workspace_id}/{uuid.uuid4()}.jpg",
        mime_type="image/jpeg",
        size=2_457_600,
        alt_text=alt_text,
        created_at=NOW,
    )
    session.add(media)
    await session.flush()
    return media.id


async def media_rows(session: AsyncSession, post_id: uuid.UUID) -> list[tuple[int, uuid.UUID]]:
    """Return the positions and the media of a post, in their order."""
    rows = await session.execute(
        select(PostMedia.position, PostMedia.media_id)
        .where(PostMedia.post_id == post_id)
        .order_by(PostMedia.position)
    )
    return [(position, media_id) for position, media_id in rows]


async def read(posts: SqlPostRepository, brand: Brand, post_id: uuid.UUID) -> StoredPost:
    """Return a post of a brand, which must exist."""
    post = await posts.find(workspace_id=brand.workspace_id, post_id=post_id)
    assert post is not None
    return post


async def search_titles(
    posts: SqlPostRepository, brand: Brand, filters: PostFilters
) -> list[str | None]:
    """Return the titles of the posts of a brand that the filters keep, in their order."""
    return [
        post.title for post in await posts.search(workspace_id=brand.workspace_id, filters=filters)
    ]


async def test_saves_a_draft_with_its_targets(session: AsyncSession, lumen: Brand) -> None:
    posts = SqlPostRepository(session)
    planned = NOW + timedelta(days=5)

    post_id = await write(
        posts,
        lumen,
        scheduled_at=planned,
        networks=(Network.X, Network.FACEBOOK, Network.TIKTOK),
    )

    post = await read(posts, lumen, post_id)
    assert (post.title, post.body, post.status, post.scheduled_at) == (
        "Live depuis l’atelier",
        "Rendez-vous jeudi.",
        PostStatus.DRAFT,
        planned,
    )
    assert post.author == PostAuthor(id=lumen.author.id, name="Camille Roux")
    assert [target.network for target in post.targets] == [
        Network.FACEBOOK,
        Network.TIKTOK,
        Network.X,
    ]
    assert {target.status for target in post.targets} == {TargetStatus.PENDING}
    assert post.targets[0].handle == "@facebook"
    assert (post.created_at, post.updated_at) == (NOW, NOW)
    assert (post.thread, post.repeat_rule) == ((), None)


async def test_reads_the_review_and_the_signature_of_the_account_of_each_target(
    session: AsyncSession, lumen: Brand
) -> None:
    facebook = await session.get(SocialAccount, lumen.accounts[Network.FACEBOOK])
    assert facebook is not None
    facebook.settings = {"slots": [], "signature": "Maison Lumen", "requires_review": True}
    linkedin = await session.get(SocialAccount, lumen.accounts[Network.LINKEDIN])
    assert linkedin is not None
    linkedin.settings = {"requires_review": "oui", "signature": 12}
    await session.flush()
    posts = SqlPostRepository(session)

    post_id = await write(posts, lumen, networks=(Network.FACEBOOK, Network.LINKEDIN, Network.X))

    post = await read(posts, lumen, post_id)
    assert [
        (target.network, target.requires_review, target.signature) for target in post.targets
    ] == [
        (Network.FACEBOOK, True, "Maison Lumen"),
        (Network.LINKEDIN, False, ""),
        (Network.X, False, ""),
    ]


async def test_reads_the_thread_in_its_order(session: AsyncSession, lumen: Brand) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, title="Fil : 5 étapes du verre soufflé")
    session.add_all(
        ThreadItem(workspace_id=lumen.workspace_id, post_id=post_id, position=position, body=body)
        for position, body in [(3, "Étape 3"), (2, "Étape 2")]
    )
    await session.flush()

    post = await read(posts, lumen, post_id)

    assert post.thread == ("Étape 2", "Étape 3")


async def thread_rows(session: AsyncSession, post_id: uuid.UUID) -> list[tuple[int, str]]:
    """Return the positions and the texts of the thread of a post, as stored."""
    rows = await session.execute(
        select(ThreadItem.position, ThreadItem.body)
        .where(ThreadItem.post_id == post_id)
        .order_by(ThreadItem.position)
    )
    return [(position, body) for position, body in rows]


async def test_saves_replaces_keeps_and_removes_a_thread(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, thread=("Étape 2", "Étape 3", "Étape 4"))
    assert await thread_rows(session, post_id) == [(1, "Étape 2"), (2, "Étape 3"), (3, "Étape 4")]

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=post_id,
        changes=PostChanges(thread=("Étape 4", "Étape 2")),
        now=NOW,
    )
    assert (await read(posts, lumen, post_id)).thread == ("Étape 4", "Étape 2")
    assert await thread_rows(session, post_id) == [(1, "Étape 4"), (2, "Étape 2")]

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=post_id,
        changes=PostChanges(body="Autre texte."),
        now=NOW,
    )
    assert (await read(posts, lumen, post_id)).thread == ("Étape 4", "Étape 2")

    await posts.update(
        workspace_id=lumen.workspace_id, post_id=post_id, changes=PostChanges(thread=()), now=NOW
    )
    assert await thread_rows(session, post_id) == []
    assert (await read(posts, lumen, post_id)).thread == ()


async def test_replaces_only_the_thread_of_its_post(
    session: AsyncSession, lumen: Brand, morel: Brand
) -> None:
    posts = SqlPostRepository(session)
    changed = await write(posts, lumen, thread=("Étape 2",))
    other = await write(posts, lumen, thread=("Autre fil",))
    theirs = await write(posts, morel, thread=("Leur fil",))

    await posts.update(
        workspace_id=morel.workspace_id,
        post_id=changed,
        changes=PostChanges(thread=("Intrus",)),
        now=NOW,
    )
    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=changed,
        changes=PostChanges(thread=("Étape 3",)),
        now=NOW,
    )

    assert await thread_rows(session, changed) == [(1, "Étape 3")]
    assert await thread_rows(session, other) == [(1, "Autre fil")]
    assert await thread_rows(session, theirs) == [(1, "Leur fil")]


async def test_keeps_a_post_whose_author_left(session: AsyncSession, lumen: Brand) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen)
    await session.delete(lumen.author)
    await session.flush()
    session.expire_all()

    post = await read(posts, lumen, post_id)

    assert post.author is None


async def test_lists_the_last_changed_first_or_by_planned_date(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    await write(posts, lumen, title="Sans date", at=NOW + timedelta(hours=3))
    await write(posts, lumen, title="Dans 5 jours", scheduled_at=NOW + timedelta(days=5))
    await write(
        posts,
        lumen,
        title="Demain",
        scheduled_at=NOW + timedelta(days=1),
        at=NOW + timedelta(hours=1),
    )

    by_update = await search_titles(posts, lumen, PostFilters())
    by_date = await search_titles(posts, lumen, PostFilters(sort=PostSort.SCHEDULED))

    assert by_update == ["Sans date", "Demain", "Dans 5 jours"]
    assert by_date == ["Demain", "Dans 5 jours", "Sans date"]


async def test_keeps_the_statuses_and_the_network_asked(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    await write(posts, lumen, title="LinkedIn", networks=(Network.LINKEDIN,))
    await write(posts, lumen, title="TikTok et X", networks=(Network.TIKTOK, Network.X))
    scheduled_id = await write(posts, lumen, title="Programmé", networks=(Network.LINKEDIN,))
    scheduled = await session.get_one(Post, scheduled_id)
    scheduled.status = PostStatus.SCHEDULED
    await session.flush()

    drafts = await search_titles(posts, lumen, PostFilters(statuses=frozenset({PostStatus.DRAFT})))
    on_linkedin = await search_titles(
        posts, lumen, PostFilters(networks=frozenset({Network.LINKEDIN}))
    )
    drafts_on_x = await search_titles(
        posts,
        lumen,
        PostFilters(statuses=frozenset({PostStatus.DRAFT}), networks=frozenset({Network.X})),
    )

    assert set(drafts) == {"LinkedIn", "TikTok et X"}
    assert set(on_linkedin) == {"LinkedIn", "Programmé"}
    assert drafts_on_x == ["TikTok et X"]


async def test_keeps_the_posts_planned_in_a_period_on_one_of_the_networks(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    week = Period(start=NOW, end=NOW + timedelta(days=7))
    for title, scheduled_at, networks in (
        ("Début", NOW, (Network.LINKEDIN,)),
        ("Juste avant la fin", week.end - timedelta(microseconds=1), (Network.X,)),
        ("Fin", week.end, (Network.LINKEDIN,)),
        ("Veille", NOW - timedelta(microseconds=1), (Network.LINKEDIN,)),
        ("Sans date", None, (Network.LINKEDIN,)),
        ("TikTok", NOW + timedelta(days=1), (Network.TIKTOK,)),
    ):
        await write(posts, lumen, title=title, scheduled_at=scheduled_at, networks=networks)

    in_week = await search_titles(
        posts, lumen, PostFilters(scheduled_within=week, sort=PostSort.SCHEDULED)
    )
    on_linkedin_or_x = await search_titles(
        posts,
        lumen,
        PostFilters(
            networks=frozenset({Network.LINKEDIN, Network.X}),
            scheduled_within=week,
            sort=PostSort.SCHEDULED,
        ),
    )

    assert in_week == ["Début", "TikTok", "Juste avant la fin"]
    assert on_linkedin_or_x == ["Début", "Juste avant la fin"]


@pytest.mark.parametrize(
    ("query", "found"),
    [
        ("VERRE", {"Fil : 5 étapes du verre soufflé"}),
        ("Étapes", {"Fil : 5 étapes du verre soufflé"}),
        ("four", {"Fil : 5 étapes du verre soufflé"}),
        ("jeudi", {"Live depuis l’atelier", None}),
        ("100 %", {None}),
        ("%", {None}),
        ("_", set()),
        ("opaline", set()),
    ],
)
async def test_searches_the_title_the_body_and_the_thread(
    session: AsyncSession, lumen: Brand, query: str, found: set[str | None]
) -> None:
    posts = SqlPostRepository(session)
    fil = await write(posts, lumen, title="Fil : 5 étapes du verre soufflé", body="Le verre.")
    session.add(
        ThreadItem(workspace_id=lumen.workspace_id, post_id=fil, position=2, body="Le four.")
    )
    await write(posts, lumen, body="Rendez-vous jeudi.")
    await write(posts, lumen, title=None, body="Jeudi, 100 % des pièces.")
    await session.flush()

    assert set(await search_titles(posts, lumen, PostFilters(query=query))) == found


async def test_changes_the_values_given_and_the_targets(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(
        posts, lumen, scheduled_at=NOW, networks=(Network.FACEBOOK, Network.LINKEDIN)
    )
    kept_target = await session.scalar(
        select(PostTarget.id).where(
            PostTarget.post_id == post_id,
            PostTarget.social_account_id == lumen.accounts[Network.LINKEDIN],
        )
    )
    later = NOW + timedelta(hours=2)

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=post_id,
        changes=PostChanges(
            title=None,
            scheduled_at=None,
            account_ids=(lumen.accounts[Network.LINKEDIN], lumen.accounts[Network.YOUTUBE]),
        ),
        now=later,
    )

    post = await read(posts, lumen, post_id)
    assert (post.title, post.body, post.scheduled_at) == (None, "Rendez-vous jeudi.", None)
    assert [target.network for target in post.targets] == [Network.LINKEDIN, Network.YOUTUBE]
    assert (post.created_at, post.updated_at) == (NOW, later)
    linkedin_target = await session.scalar(
        select(PostTarget.id).where(
            PostTarget.post_id == post_id,
            PostTarget.social_account_id == lumen.accounts[Network.LINKEDIN],
        )
    )
    assert linkedin_target == kept_target


async def test_removes_every_target(session: AsyncSession, lumen: Brand) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, networks=(Network.FACEBOOK, Network.X))

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=post_id,
        changes=PostChanges(account_ids=()),
        now=NOW,
    )

    assert (await read(posts, lumen, post_id)).targets == ()


async def test_saves_changes_then_clears_the_repetition(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    single = await write(posts, lumen, title="Une fois")
    daily = await write(posts, lumen, title="Chaque jour", repeat_rule=RepeatRule.DAILY)

    assert (await read(posts, lumen, single)).repeat_rule is None
    assert (await read(posts, lumen, daily)).repeat_rule is RepeatRule.DAILY

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=single,
        changes=PostChanges(repeat_rule=RepeatRule.DAILY),
        now=NOW,
    )
    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=daily,
        changes=PostChanges(body="Autre texte."),
        now=NOW,
    )
    assert (await read(posts, lumen, single)).repeat_rule is RepeatRule.DAILY
    assert (await read(posts, lumen, daily)).repeat_rule is RepeatRule.DAILY

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=daily,
        changes=PostChanges(repeat_rule=None),
        now=NOW,
    )
    assert (await read(posts, lumen, daily)).repeat_rule is None


async def test_schedules_a_post_and_keeps_its_content(session: AsyncSession, lumen: Brand) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, networks=(Network.X,), repeat_rule=RepeatRule.DAILY)
    planned = NOW + timedelta(days=1)
    later = NOW + timedelta(minutes=5)

    await posts.schedule(
        workspace_id=lumen.workspace_id, post_id=post_id, scheduled_at=planned, now=later
    )

    post = await read(posts, lumen, post_id)
    assert (post.status, post.scheduled_at, post.updated_at) == (
        PostStatus.SCHEDULED,
        planned,
        later,
    )
    assert (post.body, post.repeat_rule) == ("Rendez-vous jeudi.", RepeatRule.DAILY)
    assert [target.network for target in post.targets] == [Network.X]


async def test_locks_the_status_of_a_post(session: AsyncSession, lumen: Brand) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen)

    status = await posts.find_status_for_update(workspace_id=lumen.workspace_id, post_id=post_id)

    assert status is PostStatus.DRAFT


async def test_deletes_a_post_with_its_thread_targets_and_reviews(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, networks=(Network.X,))
    kept_id = await write(posts, lumen, title="Gardé", networks=(Network.X,))
    session.add_all(
        [
            ThreadItem(workspace_id=lumen.workspace_id, post_id=post_id, position=2, body="2"),
            Review(
                workspace_id=lumen.workspace_id,
                post_id=post_id,
                reviewer_id=lumen.author.id,
                decision=ReviewDecision.CHANGES_REQUESTED,
            ),
        ]
    )
    await session.flush()

    await posts.delete(workspace_id=lumen.workspace_id, post_id=post_id)

    assert await posts.find(workspace_id=lumen.workspace_id, post_id=post_id) is None
    for model in (ThreadItem, Review):
        assert await session.scalar(select(func.count()).select_from(model)) == 0
    targets = await session.scalars(select(PostTarget.post_id))
    assert list(targets) == [kept_id]
    accounts = await session.scalar(select(func.count()).select_from(SocialAccount))
    assert accounts == len(Network)


async def test_keeps_each_workspace_to_itself(
    session: AsyncSession, lumen: Brand, morel: Brand
) -> None:
    posts = SqlPostRepository(session)
    ours = await write(posts, lumen, title="Maison Lumen", networks=(Network.X,))
    theirs = await write(posts, morel, title="Atelier Morel", networks=(Network.X,))

    assert await search_titles(posts, lumen, PostFilters()) == ["Maison Lumen"]
    assert await posts.find(workspace_id=lumen.workspace_id, post_id=theirs) is None
    assert (
        await posts.find_status_for_update(workspace_id=lumen.workspace_id, post_id=theirs) is None
    )
    known = await posts.find_account_ids(
        workspace_id=lumen.workspace_id,
        account_ids=[lumen.accounts[Network.X], morel.accounts[Network.X]],
    )
    assert known == {lumen.accounts[Network.X]}

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=theirs,
        changes=PostChanges(body="Piraté."),
        now=NOW,
    )
    await posts.delete(workspace_id=lumen.workspace_id, post_id=theirs)
    await posts.schedule(workspace_id=lumen.workspace_id, post_id=theirs, scheduled_at=NOW, now=NOW)

    untouched = await read(posts, morel, theirs)
    assert untouched.body == "Rendez-vous jeudi."
    assert (untouched.status, untouched.scheduled_at) == (PostStatus.DRAFT, None)
    assert (await read(posts, lumen, ours)).title == "Maison Lumen"


async def target_rows(session: AsyncSession, post_id: uuid.UUID) -> dict[uuid.UUID, TargetStatus]:
    """Return the status of each target of a post, by account."""
    rows = await session.execute(
        select(PostTarget.social_account_id, PostTarget.status).where(PostTarget.post_id == post_id)
    )
    return {row.social_account_id: row.status for row in rows.all()}


async def set_target(
    session: AsyncSession, *, post_id: uuid.UUID, account_id: uuid.UUID, status: TargetStatus
) -> None:
    """Give the target of a post on an account a status."""
    target = await session.scalar(
        select(PostTarget).where(
            PostTarget.post_id == post_id, PostTarget.social_account_id == account_id
        )
    )
    assert target is not None
    target.status = status
    await session.flush()


async def test_finds_the_posts_waiting_on_an_account_and_removes_their_targets(
    session: AsyncSession, lumen: Brand, morel: Brand
) -> None:
    posts = SqlPostRepository(session)
    x, facebook = lumen.accounts[Network.X], lumen.accounts[Network.FACEBOOK]
    draft = await write(posts, lumen, title="Brouillon", networks=(Network.X, Network.FACEBOOK))
    scheduled = await write(posts, lumen, title="Programmée", networks=(Network.X,))
    await posts.save_status(
        workspace_id=lumen.workspace_id, post_id=scheduled, status=PostStatus.SCHEDULED, now=NOW
    )
    failed = await write(posts, lumen, title="Échouée", networks=(Network.X, Network.FACEBOOK))
    await posts.save_status(
        workspace_id=lumen.workspace_id, post_id=failed, status=PostStatus.FAILED, now=NOW
    )
    await set_target(session, post_id=failed, account_id=x, status=TargetStatus.FAILED)
    await set_target(session, post_id=failed, account_id=facebook, status=TargetStatus.PUBLISHED)
    published = await write(posts, lumen, title="Publiée", networks=(Network.X,))
    await posts.save_status(
        workspace_id=lumen.workspace_id, post_id=published, status=PostStatus.PUBLISHED, now=NOW
    )
    await set_target(session, post_id=published, account_id=x, status=TargetStatus.PUBLISHED)
    elsewhere = await write(posts, lumen, title="Ailleurs", networks=(Network.FACEBOOK,))
    theirs = await write(posts, morel, title="Atelier Morel", networks=(Network.X,))

    found = await posts.find_posts_on_account_for_update(
        workspace_id=lumen.workspace_id, account_id=x
    )
    await posts.remove_account_targets(workspace_id=lumen.workspace_id, account_id=x)

    expected = sorted(
        [(draft, PostStatus.DRAFT), (scheduled, PostStatus.SCHEDULED), (failed, PostStatus.FAILED)]
    )
    assert found == expected
    assert await target_rows(session, draft) == {facebook: TargetStatus.PENDING}
    assert await target_rows(session, scheduled) == {}
    assert await target_rows(session, failed) == {facebook: TargetStatus.PUBLISHED}
    assert await target_rows(session, published) == {x: TargetStatus.PUBLISHED}
    assert await target_rows(session, elsewhere) == {facebook: TargetStatus.PENDING}
    assert await target_rows(session, theirs) == {morel.accounts[Network.X]: TargetStatus.PENDING}


async def test_neither_finds_nor_removes_the_targets_of_another_workspace(
    session: AsyncSession, lumen: Brand, morel: Brand
) -> None:
    posts = SqlPostRepository(session)
    theirs = await write(posts, morel, networks=(Network.X,))
    their_account = morel.accounts[Network.X]

    found = await posts.find_posts_on_account_for_update(
        workspace_id=lumen.workspace_id, account_id=their_account
    )
    await posts.remove_account_targets(workspace_id=lumen.workspace_id, account_id=their_account)

    assert found == []
    assert await target_rows(session, theirs) == {their_account: TargetStatus.PENDING}


async def test_offers_no_disconnected_account_to_a_post(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    x = await session.get(SocialAccount, lumen.accounts[Network.X])
    assert x is not None
    x.status = AccountStatus.DISCONNECTED
    await session.flush()

    known = await posts.find_account_ids(
        workspace_id=lumen.workspace_id,
        account_ids=[lumen.accounts[Network.X], lumen.accounts[Network.FACEBOOK]],
    )

    assert known == {lumen.accounts[Network.FACEBOOK]}


@pytest.mark.parametrize(
    ("text", "pattern"),
    [
        ("verre", "%verre%"),
        ("100 %", "%100 \\%%"),
        ("a_b", "%a\\_b%"),
        ("c:\\temp", "%c:\\\\temp%"),
        ("", "%%"),
    ],
)
def test_makes_the_wildcards_match_themselves(text: str, pattern: str) -> None:
    assert contains_pattern(text) == pattern


async def test_saves_reads_replaces_keeps_and_removes_the_media(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    lamp = await add_media(session, lumen, name="Suspension Opaline", alt_text="Suspension")
    oven = await add_media(session, lumen, name="Le four")
    post_id = await write(posts, lumen, media_ids=(oven, lamp))
    saved = await read(posts, lumen, post_id)
    assert [(media.id, media.name, media.alt_text) for media in saved.media] == [
        (oven, "Le four", None),
        (lamp, "Suspension Opaline", "Suspension"),
    ]
    assert await media_rows(session, post_id) == [(1, oven), (2, lamp)]

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=post_id,
        changes=PostChanges(media_ids=(lamp, oven)),
        now=NOW,
    )
    assert await media_rows(session, post_id) == [(1, lamp), (2, oven)]

    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=post_id,
        changes=PostChanges(body="Autre texte."),
        now=NOW,
    )
    assert [media.id for media in (await read(posts, lumen, post_id)).media] == [lamp, oven]

    await posts.update(
        workspace_id=lumen.workspace_id, post_id=post_id, changes=PostChanges(media_ids=()), now=NOW
    )
    assert await media_rows(session, post_id) == []
    assert (await read(posts, lumen, post_id)).media == ()


async def test_shares_a_media_between_posts(session: AsyncSession, lumen: Brand) -> None:
    posts = SqlPostRepository(session)
    lamp = await add_media(session, lumen, name="Suspension Opaline")
    first = await write(posts, lumen, media_ids=(lamp,))
    second = await write(posts, lumen, media_ids=(lamp,))

    await posts.delete(workspace_id=lumen.workspace_id, post_id=first)

    assert [media.id for media in (await read(posts, lumen, second)).media] == [lamp]
    assert await session.scalar(select(func.count()).select_from(Media)) == 1


async def test_keeps_the_media_of_each_workspace_to_itself(
    session: AsyncSession, lumen: Brand, morel: Brand
) -> None:
    posts = SqlPostRepository(session)
    ours = await add_media(session, lumen, name="Suspension Opaline")
    theirs = await add_media(session, morel, name="Vitrine")
    their_post = await write(posts, morel, media_ids=(theirs,))

    known = await posts.find_media_ids(
        workspace_id=lumen.workspace_id, media_ids=[ours, theirs, uuid.uuid4()]
    )
    await posts.update(
        workspace_id=lumen.workspace_id,
        post_id=their_post,
        changes=PostChanges(media_ids=(ours,)),
        now=NOW,
    )

    assert known == {ours}
    assert await media_rows(session, their_post) == [(1, theirs)]


async def test_finds_the_last_decision_on_a_post(
    session: AsyncSession, lumen: Brand, morel: Brand
) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, networks=(Network.X,))
    other_id = await write(posts, lumen, title="Autre", networks=(Network.X,))
    for decision, minutes in [
        (ReviewDecision.CHANGES_REQUESTED, 0),
        (ReviewDecision.APPROVED, 10),
    ]:
        await posts.save_review(
            workspace_id=lumen.workspace_id,
            post_id=post_id,
            reviewer_id=lumen.author.id,
            decision=decision,
            comment=None,
            now=NOW + timedelta(minutes=minutes),
        )

    last = await posts.find_last_review(workspace_id=lumen.workspace_id, post_id=post_id)

    assert last is not None
    assert (last.reviewer_id, last.decision, last.decided_at) == (
        lumen.author.id,
        ReviewDecision.APPROVED,
        NOW + timedelta(minutes=10),
    )
    assert await posts.find_last_review(workspace_id=lumen.workspace_id, post_id=other_id) is None
    assert await posts.find_last_review(workspace_id=morel.workspace_id, post_id=post_id) is None


async def test_forgets_one_decision_of_its_workspace_only(
    session: AsyncSession, lumen: Brand, morel: Brand
) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, networks=(Network.X,))
    for minutes in (0, 10):
        await posts.save_review(
            workspace_id=lumen.workspace_id,
            post_id=post_id,
            reviewer_id=lumen.author.id,
            decision=ReviewDecision.APPROVED,
            comment=None,
            now=NOW + timedelta(minutes=minutes),
        )
    last = await posts.find_last_review(workspace_id=lumen.workspace_id, post_id=post_id)
    assert isinstance(last, StoredReview)

    await posts.delete_review(workspace_id=morel.workspace_id, review_id=last.id)
    kept = await posts.find_last_review(workspace_id=lumen.workspace_id, post_id=post_id)
    await posts.delete_review(workspace_id=lumen.workspace_id, review_id=last.id)
    earlier = await posts.find_last_review(workspace_id=lumen.workspace_id, post_id=post_id)

    assert kept == last
    assert earlier is not None
    assert earlier.decided_at == NOW
    events = await posts.list_review_events(workspace_id=lumen.workspace_id, post_id=post_id)
    assert [event.at for event in events] == [NOW]


async def test_finds_no_decision_of_a_reviewer_who_left_as_theirs(
    session: AsyncSession, lumen: Brand
) -> None:
    posts = SqlPostRepository(session)
    post_id = await write(posts, lumen, networks=(Network.X,))
    reviewer = User(email="paul@maisonlumen.fr", name="Paul Garnier", password_hash=STORED_HASH)
    session.add(reviewer)
    await session.flush()
    await posts.save_review(
        workspace_id=lumen.workspace_id,
        post_id=post_id,
        reviewer_id=reviewer.id,
        decision=ReviewDecision.APPROVED,
        comment=None,
        now=NOW,
    )
    await session.delete(reviewer)
    await session.flush()

    last = await posts.find_last_review(workspace_id=lumen.workspace_id, post_id=post_id)

    assert last is not None
    assert last.reviewer_id is None
