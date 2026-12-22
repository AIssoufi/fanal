"""The nightly reset of the demo workspace."""

from fanal.application.demo.ports import DemoServices, DemoSummary


async def reset_demo(*, services: DemoServices) -> DemoSummary:
    """Replace the demo workspace with a new one dated from now, commit it, and signal it.

    The posts, the accounts and the members that visitors changed go away: the demo shows again
    the posts of the catalog around the current day. A visitor signed in to the demo is signed
    out, since their user goes away with the old workspace.

    The heartbeat beats only once the new demo is committed: a reset that fails, like one that
    never runs, is a missing beat, which raises the alert.

    Returns:
        What the new demo workspace holds.
    """
    summary = await services.demo.replace(now=services.clock.now())
    await services.unit_of_work.commit()
    await services.heartbeat.beat()
    return summary
