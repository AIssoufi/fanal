"""The nightly reset of the demo workspace."""

from fanal.application.demo.ports import DemoServices, DemoSummary


async def reset_demo(*, services: DemoServices) -> DemoSummary:
    """Replace the demo workspace with a new one dated from now, and commit it.

    The posts, the accounts and the members that visitors changed go away: the demo shows again
    the posts of the catalog around the current day. A visitor signed in to the demo is signed
    out, since their user goes away with the old workspace.

    Returns:
        What the new demo workspace holds.
    """
    summary = await services.demo.replace(now=services.clock.now())
    await services.unit_of_work.commit()
    return summary
