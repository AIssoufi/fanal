"""Tests of the reset of the demo on in-memory doubles."""

import pytest

from fanal.application.demo.reset_demo import reset_demo
from tests.application.demo.fakes import (
    NIGHT,
    SUMMARY,
    DemoDoubles,
    FailingUnitOfWork,
    RecordingDemo,
)

pytestmark = pytest.mark.anyio


async def test_replaces_the_demo_as_of_now_and_commits_it() -> None:
    doubles = DemoDoubles()

    summary = await reset_demo(services=doubles.services)

    assert summary == SUMMARY
    assert doubles.demo.replaced_at == [NIGHT]
    assert doubles.unit_of_work.commits == 1


async def test_replaces_it_again_on_each_run() -> None:
    doubles = DemoDoubles()

    await reset_demo(services=doubles.services)
    await reset_demo(services=doubles.services)

    assert doubles.demo.replaced_at == [NIGHT, NIGHT]
    assert doubles.unit_of_work.commits == 2


async def test_signals_each_reset_once_it_is_committed() -> None:
    doubles = DemoDoubles()

    await reset_demo(services=doubles.services)
    await reset_demo(services=doubles.services)

    assert doubles.heartbeat.commits_before == [1, 2]


@pytest.mark.parametrize(
    "doubles",
    [
        DemoDoubles(demo=RecordingDemo(error=ConnectionError("The database went away."))),
        DemoDoubles(unit_of_work=FailingUnitOfWork()),
    ],
    ids=["replacement", "commit"],
)
async def test_signals_nothing_when_the_reset_fails(doubles: DemoDoubles) -> None:
    with pytest.raises(ConnectionError):
        await reset_demo(services=doubles.services)

    assert doubles.heartbeat.commits_before == []
