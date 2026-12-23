"""Step 2 · Movies and shows: CineBook's catalogue, read from the database (app/db.py).

The catalogue comes from movies.json (see db.sync). Which seats are sold is in app/seats.py.
In a real business the catalogue would come from the cinema chain's systems.
"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from datetime import date, timedelta

from app import db

ROWS = "ABCDEF"
SEATS_PER_ROW = 8
CONTESTED_SEAT = "D5"  # an aisle seat another customer buys while you choose (see tools.hold_seats)
DAYS = 5  # bookable days: today (day 0) and the next four
ALL_SEATS = [f"{row}{n}" for row in ROWS for n in range(1, SEATS_PER_ROW + 1)]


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
    id: str  # "RMN-1915" today, "RMN-1915+1" tomorrow
    movie_id: str
    cinema: str
    screen: str
    time: str  # 24-hour
    price: int  # rupees per seat
    day: int = 0  # 0 = today, 1 = tomorrow, ...


db.sync()  # the database exists and holds the latest movies.json before anything reads it


def show_date(day: int) -> date:
    """The calendar date of a show day (0 = today)."""
    return date.today() + timedelta(days=day)


def day_label(day: int) -> str:
    """"Today", "Tomorrow", then e.g. "Fri 4 Dec"."""
    if day < 2:
        return ["Today", "Tomorrow"][day]
    when = show_date(day)
    return f"{when:%a} {when.day} {when:%b}"  # not "%-d": Windows doesn't support it


def slot(show_id: str) -> tuple[str, str]:
    """"RMN-1915+1" -> ("RMN-1915", tomorrow's date). Seats are stored by real date, so they never shift at midnight."""
    base, _, day = show_id.partition("+")
    return base, show_date(int(day or 0)).isoformat()


def list_movies() -> list[Movie]:
    with db.connect() as con:
        return [Movie(**row) for row in con.execute("SELECT * FROM movies ORDER BY rowid")]


def get_movie(movie_id: str) -> Movie | None:
    with db.connect() as con:
        row = con.execute("SELECT * FROM movies WHERE id = ?", (movie_id,)).fetchone()
    return Movie(**row) if row else None


def from_prices() -> dict[str, int]:
    """Each movie's cheapest seat, for "from ₹…" on the home page."""
    with db.connect() as con:
        return dict(con.execute("SELECT movie_id, MIN(price) FROM shows GROUP BY movie_id").fetchall())


def _show(row: sqlite3.Row, day: int) -> Show:
    return Show(**{**dict(row), "id": row["id"] if day == 0 else f"{row['id']}+{day}", "day": day})


def get_show(show_id: str) -> Show | None:
    base, _, day = show_id.partition("+")
    if not (day or "0").isdigit() or int(day or 0) >= DAYS:
        return None
    with db.connect() as con:
        row = con.execute("SELECT * FROM shows WHERE id = ?", (base,)).fetchone()
    return _show(row, int(day or 0)) if row else None


def find_movie(name: str) -> Movie | None:
    """Match a movie by id or by (part of) its title."""
    key = name.strip().lower()
    return get_movie(key) or next((m for m in list_movies() if key in m.title.lower()), None)


def find_movies(name: str = "", genre: str | None = None) -> list[Movie]:
    """One movie by name or, when no name is given, every movie in a genre ("comedy", "Horror"...)."""
    if name.strip():
        return [m for m in [find_movie(name)] if m]
    return [m for m in list_movies() if genre and m.genre.lower() == genre.strip().lower()]


def find_shows(movie_id: str, after: str | None = None, day: int = 0) -> list[Show]:
    """A movie's shows on one day, earliest first; optionally only those starting at or after HH:MM."""
    with db.connect() as con:
        rows = con.execute("SELECT * FROM shows WHERE movie_id = ? AND time >= ? ORDER BY time",
                           (movie_id, after or "00:00")).fetchall()
    return [_show(row, day) for row in rows]

