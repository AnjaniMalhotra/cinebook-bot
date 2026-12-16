"""The booking site's JSON API.

    GET  /api/movies                    now showing, for the home page
    GET  /api/movies/{id}/shows?day=0   one movie's shows on a day, with free seats
    GET  /api/shows/{id}                one show and its sold seats
    GET  /api/extras                    snack combos and offer codes
    POST /api/quote                     the bill for seats + snacks + offer code
    POST /api/book                      book it
    POST /api/bookings/{ref}/cancel     cancel it: its seats go back on sale

Seats come from app/cinema.py and every price from extras.bill(): the browser
only shows what the server works out.
"""

from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app import bookings, cinema, extras
from app.cinema import MOVIES, SHOWS

router = APIRouter(prefix="/api")


class Order(BaseModel):
    """What the checkout page sends: which show, which seats, and any add-ons."""
    show_id: str
    seats: list[str]
    snacks: list[str] = []
    offer_code: str = ""


@router.get("/movies")
def movies() -> list[dict]:
    return [{**asdict(m), "from_price": min(s.price for s in SHOWS.values() if s.movie_id == m.id)}
            for m in MOVIES.values()]


@router.get("/movies/{movie_id}/shows")
def movie_shows(movie_id: str, day: int = 0) -> dict:
    if movie_id not in MOVIES or not 0 <= day < cinema.DAYS:
        raise HTTPException(404, "No such movie or day")
    shows = cinema.find_shows(movie_id, day=day)
    free = {s.id: len(cinema.ALL_SEATS) - len(cinema.taken_seats(s.id)) for s in shows}
    return {"movie": asdict(MOVIES[movie_id]), "days": [cinema.day_label(d) for d in range(cinema.DAYS)],
            "shows": [{**asdict(s), "free": free[s.id]} for s in shows]}


@router.get("/shows/{show_id}")
def show(show_id: str) -> dict:
    if show_id not in SHOWS:
        raise HTTPException(404, "No such show")
    s = SHOWS[show_id]
    return {**asdict(s), "movie": MOVIES[s.movie_id].title, "date": cinema.day_label(s.day),
            "iso_date": cinema.show_date(s.day).isoformat(), "fee": extras.BOOKING_FEE,
            "rows": cinema.ROWS, "per_row": cinema.SEATS_PER_ROW, "taken": sorted(cinema.taken_seats(show_id))}


@router.get("/extras")
def add_ons() -> dict:
    return {"snacks": [{"id": key, **s._asdict()} for key, s in extras.SNACKS.items()], "offers": extras.OFFERS}


def _bill(order: Order) -> dict:
    if order.show_id not in SHOWS or not 1 <= len(order.seats) <= 10:
        raise HTTPException(400, "Pick between 1 and 10 seats on a valid show")
    try:
        return extras.bill(SHOWS[order.show_id].price, len(order.seats), order.snacks, order.offer_code)
    except ValueError as problem:  # an unknown snack, or an offer code that doesn't apply
        raise HTTPException(400, str(problem)) from None


@router.post("/quote")
def quote(order: Order) -> dict:
    return _bill(order)


@router.post("/book")
def book(order: Order) -> dict:
    bill = _bill(order)
    unavailable = cinema.reserve(order.show_id, order.seats)
    if unavailable:
        raise HTTPException(409, f"{', '.join(unavailable)} just sold. Please pick again.")
    return {**bill, "reference": bookings.confirm(order.show_id, order.seats)}


@router.post("/bookings/{reference}/cancel")
def cancel_booking(reference: str) -> dict:
    return {"released": bookings.cancel(reference)}
