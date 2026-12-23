"""Step 4 · Confirmed bookings, so a cancellation can put its seats back on sale.

Bookings are rows in the database (app/db.py), next to the seats they hold, so both
survive a restart. A real business would also keep payment and refund records here.
"""

from __future__ import annotations

import secrets

from app import cinema, db


def confirm(show_id: str, seats: list[str]) -> str:
    """Record a booking whose seats are already reserved. Returns its reference, e.g. "CB-4F2A"."""
    base, when = cinema.slot(show_id)
    with db.connect() as con:
        reference = "CB-" + secrets.token_hex(2).upper()
        while con.execute("SELECT 1 FROM bookings WHERE reference = ?", (reference,)).fetchone():
            reference = "CB-" + secrets.token_hex(2).upper()  # 65,536 possible: never hand out one twice
        con.execute("INSERT INTO bookings (reference, show_id, show_date, seats) VALUES (?, ?, ?, ?)",
                    (reference, base, when, " ".join(seats)))
        con.executemany("UPDATE sold_seats SET reference = ? WHERE show_id = ? AND show_date = ? AND seat = ?",
                        [(reference, base, when, seat) for seat in seats])
    return reference


def cancel(reference: str) -> list[str]:
    """Cancel a booking and free its seats. Returns the seats freed ([] for an unknown or cancelled one)."""
    with db.connect() as con:
        row = con.execute("SELECT seats FROM bookings WHERE reference = ? AND status = 'booked'",
                          (reference,)).fetchone()
        if not row:
            return []
        con.execute("UPDATE bookings SET status = 'cancelled' WHERE reference = ?", (reference,))
        con.execute("DELETE FROM sold_seats WHERE reference = ?", (reference,))
    return row["seats"].split()
