"""Tests of the reset of the demo on in-memory doubles."""

import pytest

from fanal.application.demo.reset_demo import reset_demo
from tests.application.demo.fakes import NIGHT, SUMMARY, DemoDoubles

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
