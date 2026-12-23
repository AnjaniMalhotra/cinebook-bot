"""Step 7 · A2UI: shared helpers and the showtimes screen. (Seat map: seatmap.py. Add-ons, ticket: checkout.py.)

A2UI describes UI as data: a flat list of components (each with an id) and a
separate data model. The browser draws them with its own widgets, so no code
from the agent ever runs there. Every surface is checked with Google's
validator before it is sent.

Spec: https://a2ui.org  ·  Validator: a2ui-agent-sdk
"""

from __future__ import annotations

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.utils import validate_payload

from app.cinema import DAYS, Show, day_label, get_movie

A2UI_VERSION = "1.0"
CATALOG = BasicCatalog(A2UI_VERSION)  # the components the browser knows how to draw


def message(**body: object) -> dict:
    return {"version": A2UI_VERSION, **body}


def validated(messages: list[dict]) -> list[dict]:
    validate_payload([CATALOG], messages)  # raises if anything is invalid
    return messages


def surface(surface_id: str, components: list[dict], data: dict) -> list[dict]:
    """The three messages that put one surface on screen."""
    return validated([
        message(createSurface={"surfaceId": surface_id, "catalogId": CATALOG.catalog_id}),
        message(updateComponents={"surfaceId": surface_id, "components": components}),
        message(updateDataModel={"surfaceId": surface_id, "path": "/", "value": data}),
    ])


def text(component_id: str, path: str, variant: str = "body") -> dict:
    """A Text component bound to a value in the data model."""
    return {"id": component_id, "component": "Text", "variant": variant, "text": {"@path": path}}


def _date_chips(search: dict, day: int) -> list[dict]:
    """One button per bookable day. Tapping one asks the agent for the same search on that day."""
    components = [{"id": "dates", "component": "Row", "children": [f"day_{d}" for d in range(DAYS)]}]
    for d in range(DAYS):
        components += [
            {"id": f"day_{d}", "component": "Button", "child": f"day_{d}_label", "variant": "primary" if d == day
             else "default", "action": {"event": {"name": "select_date", "context": {**search, "day": d}}}},
            {"id": f"day_{d}_label", "component": "Text", "text": day_label(d)},
        ]
    return components


def _time_line(show: Show, with_title: bool) -> str:
    """ "19:15", or "19:15 · Pizza Boys ★ 7.8" when the cards mix movies."""
    movie = get_movie(show.movie_id)
    return f"{show.time} · {movie.title} ★ {movie.rating}" if with_title else show.time


def showtimes_surface(shows: list[Show], party_size: int = 2, after: str | None = None,
                      genre: str | None = None) -> list[dict]:
    """Date chips, then one card per show: time, place and price, with a Pick button.

    For one movie the heading names it; for a genre search ("comedy tonight") each card does.
    """
    movie, day = get_movie(shows[0].movie_id), shows[0].day
    search = {"movie": "" if genre else movie.title, "genre": genre or "", "party_size": party_size,
              "after": after or ""}
    components = [
        {"id": "root", "component": "Column",
         "children": ["heading", "subheading", "dates", *[f"show_{i}" for i in range(len(shows))]]},
        text("heading", "/heading"),
        text("subheading", "/subheading", "caption"),
        *_date_chips(search, day),
    ]
    for i, show in enumerate(shows):
        key, path = f"show_{i}", f"/shows/{i}"
        components += [
            {"id": key, "component": "Card", "child": f"{key}_row"},
            {"id": f"{key}_row", "component": "Row", "children": [f"{key}_info", f"{key}_pick"]},
            {"id": f"{key}_info", "component": "Column",
             "children": [f"{key}_time", f"{key}_place", f"{key}_price"]},
            text(f"{key}_time", f"{path}/time"),
            text(f"{key}_place", f"{path}/place", "caption"),
            text(f"{key}_price", f"{path}/price", "caption"),
            {"id": f"{key}_pick_label", "component": "Text", "text": "Pick"},
            {"id": f"{key}_pick", "component": "Button", "child": f"{key}_pick_label", "variant": "primary",
             "action": {"event": {"name": "select_show", "context": {"show_id": show.id}}}},
        ]
    data = {
        "heading": f"{genre.title()} · {day_label(day)}" if genre else f"{movie.title} · {day_label(day)}",
        "subheading": "Earliest first · ★ ratings out of 10" if genre
                      else " · ".join(filter(None, [f"★ {movie.rating}/10", movie.genre, movie.certificate])),
        "shows": [{"time": _time_line(s, with_title=bool(genre)), "place": f"{s.cinema} · {s.screen}",
                   "price": f"₹{s.price} per seat"} for s in shows],
    }
    return surface("showtimes", components, data)
