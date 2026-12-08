# ADR 0002: API in Python with FastAPI

Status: accepted, 3 December 2026

## Context

The project also serves to show a return to the back end. The API must be typed, documented automatically and quick to write.

## Decision

FastAPI, Pydantic v2, SQLAlchemy 2 and Alembic, with a layered architecture (domain, application, adapters, api). Errors in the RFC 9457 format. Swagger documentation on /docs.

## Consequences

The OpenAPI schema generates the types of the front end. Two languages to maintain. The domain stays testable without a database or a framework.
