"""Fixtures of the tests of the routes of the media: a folder of the test for their files."""

from pathlib import Path

import pytest

from fanal.settings import Settings


@pytest.fixture
def settings(settings: Settings, tmp_path: Path) -> Settings:
    """Settings of a test, whose media files go to a folder of the test."""
    settings.media_folder = tmp_path / "uploads"
    return settings
