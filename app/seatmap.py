"""Step 8 · A2UI seat map: rows of seats the customer ticks, and a Hold button.

Free seats are CheckBox components bound to /selection/<seat>. Ticking one
changes the data model in the browser only (two-way binding). The Hold
button's action context reads /selection, so one click sends every choice.
The map opens with the best seats already ticked: the data model's starting values.
"""

from __future__ import annotations

from app.cinema import ALL_SEATS, ROWS, SEATS_PER_ROW, Show, day_label
from app.ui import message, surface, validated

HALF = SEATS_PER_ROW // 2  # the aisle runs down the middle
BEST_ROWS = "DECFBA"  # middle rows first; A, nearest the screen, last


def best_seats(taken: set[str], count: int) -> list[str]:
    """The block of `count` free seats side by side that is closest to the middle of the hall ([] if none)."""
    middle = (SEATS_PER_ROW + 1) / 2
    for row in BEST_ROWS:
        blocks = [[f"{row}{n}" for n in range(start, start + count)] for start in range(1, SEATS_PER_ROW - count + 2)]
        free = [block for block in blocks if not taken.intersection(block)]
        if free:  # the block whose centre is nearest the middle
            return min(free, key=lambda block: abs(int(block[0][1:]) + (count - 1) / 2 - middle))
    return []


def _seat(seat: str, taken: bool) -> dict:
    if taken:  # a sold seat is just a mark; the browser decides how it looks
        return {"id": seat, "component": "Text", "variant": "caption", "text": "✕"}
    return {"id": seat, "component": "CheckBox", "label": seat, "value": {"@path": f"/selection/{seat}"}}


def _row(row: str, taken: set[str]) -> list[dict]:
    left = [f"{row}{n}" for n in range(1, HALF + 1)]
    right = [f"{row}{n}" for n in range(HALF + 1, SEATS_PER_ROW + 1)]
    return [
        {"id": f"row_{row}", "component": "Row", "children": [f"label_{row}", f"left_{row}", f"right_{row}"]},
        {"id": f"label_{row}", "component": "Text", "text": row},
        {"id": f"left_{row}", "component": "Row", "children": left},
        {"id": f"right_{row}", "component": "Row", "children": right},
        *[_seat(seat, seat in taken) for seat in left + right],
    ]


def seat_map_surface(show: Show, taken: set[str], party_size: int) -> list[dict]:
    components = [
        {"id": "root", "component": "Column",
         "children": ["heading", "screen", *[f"row_{r}" for r in ROWS], "hint", "hold"]},
        {"id": "heading", "component": "Text", "text": {"@path": "/heading"}},
        {"id": "screen", "component": "Text", "variant": "caption", "text": "SCREEN"},
        {"id": "hint", "component": "Text", "variant": "caption", "text": {"@path": "/hint"}},
        {"id": "hold_label", "component": "Text", "text": "Hold seats"},
        {"id": "hold", "component": "Button", "child": "hold_label", "variant": "primary",
         "action": {"event": {"name": "hold_seats",
                              "context": {"show_id": show.id, "selection": {"@path": "/selection"}}}}},
    ]
    for row in ROWS:
        components += _row(row, taken)
    suggested = best_seats(taken, party_size)
    seats = f"{party_size} seat{'' if party_size == 1 else 's'}"
    data = {
        "heading": f"{day_label(show.day)} · {show.time} · {show.cinema}",
        "hint": (f"We've ticked the best {seats} together. Tap another seat to swap. ₹{show.price} each." if suggested
                 else f"Pick {seats}. ₹{show.price} each."),
        "selection": {c["id"]: c["id"] in suggested for c in components if c["component"] == "CheckBox"},
    }
    return surface("seats", components, data)


def seat_sold_update(seat: str, suggestion: list[str]) -> list[dict]:
    """Two small messages: replace one seat, by id, with a sold mark; then tick the next-best seats instead."""
    return validated([
        message(updateComponents={"surfaceId": "seats", "components": [_seat(seat, taken=True)]}),
        message(updateDataModel={"surfaceId": "seats", "path": "/selection",
                                 "value": {s: s in suggestion for s in ALL_SEATS if s != seat}}),
    ])
