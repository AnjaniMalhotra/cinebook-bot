"""Step 10 · The agent's tools for finding a show and holding seats. (Add-ons and booking: checkout.py.)

Each tool returns a short result for the model AND writes session state.
ag-ui-adk streams every state change to the browser as a STATE_DELTA event.

Shared state keys (the frontend reads the same names):
    a2ui      A2UI messages for the screen on display
    booking   {"movie", "party_size", "time", "place", "seats", "total", "stage", ...}
"""

from __future__ import annotations

from typing import Optional

from google.adk.tools.tool_context import ToolContext

from app import cinema, extras
from app.checkout import extras_surface
from app.seatmap import best_seats, seat_map_surface, seat_sold_update
from app.seats import reserve, taken_seats
from app.ui import showtimes_surface

MAX_CARDS = 8  # a genre search can match many shows: keep the chat short


def _booking(tool_context: ToolContext) -> dict:
    return dict(tool_context.state.get("booking") or {})


def _someone_else_buys(show_id: str) -> str | None:
    """Simulate another customer buying the contested seat while you choose. Returns it if it just sold."""
    return None if reserve(show_id, [cinema.CONTESTED_SEAT]) else cinema.CONTESTED_SEAT


def _screen_shows_it(tool_context: ToolContext) -> None:
    """The screen already shows the result: skip the model's follow-up reply (saves a request)."""
    tool_context.actions.skip_summarization = True


def find_showtimes(movie: str, tool_context: ToolContext, after: Optional[str] = None, party_size: int = 2,
                   day: int = 0, genre: Optional[str] = None) -> dict:
    """Show shows on one day as cards the customer can pick from, with date chips.

    Args:
        movie: The movie title, for example "Ramayana Part 1". Use "" to search by genre instead.
        after: Earliest start time as HH:MM in 24-hour time, for example "19:00".
        party_size: How many seats the customer needs.
        day: 0 for today, 1 for tomorrow, up to 4.
        genre: When the customer has no movie in mind, a genre such as "Comedy" or "Horror".
    """
    picked = cinema.find_movies(movie, genre)
    if not picked:
        return {"error": "No match. Showing: " + ", ".join(f"{m.title} ({m.genre})" for m in cinema.list_movies())}
    if not 0 <= day < cinema.DAYS:
        return {"error": f"Bookings open {cinema.DAYS} days ahead: day must be 0 (today) to {cinema.DAYS - 1}."}
    shows = sorted((s for m in picked for s in cinema.find_shows(m.id, after, day)), key=lambda s: s.time)[:MAX_CARDS]
    if not shows:
        return {"error": f"No shows after {after} on {cinema.day_label(day)}."}
    by_genre = genre if not movie.strip() else None
    tool_context.state["booking"] = {"movie": f"{genre.title()} movies" if by_genre else picked[0].title,
                                     "party_size": party_size, "date": cinema.day_label(day), "stage": "Choose a show"}
    tool_context.state["a2ui"] = showtimes_surface(shows, party_size, after, by_genre)
    titles = {m.id: m.title for m in picked}
    return {"shows": [f"{s.time} {titles[s.movie_id]} at {s.cinema} (₹{s.price})" for s in shows]}


def show_seat_map(show_id: str, tool_context: ToolContext) -> dict:
    """Show the seat map for the show the customer picked.

    Args:
        show_id: The show's id from the Pick button, for example "RMN-1915".
    """
    show = cinema.get_show(show_id)
    if show is None:
        return {"error": f"Unknown show '{show_id}'."}
    booking = _booking(tool_context)
    booking.update(movie=cinema.get_movie(show.movie_id).title, show_id=show.id, price=show.price,
                   date=cinema.day_label(show.day), iso_date=cinema.show_date(show.day).isoformat(),
                   time=show.time, place=f"{show.cinema} · {show.screen}", stage="Choose seats")
    tool_context.state["booking"] = booking
    tool_context.state["a2ui"] = seat_map_surface(show, taken_seats(show.id), booking.get("party_size", 2))
    _screen_shows_it(tool_context)
    return {"shown": show.id}


def hold_seats(show_id: str, seats: list[str], tool_context: ToolContext) -> dict:
    """Hold the seats the customer ticked, then offer snacks and an offer code before payment.

    Args:
        show_id: The show's id, for example "RMN-1915".
        seats: Seat ids the customer ticked, for example ["D3", "D4"].
    """
    show = cinema.get_show(show_id)
    if show is None or not 1 <= len(seats) <= 10:
        return {"error": "Pick between 1 and 10 seats on a valid show."}
    just_sold = _someone_else_buys(show_id)  # someone else was faster (simulated)
    if just_sold:  # live update: grey out that one seat, and tick the next-best seats instead
        suggestion = best_seats(taken_seats(show_id), len(seats))
        tool_context.state["a2ui"] = [*tool_context.state.get("a2ui", []), *seat_sold_update(just_sold, suggestion)]
    unavailable = reserve(show_id, seats)
    if unavailable:
        return {"error": f"{', '.join(unavailable)} was just booked by someone else. The next best seats are "
                         "ticked on the map: ask the customer to check them and tap Hold again."}
    booking = _booking(tool_context)
    booking.update(extras.bill(show.price, len(seats)), seats=sorted(seats), stage="Add snacks")
    tool_context.state["booking"] = booking
    tool_context.state["a2ui"] = extras_surface(booking)
    _screen_shows_it(tool_context)  # the add-ons card asks the next question
    return {"held": sorted(seats), "total": booking["total"]}
