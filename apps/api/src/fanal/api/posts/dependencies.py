"""Dependencies of the routes of the posts: the services of their use cases."""

from typing import Annotated

from fastapi import Depends

from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.database.repositories.posts import SqlPostRepository
from fanal.adapters.publishers.simulator_mentions import SimulatorMentionDirectory
from fanal.api.dependencies import DatabaseSession, Resources
from fanal.application.posts.ports import MentionDirectory, PostServices


def get_post_services(session: DatabaseSession, resources: Resources) -> PostServices:
    """Return the dependencies of the use cases, on the database session of the request."""
    return PostServices(
        posts=SqlPostRepository(session),
        members=SqlAccountRepository(session),
        jobs=SqlJobs(session),
        clock=resources.clock,
        unit_of_work=session,
    )


Services = Annotated[PostServices, Depends(get_post_services)]
"""Dependencies of the use cases of the posts."""


def get_mention_directory() -> MentionDirectory:
    """Return the directory of the accounts to mention: that of the Simulator, until the real
    connectors give theirs."""
    return SimulatorMentionDirectory()


Directory = Annotated[MentionDirectory, Depends(get_mention_directory)]
"""Directory of the accounts that the posts may mention."""
