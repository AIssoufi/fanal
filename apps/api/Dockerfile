# Production image of the Fanal API, run by Google Cloud Run (docs/deployment.md).
# Build it from apps/api: docker build --tag fanal-api .

# Build stage: installs the locked dependencies, then the API, in a virtual environment.
FROM python:3.13-slim AS build

COPY --from=ghcr.io/astral-sh/uv:0.13.12 /uv /usr/local/bin/uv

# Compiled bytecode starts the container faster; the image keeps its Python, uv downloads none.
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/app/.venv

WORKDIR /app

# The dependencies first, so that a change of the sources alone reuses their layer.
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

COPY src ./src
RUN uv sync --locked --no-dev --no-editable

# Runtime stage: Python and the virtual environment only, without uv nor the sources.
FROM python:3.13-slim AS runtime

# User and group without a login shell, nor rights on the files of the image.
RUN groupadd --system --gid 10001 fanal \
    && useradd --system --uid 10001 --gid fanal --no-create-home --shell /usr/sbin/nologin fanal

COPY --from=build /app/.venv /app/.venv
# Logs as JSON lines with their severity, which Cloud Logging reads (docs/deployment.md, "Logs").
COPY logging.json /app/logging.json

# Cloud Run gives the port to listen on in PORT, 8080 by default.
ENV PATH="/app/.venv/bin:${PATH}" \
    PYTHONUNBUFFERED=1 \
    PORT=8080

USER fanal:fanal
EXPOSE 8080

# exec hands the process over to Uvicorn, which then receives the stop signal of Cloud Run. Its
# front end sets the X-Forwarded headers, so the API sees the https scheme of the request.
# logging.json writes the logs of the API from INFO up, and those of the libraries from WARNING.
CMD ["sh", "-c", "exec uvicorn fanal.main:app --host 0.0.0.0 --port \"${PORT}\" --proxy-headers --forwarded-allow-ips='*' --log-config /app/logging.json"]
