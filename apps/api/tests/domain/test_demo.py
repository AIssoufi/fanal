import pytest

from fanal.domain.demo import DEMO_VISITOR_EMAIL, is_demo_address, is_demo_visitor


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


@pytest.mark.parametrize(
    "email",
    [
        DEMO_VISITOR_EMAIL,
        "camille@maisonlumen.fr",
        "Hugo@MaisonLumen.FR",
        "  paul@maisonlumen.fr  ",
        "lea+invitation@maisonlumen.fr",
    ],
)
def test_recognizes_every_address_of_the_demo(email: str) -> None:
    assert is_demo_address(email)


@pytest.mark.parametrize(
    "email",
    [
        "",
        " ",
        "@",
        "maisonlumen.fr",
        "camille@maisonlumen.com",
        "camille@mail.maisonlumen.fr",
        "camille@notmaisonlumen.fr",
        "maisonlumen.fr@issoufi.fr",
        "camille@maisonlumen.fr.example.com",
    ],
)
def test_leaves_out_the_addresses_of_other_domains(email: str) -> None:
    assert not is_demo_address(email)
