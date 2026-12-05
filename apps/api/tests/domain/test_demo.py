import pytest

from fanal.domain.demo import DEMO_VISITOR_EMAIL, is_demo_visitor


@pytest.mark.parametrize(
    "email", [DEMO_VISITOR_EMAIL, "Demo@MaisonLumen.fr", "  demo@maisonlumen.fr  "]
)
def test_recognizes_the_shared_account_in_any_spelling(email: str) -> None:
    assert is_demo_visitor(email)


@pytest.mark.parametrize(
    "email",
    ["", " ", "camille@maisonlumen.fr", "demo@maisonlumen.com", "demo.maisonlumen.fr", "demo"],
)
def test_leaves_out_every_other_address(email: str) -> None:
    assert not is_demo_visitor(email)
