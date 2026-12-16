"""Confirmed bookings, so a cancellation can put its seats back on sale.

Kept in memory, like the seats: both reset when the server restarts. A real
business would keep them in a database, next to the payment and refund records.
"""

from __future__ import annotations

import secrets

from app import cinema

_confirmed: dict[str, tuple[str, list[str]]] = {}  # reference -> (show id, seats)


def confirm(show_id: str, seats: list[str]) -> str:
    """Record a booking whose seats are already reserved. Returns its reference, e.g. "CB-4F2A"."""
    reference = "CB-" + secrets.token_hex(2).upper()
    while reference in _confirmed:  # 65,536 possible references: never hand out the same one twice
        reference = "CB-" + secrets.token_hex(2).upper()
    _confirmed[reference] = (show_id, list(seats))
    return reference


def cancel(reference: str) -> list[str]:
    """Cancel a booking and free its seats. Returns the seats freed.

    An unknown reference frees nothing: after a server restart every seat is free again anyway.
    """
    show_id, seats = _confirmed.pop(reference, (None, []))
    if show_id:
        cinema.release(show_id, seats)
    return seats
