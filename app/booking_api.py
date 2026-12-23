"""Step 6 · The booking pages' JSON API: plain JSON, no agent, no model requests.

    GET  /api/movies                    now showing, for the home page
    GET  /api/movies/{id}/shows?day=0   one movie's shows on a day, with free seats
    GET  /api/shows/{id}                one show and its sold seats
    GET  /api/extras                    snack combos and offer codes
    POST /api/quote                     the bill for seats + snacks + offer code
    POST /api/book                      book it
    POST /api/bookings/{ref}/cancel     cancel it: its seats go back on sale

Movies, shows and seats come from the database (app/cinema.py, app/seats.py), and every
price from extras.bill(): the browser only shows what the server works out. The assistant's
tools use the same database and the same bill(), so a seat booked here is sold in its seat map too.
"""

from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app import bookings, cinema, extras, seats

router = APIRouter(prefix="/api")


class Order(BaseModel):
    """What the checkout page sends: which show, which seats, and any add-ons."""
    show_id: str
    seats: list[str]
    snacks: list[str] = []
    offer_code: str = ""


@router.get("/movies")
def movies() -> list[dict]:
    prices = cinema.from_prices()
    return [{**asdict(m), "from_price": prices[m.id]} for m in cinema.list_movies() if m.id in prices]


@router.get("/movies/{movie_id}/shows")
def movie_shows(movie_id: str, day: int = 0) -> dict:
    movie = cinema.get_movie(movie_id)
    if not movie or not 0 <= day < cinema.DAYS:
        raise HTTPException(404, "No such movie or day")
    shows = cinema.find_shows(movie_id, day=day)
    free = {s.id: len(cinema.ALL_SEATS) - len(seats.taken_seats(s.id)) for s in shows}
    return {"movie": asdict(movie), "days": [cinema.day_label(d) for d in range(cinema.DAYS)],
            "shows": [{**asdict(s), "free": free[s.id]} for s in shows]}


@router.get("/shows/{show_id}")
def show(show_id: str) -> dict:
    s = cinema.get_show(show_id)
    if not s:
        raise HTTPException(404, "No such show")
    return {**asdict(s), "movie": cinema.get_movie(s.movie_id).title, "date": cinema.day_label(s.day),
            "iso_date": cinema.show_date(s.day).isoformat(), "fee": extras.BOOKING_FEE,
            "rows": cinema.ROWS, "per_row": cinema.SEATS_PER_ROW, "taken": sorted(seats.taken_seats(show_id))}


@router.get("/extras")
def add_ons() -> dict:
    return {"snacks": [{"id": key, **s._asdict()} for key, s in extras.SNACKS.items()], "offers": extras.OFFERS}


def _bill(order: Order) -> dict:
    show = cinema.get_show(order.show_id)
    if not show or not 1 <= len(order.seats) <= 10:
        raise HTTPException(400, "Pick between 1 and 10 seats on a valid show")
    try:
        return extras.bill(show.price, len(order.seats), order.snacks, order.offer_code)
    except ValueError as problem:  # an unknown snack, or an offer code that doesn't apply
        raise HTTPException(400, str(problem)) from None


@router.post("/quote")
def quote(order: Order) -> dict:
    return _bill(order)


@router.post("/book")
def book(order: Order) -> dict:
    bill = _bill(order)
    unavailable = seats.reserve(order.show_id, order.seats)
    if unavailable:
        raise HTTPException(409, f"{', '.join(unavailable)} just sold. Please pick again.")
    return {**bill, "reference": bookings.confirm(order.show_id, order.seats)}


@router.post("/bookings/{reference}/cancel")
def cancel_booking(reference: str) -> dict:
    return {"released": bookings.cancel(reference)}
