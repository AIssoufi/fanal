"""Values shared by the storages of the media: how the browser sends a file, and for how long."""

from datetime import timedelta

UPLOAD_LIFETIME = timedelta(minutes=15)
"""How long an upload address stays valid."""

UPLOAD_METHOD = "PUT"
"""HTTP method that sends a file, as on R2."""
