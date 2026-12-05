"""Dependencies of the routes of the social accounts: the services of their use cases."""

from typing import Annotated

from fastapi import Depends, Request

from fanal.adapters.database.repositories.account_connections import SqlConnectionRepository
from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.database.repositories.posts import SqlPostRepository
from fanal.adapters.database.repositories.social_accounts import SqlSocialAccountRepository
from fanal.adapters.oauth.simulator import SimulatorOAuthProvider
from fanal.api.dependencies import DatabaseSession, Resources
from fanal.application.accounts.ports import AccountServices, ConnectionServices


def get_account_services(session: DatabaseSession, resources: Resources) -> AccountServices:
    """Return the dependencies of the use cases, on the database session of the request."""
    return AccountServices(
        accounts=SqlSocialAccountRepository(session),
        members=SqlAccountRepository(session),
        posts=SqlPostRepository(session),
        jobs=SqlJobs(session),
        clock=resources.clock,
        unit_of_work=session,
    )


Services = Annotated[AccountServices, Depends(get_account_services)]
"""Dependencies of the use cases of the social accounts."""


def get_oauth_provider(request: Request, resources: Resources) -> SimulatorOAuthProvider:
    """Return the authorization server of the networks: the Simulator, served by this API at the
    address of the request."""
    return SimulatorOAuthProvider(
        secret=resources.oauth_secret, base_url=str(request.base_url), clock=resources.clock
    )


Provider = Annotated[SimulatorOAuthProvider, Depends(get_oauth_provider)]
"""Authorization server of the networks."""


def get_connection_services(
    session: DatabaseSession, resources: Resources, provider: Provider
) -> ConnectionServices:
    """Return the dependencies of the connection of an account, on the database session of the
    request."""
    return ConnectionServices(
        accounts=SqlSocialAccountRepository(session),
        members=SqlAccountRepository(session),
        connections=SqlConnectionRepository(session),
        provider=provider,
        cipher=resources.token_cipher,
        clock=resources.clock,
        unit_of_work=session,
    )


ConnectionServicesOf = Annotated[ConnectionServices, Depends(get_connection_services)]
"""Dependencies of the connection of a social account."""
