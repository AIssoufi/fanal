"""Dependencies of the routes of the social accounts: the services of their use cases."""

from typing import Annotated

from fastapi import Depends

from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.social_accounts import SqlSocialAccountRepository
from fanal.api.dependencies import DatabaseSession
from fanal.application.accounts.ports import AccountServices


def get_account_services(session: DatabaseSession) -> AccountServices:
    """Return the dependencies of the use cases, on the database session of the request."""
    return AccountServices(
        accounts=SqlSocialAccountRepository(session),
        members=SqlAccountRepository(session),
    )


Services = Annotated[AccountServices, Depends(get_account_services)]
"""Dependencies of the use cases of the social accounts."""
