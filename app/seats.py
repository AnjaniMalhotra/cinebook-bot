"""Step 3 · Seats: which are sold, and reserving them.

Seats customers buy are rows in the database (app/db.py), stored by real date, so they
survive a restart. The database refuses to sell the same seat twice, even if two people
press Pay at the same moment.
"""

from __future__ import annotations

import random
import sqlite3

from app import db
from app.cinema import ALL_SEATS, CONTESTED_SEAT, slot


def _sold_before_we_opened(base_id: str) -> set[str]:
    """Made-up sales from other channels: more for some shows than others, the same every day."""
    rng = random.Random(base_id)
    order = rng.sample([s for s in ALL_SEATS if s != CONTESTED_SEAT], k=len(ALL_SEATS) - 1)
    return set(order[:rng.randint(6, 38)])  # the contested seat always starts free (see tools.hold_seats)


def taken_seats(show_id: str) -> set[str]:
    base, when = slot(show_id)
    with db.connect() as con:
        sold = {row["seat"] for row in con.execute(
            "SELECT seat FROM sold_seats WHERE show_id = ? AND show_date = ?", (base, when))}
    return sold | _sold_before_we_opened(base)


def reserve(show_id: str, seats: list[str]) -> list[str]:
    """Reserve seats. Returns the ones that were no longer free (nothing is reserved then)."""
    taken = taken_seats(show_id)
    unavailable = sorted({s for s in seats if s not in ALL_SEATS or s in taken or seats.count(s) > 1})
    if unavailable:
        return unavailable
    base, when = slot(show_id)
    try:
        with db.connect() as con:
            con.executemany("INSERT INTO sold_seats (show_id, show_date, seat) VALUES (?, ?, ?)",
                            [(base, when, seat) for seat in seats])
    except sqlite3.IntegrityError:  # someone bought one a moment ago: the whole insert was rolled back
        return sorted(set(seats) & taken_seats(show_id)) or sorted(seats)
    return []
