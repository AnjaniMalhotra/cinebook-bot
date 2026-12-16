"""Movies, shows and seats: CineBook's data.

In a real business this comes from the cinema chain's booking system.
It is kept in memory here so the project runs without any setup.
"""

from __future__ import annotations

import json
import random
from dataclasses import dataclass, replace
from datetime import date, timedelta
from pathlib import Path

ROWS = "ABCDEF"
SEATS_PER_ROW = 8
DAYS = 5  # bookable days: today (day 0) and the next four


@dataclass(frozen=True)
class Movie:
    id: str
    title: str
    certificate: str  # "" when not confirmed
    runtime: str  # "" when not confirmed
    genre: str
    rating: float  # out of 10
    languages: str  # e.g. "Hindi, Tamil"
    tagline: str


@dataclass(frozen=True)
class Show:
    id: str
    movie_id: str
    cinema: str
    screen: str
    time: str  # 24-hour
    price: int  # rupees per seat
    day: int = 0  # 0 = today, 1 = tomorrow, ...


# Movies and the daily schedule live in movies.json (data, not code). The same shows run every day.
_DATA = json.loads((Path(__file__).parent / "movies.json").read_text(encoding="utf-8"))
MOVIES = {m["id"]: Movie(**m) for m in _DATA["movies"]}
SCHEDULE = [Show(*row) for row in _DATA["shows"]]

# One show per schedule entry per day. Today keeps the plain id; "RMN-1915+1" is tomorrow.
SHOWS = {s.id: s for s in (
    replace(show, id=show.id if day == 0 else f"{show.id}+{day}", day=day)
    for day in range(DAYS) for show in SCHEDULE
)}

ALL_SEATS = [f"{row}{n}" for row in ROWS for n in range(1, SEATS_PER_ROW + 1)]


def show_date(day: int) -> date:
    """The calendar date of a show day (0 = today)."""
    return date.today() + timedelta(days=day)


def day_label(day: int) -> str:
    """"Today", "Tomorrow", then e.g. "Fri 4 Dec"."""
    if day < 2:
        return ["Today", "Tomorrow"][day]
    return show_date(day).strftime("%a %-d %b")


def _initial_taken(show_id: str) -> set[str]:
    """Some seats are already sold: more for some shows than others (the same every run and every day)."""
    rng = random.Random(show_id.split("+")[0])
    return set(rng.sample(ALL_SEATS, k=rng.randint(6, 38)))


_taken: dict[str, set[str]] = {show_id: _initial_taken(show_id) for show_id in SHOWS}


def find_shows(movie_id: str, day: int = 0) -> list[Show]:
    """A movie's shows on one day, earliest first."""
    return sorted((s for s in SHOWS.values() if s.movie_id == movie_id and s.day == day), key=lambda s: s.time)


def taken_seats(show_id: str) -> set[str]:
    """A copy of the sold seats, so callers can't change them by accident."""
    return set(_taken[show_id])


def release(show_id: str, seats: list[str]) -> None:
    """Put seats back on sale (a cancelled booking)."""
    _taken[show_id].difference_update(seats)


def reserve(show_id: str, seats: list[str]) -> list[str]:
    """Reserve seats. Returns the ones that were no longer free (nothing is reserved then)."""
    unavailable = [s for s in seats if s in _taken[show_id] or s not in ALL_SEATS]
    if not unavailable:
        _taken[show_id].update(seats)
    return unavailable
