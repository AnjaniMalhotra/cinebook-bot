"""The bill: ticket prices, snack combos, the convenience fee and offer codes."""

import pytest

from app import extras


def test_bill_adds_every_line():
    assert extras.bill(300, 2) == {"ticket_cost": 600, "snack_cost": 0, "fee": 30, "discount": 0, "offer": "", "total": 630}
    assert extras.bill(300, 2, ["popcorn_combo", "samosa_chai"])["total"] == 600 + 420 + 180 + 30


def test_offer_codes():
    assert extras.bill(300, 2, [], " firstshow ")["total"] == 630 - 100  # trimmed and upper-cased
    assert extras.bill(300, 2, ["popcorn_combo"], "SNACKS20")["discount"] == 84
    assert extras.bill(300, 4, [], "GROUP4")["discount"] == 200


@pytest.mark.parametrize("snacks, code, message", [
    ([], "FREE", "FREE isn't a valid offer code."),
    ([], "SNACKS20", "SNACKS20 works when you add a snack combo."),
    ([], "GROUP4", "GROUP4 is for 4 or more tickets."),
    (["caviar"], "", "Unknown snack: caviar."),
])
def test_rules_explain_what_went_wrong(snacks, code, message):
    with pytest.raises(ValueError, match=message):
        extras.bill(300, 2, snacks, code)
