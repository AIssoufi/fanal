"""Password resets: a user who forgot their password asks for a link by e-mail, then chooses a
new password on the page that the link opens.

A link serves once and expires an hour after it was asked for. A new request replaces the
links of the account that are still valid, and choosing the new password closes every session.
"""

from datetime import timedelta

PASSWORD_RESET_LIFETIME = timedelta(hours=1)
"""How long a link stays valid after it was asked for, as the e-mail and the page say."""
