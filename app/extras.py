"""Step 5 · Snack combos, offer codes and the bill: plain business rules.

The booking API (app/booking_api.py) and the assistant (app/tools.py, app/checkout.py)
both call bill(), so code decides what a customer pays: never the model or the browser.
"""

from __future__ import annotations

from typing import NamedTuple

BOOKING_FEE = 30  # rupees per booking


class Snack(NamedTuple):
    name: str
    detail: str
    price: int  # rupees


SNACKS = {
    "popcorn_combo": Snack("Popcorn combo", "Large salted popcorn + 2 Pepsi", 420),
    "nachos_combo": Snack("Nachos combo", "Cheese nachos + 1 Pepsi", 290),
    "samosa_chai": Snack("Samosa & chai", "2 Punjabi samosas + 2 masala chai", 180),
    "kids_pack": Snack("Kids pack", "Caramel popcorn + mango juice", 220),
}

OFFERS = {  # code -> what customers are told it gives
    "FIRSTSHOW": "₹100 off your booking",
    "SNACKS20": "20% off snack combos",
    "GROUP4": "₹50 off every ticket when you book 4 or more",
}


def discount(code: str, tickets: int, ticket_cost: int, snack_cost: int) -> int:
    """Rupees an offer code takes off. Raises ValueError, with a message for the customer, if it doesn't apply."""
    if not code:
        return 0
    if code not in OFFERS:
        raise ValueError(f"{code} isn't a valid offer code.")
    if code == "FIRSTSHOW":
        return min(100, ticket_cost)
    if code == "SNACKS20":
        if not snack_cost:
            raise ValueError("SNACKS20 works when you add a snack combo.")
        return snack_cost // 5
    if tickets < 4:  # GROUP4
        raise ValueError("GROUP4 is for 4 or more tickets.")
    return 50 * tickets


def bill(price: int, tickets: int, snacks: list[str] | None = None, offer_code: str = "") -> dict:
    """Every line of the bill. Raises ValueError for an unknown snack or an offer that doesn't apply."""
    snacks = snacks or []
    unknown = [s for s in snacks if s not in SNACKS]
    if unknown:
        raise ValueError(f"Unknown snack: {', '.join(unknown)}.")
    code = offer_code.strip().upper()
    ticket_cost = price * tickets
    snack_cost = sum(SNACKS[s].price for s in snacks)
    off = discount(code, tickets, ticket_cost, snack_cost)
    return {"ticket_cost": ticket_cost, "snack_cost": snack_cost, "fee": BOOKING_FEE, "discount": off,
            "offer": code if off else "", "total": ticket_cost + snack_cost + BOOKING_FEE - off}
