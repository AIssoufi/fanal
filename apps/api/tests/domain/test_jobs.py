"""Tests of the new tries of a job that failed."""

from datetime import timedelta

import pytest

from fanal.domain.jobs import MAX_ATTEMPTS, retry_delay


@pytest.mark.parametrize(
    ("attempts", "delay"),
    [
        (1, timedelta(minutes=1)),
        (2, timedelta(minutes=5)),
        (3, timedelta(minutes=15)),
        (4, timedelta(minutes=15)),
    ],
)
def test_waits_longer_after_each_failure(attempts: int, delay: timedelta) -> None:
    assert retry_delay(attempts) == delay


@pytest.mark.parametrize("attempts", [MAX_ATTEMPTS, MAX_ATTEMPTS + 1, 100])
def test_gives_up_after_the_last_try(attempts: int) -> None:
    assert retry_delay(attempts) is None


def test_makes_five_tries_within_36_minutes() -> None:
    delays = [retry_delay(attempts) for attempts in range(1, MAX_ATTEMPTS)]

    assert MAX_ATTEMPTS == 5
    assert sum((delay for delay in delays if delay is not None), timedelta()) == timedelta(
        minutes=36
    )


@pytest.mark.parametrize("attempts", [0, -1])
def test_refuses_a_job_that_never_ran(attempts: int) -> None:
    with pytest.raises(ValueError, match="at least one try"):
        retry_delay(attempts)
