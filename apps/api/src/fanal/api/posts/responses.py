"""Bodies of the posts that the routes answer, as the signed-in user sees them."""

from collections.abc import Iterable
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends

from fanal.api.auth.dependencies import Caller
from fanal.api.media.dependencies import Storage
from fanal.api.media.router import media_response
from fanal.api.posts.dependencies import Services
from fanal.api.posts.schemas import (
    PostAuthorResponse,
    PostMoveResponse,
    PostResponse,
    PostTargetResponse,
)
from fanal.application.auth.ports import AccessClaims
from fanal.application.media.ports import MediaStorage
from fanal.application.posts.members import find_member
from fanal.application.posts.moves import find_move_refusal
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.domain.posts import MoveRefusal


def post_response(
    *, post: StoredPost, storage: MediaStorage, refusal: MoveRefusal | None
) -> PostResponse:
    """Return the body of a post, with the addresses of the files of its media, and why the user
    cannot move it, if so."""
    return PostResponse(
        id=post.id,
        title=post.title,
        body=post.body,
        status=post.status,
        scheduled_at=post.scheduled_at,
        repeat_rule=post.repeat_rule,
        author=(
            None
            if post.author is None
            else PostAuthorResponse(id=post.author.id, name=post.author.name)
        ),
        thread=list(post.thread),
        targets=[
            PostTargetResponse(
                account_id=target.account_id,
                network=target.network,
                display_name=target.display_name,
                handle=target.handle,
                status=target.status,
                published_at=target.published_at,
                network_answer=target.network_answer,
                attempts=target.attempts,
                first_attempt_at=target.first_attempt_at,
                last_attempt_at=target.last_attempt_at,
            )
            for target in post.targets
        ],
        media=[media_response(media, storage) for media in post.media],
        move=PostMoveResponse(allowed=refusal is None, reason=refusal),
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


@dataclass(frozen=True)
class PostPresenter:
    """Writes the bodies of the posts for the user of the request, whose role decides whether
    they may move each one."""

    caller: AccessClaims
    services: PostServices
    storage: MediaStorage

    async def many(self, posts: Iterable[StoredPost]) -> list[PostResponse]:
        """Return the bodies of the posts, in their order."""
        member = await find_member(caller=self.caller, services=self.services)
        now = self.services.clock.now()
        return [
            post_response(
                post=post,
                storage=self.storage,
                refusal=find_move_refusal(member=member, post=post, now=now),
            )
            for post in posts
        ]

    async def one(self, post: StoredPost) -> PostResponse:
        """Return the body of a post."""
        [response] = await self.many([post])
        return response


def get_post_presenter(caller: Caller, services: Services, storage: Storage) -> PostPresenter:
    """Return what writes the bodies of the posts for the user of the request."""
    return PostPresenter(caller=caller, services=services, storage=storage)


Presenter = Annotated[PostPresenter, Depends(get_post_presenter)]
"""Writer of the bodies of the posts for the user of the request."""
