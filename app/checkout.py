"""Step 9 · After the seats are held: snacks and an offer code, then the e-ticket.

Two tools and their A2UI screens. The add-ons card uses two-way binding again:
snack CheckBoxes and an offer-code TextField write to the browser's data model,
and "Continue to pay" sends them all in one action. The money comes from
extras.bill(), so the model only passes on what the customer chose.
"""

from __future__ import annotations

from google.adk.tools.tool_context import ToolContext

from app import bookings, extras
from app.ui import surface, text


def extras_surface(booking: dict) -> list[dict]:
    """Snack combos to tick, an offer code to type, and a Continue to pay button."""
    snack_ids = [f"snack_{key}" for key in extras.SNACKS]
    components = [
        {"id": "root", "component": "Column",
         "children": ["heading", "hint", *snack_ids, "offer", "offers_hint", "continue"]},
        text("heading", "/heading"),
        text("hint", "/hint", "caption"),
        *[{"id": f"snack_{key}", "component": "CheckBox", "label": f"{s.name} · ₹{s.price} · {s.detail}",
           "value": {"@path": f"/snacks/{key}"}} for key, s in extras.SNACKS.items()],
        {"id": "offer", "component": "TextField", "label": "Offer code", "placeholder": "e.g. FIRSTSHOW",
         "value": {"@path": "/offer_code"}},
        text("offers_hint", "/offers_hint", "caption"),
        {"id": "continue_label", "component": "Text", "text": "Continue to pay"},
        {"id": "continue", "component": "Button", "child": "continue_label", "variant": "primary",
         "action": {"event": {"name": "continue_to_pay",
                              "context": {"snacks": {"@path": "/snacks"}, "offer_code": {"@path": "/offer_code"}}}}},
    ]
    data = {
        "heading": f"Seats {', '.join(booking['seats'])} held · ₹{booking['total']} so far",
        "hint": "Add a snack combo, collected at the counter. Or go straight to payment.",
        "snacks": {key: False for key in extras.SNACKS},
        "offer_code": "",
        "offers_hint": "Offers: " + " · ".join(f"{code} {about}" for code, about in extras.OFFERS.items()),
    }
    return surface("extras", components, data)


def add_extras(snacks: list[str], tool_context: ToolContext, offer_code: str = "") -> dict:
    """Add the snack combos and offer code the customer chose, and work out the final total.

    Args:
        snacks: Snack ids the customer ticked, for example ["popcorn_combo"]. Empty if none.
        offer_code: The offer code the customer typed, or "" if none.
    """
    booking = dict(tool_context.state.get("booking") or {})
    if not booking.get("seats"):
        return {"error": "Nothing is held yet."}
    try:
        bill = extras.bill(booking["price"], len(booking["seats"]), snacks, offer_code)
    except ValueError as problem:  # e.g. an offer code that doesn't apply
        return {"error": f"{problem} Ask the customer to change it or leave it empty."}
    booking.update(bill, snacks=[extras.SNACKS[s].name for s in snacks], stage="Confirm payment")
    tool_context.state["booking"] = booking
    return {"total": bill["total"], "discount": bill["discount"],
            "next": "Ask the customer to confirm this total with confirm_payment."}


def book_tickets(tool_context: ToolContext) -> dict:
    """Confirm the booking and issue the e-ticket. Only after confirm_payment was approved."""
    booking = dict(tool_context.state.get("booking") or {})
    if not booking.get("seats"):
        return {"error": "Nothing is held yet."}
    booking.update(reference=bookings.confirm(booking["show_id"], booking["seats"]), stage="Booked")  # cancellable
    tool_context.state["booking"] = booking
    tool_context.state["a2ui"] = ticket_surface(booking)
    tool_context.actions.skip_summarization = True  # the ticket on screen says it all (saves a request)
    return {"reference": booking["reference"], "seats": booking["seats"], "total": booking["total"]}


def ticket_surface(booking: dict) -> list[dict]:
    """The e-ticket shown after payment."""
    components = [
        {"id": "root", "component": "Card", "child": "ticket"},
        {"id": "ticket", "component": "Column",
         "children": ["brand", "title", "when", "where", "divider", "details", "food", "reference"]},
        text("brand", "/brand", "caption"),
        text("title", "/title"),
        text("when", "/when", "caption"),
        text("where", "/where", "caption"),
        {"id": "divider", "component": "Divider"},
        {"id": "details", "component": "Row", "children": ["seats", "paid"]},
        text("seats", "/seats"),
        text("paid", "/paid"),
        text("food", "/food", "caption"),
        text("reference", "/reference", "caption"),
    ]
    snacks = booking.get("snacks") or []
    data = {
        "brand": f"CINEBOOK · ADMIT {len(booking['seats'])}",
        "title": booking["movie"],
        "when": f"{booking.get('date', 'Today')} · {booking['time']}",
        "where": booking["place"],
        "seats": f"Seats {', '.join(booking['seats'])}",
        "paid": f"₹{booking['total']}" + (f" ({booking['offer']} applied)" if booking.get("offer") else ""),
        "food": f"Snacks: {', '.join(snacks)} (collect at the counter)" if snacks else "No snacks",
        "reference": f"Booking {booking['reference']} · show this at the door",
    }
    return surface("ticket", components, data)
