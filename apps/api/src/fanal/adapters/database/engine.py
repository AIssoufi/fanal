"""Connection of the API to Postgres, for the requests: an async engine and its sessions."""

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)


def create_database_engine(url: str) -> AsyncEngine:
    """Return an engine on the database of `url`, which connects on first use.

    Each connection is checked before use: Neon closes those that stay idle.
    """
    return create_async_engine(url, pool_pre_ping=True)


def create_session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    """Return the factory of the sessions of the requests, one per request.

    The rows stay readable after a commit, since a use case returns what it saved.
    """
    return async_sessionmaker(engine, expire_on_commit=False)
