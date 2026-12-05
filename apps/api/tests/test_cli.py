"""Tests of the command line that need no database: its arguments and its errors."""

from importlib.metadata import entry_points

import pytest
from cryptography.fernet import Fernet

from fanal.cli import main
from fanal.settings import Settings

UNREACHABLE_URL = "postgresql+psycopg://fanal@127.0.0.1:1/fanal"
"""Database on a port where no server listens: the connection is refused at once."""


def test_is_installed_as_the_fanal_command() -> None:
    (command,) = entry_points(group="console_scripts", name="fanal")

    assert command.load() is main


def test_asks_for_a_database_when_none_is_set(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    exit_code = main(["seed"], settings=settings)

    assert exit_code == 1
    assert "Set DATABASE_URL" in capsys.readouterr().err


def test_reports_a_database_it_cannot_reach(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    settings = settings.model_copy(update={"database_url": UNREACHABLE_URL})

    exit_code = main(["seed"], settings=settings)

    assert exit_code == 1
    assert "Could not reach the database" in capsys.readouterr().err


@pytest.mark.parametrize("value", ["2026-12-03T08:00", "2026-12-03", "demain", ""])
def test_refuses_a_time_without_its_offset(
    settings: Settings, capsys: pytest.CaptureFixture[str], value: str
) -> None:
    with pytest.raises(SystemExit) as exit_info:
        main(["seed", "--now", value], settings=settings)

    assert exit_info.value.code == 2
    assert "expected an ISO 8601 time with its offset" in capsys.readouterr().err


@pytest.mark.parametrize("arguments", [[], ["unknown"]])
def test_asks_for_a_known_command(
    settings: Settings, capsys: pytest.CaptureFixture[str], arguments: list[str]
) -> None:
    with pytest.raises(SystemExit) as exit_info:
        main(arguments, settings=settings)

    assert exit_info.value.code == 2
    assert "usage: fanal" in capsys.readouterr().err


def test_asks_for_a_database_to_recreate_when_none_is_set(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    exit_code = main(["recreate-database"], settings=settings)

    assert exit_code == 1
    assert "Set DATABASE_URL" in capsys.readouterr().err


@pytest.mark.parametrize(
    "url",
    [
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/fanal",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/fanal_test",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/fanal_e2e_copy",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/Fanal_E2E",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/fanal-e2e",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/_e2e",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/x;drop_e2e",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1/",
        "postgresql+psycopg://fanal:fanal@127.0.0.1:1",
    ],
)
def test_refuses_to_recreate_a_database_that_is_not_for_the_journeys(
    settings: Settings, capsys: pytest.CaptureFixture[str], url: str
) -> None:
    settings = settings.model_copy(update={"database_url": url})

    exit_code = main(["recreate-database"], settings=settings)

    assert exit_code == 1
    assert "Refusing to recreate" in capsys.readouterr().err


def test_refuses_a_value_that_is_not_a_database_url(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    settings = settings.model_copy(update={"database_url": "not a url"})

    exit_code = main(["recreate-database"], settings=settings)

    assert exit_code == 1
    assert "DATABASE_URL is not a database URL" in capsys.readouterr().err


def test_reports_a_server_it_cannot_reach_to_recreate(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    url = "postgresql+psycopg://fanal@127.0.0.1:1/fanal_e2e"
    settings = settings.model_copy(update={"database_url": url})

    exit_code = main(["recreate-database"], settings=settings)

    assert exit_code == 1
    assert "Could not reach the database server" in capsys.readouterr().err


def test_asks_for_a_database_to_dispatch_when_none_is_set(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    exit_code = main(["dispatch"], settings=settings)

    assert exit_code == 1
    assert "Set DATABASE_URL" in capsys.readouterr().err


def test_reports_a_database_it_cannot_reach_to_dispatch(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    settings = settings.model_copy(update={"database_url": UNREACHABLE_URL})

    exit_code = main(["dispatch"], settings=settings)

    assert exit_code == 1
    assert "Could not reach the database" in capsys.readouterr().err


def test_asks_for_a_database_to_collect_the_statistics(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    exit_code = main(["collect-stats"], settings=settings)

    assert exit_code == 1
    assert "to collect the statistics" in capsys.readouterr().err


def test_reports_a_database_it_cannot_reach_to_collect_the_statistics(
    settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    settings = settings.model_copy(update={"database_url": UNREACHABLE_URL})

    exit_code = main(["collect-stats", "--day", "2026-12-02"], settings=settings)

    assert exit_code == 1
    assert "Could not reach the database" in capsys.readouterr().err


@pytest.mark.parametrize("day", ["hier", "2026-12-32", "02/12/2026", ""])
def test_refuses_a_day_that_is_not_a_date(
    settings: Settings, capsys: pytest.CaptureFixture[str], day: str
) -> None:
    with pytest.raises(SystemExit) as exited:
        main(["collect-stats", "--day", day], settings=settings)

    assert exited.value.code == 2
    assert "expected an ISO 8601 date, such as 2026-12-02" in capsys.readouterr().err


def test_prints_a_new_key_of_the_tokens(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["token-key"]) == 0
    first = capsys.readouterr().out.strip()
    assert main(["token-key"]) == 0
    second = capsys.readouterr().out.strip()

    assert first != second
    assert Fernet(first.encode()).decrypt(Fernet(first.encode()).encrypt(b"x")) == b"x"


def test_prints_a_key_without_reading_the_settings(
    capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", "not a key")

    assert main(["token-key"]) == 0
    assert capsys.readouterr().out.strip()
