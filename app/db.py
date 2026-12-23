"""Step 1 · CineBook's database: one SQLite file, created on first use (no server, no setup).

movies.json is the catalogue, like the feed a cinema chain sends. sync() copies it into the
database on every start: new movies and shows are added, changed ones updated, and ones no
longer in the file removed. Sold seats and bookings are never touched by a sync.

    python -m app.db sync     after editing movies.json, without restarting the server
    python -m app.db reset    a fresh cinema: every customer's seats and bookings removed
"""

from __future__ import annotations

import json
import os
import sqlite3
import sys
from contextlib import contextmanager
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("CINEBOOK_DB", APP_DIR.parent / "cinebook.db"))  # Cloud Run: /tmp (see Dockerfile)

SCHEMA = """
CREATE TABLE IF NOT EXISTS movies (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, certificate TEXT, runtime TEXT,
    genre TEXT, rating REAL, languages TEXT, tagline TEXT);
CREATE TABLE IF NOT EXISTS shows (          -- the daily schedule: the same shows run every day
    id TEXT PRIMARY KEY, movie_id TEXT NOT NULL, cinema TEXT, screen TEXT, time TEXT, price INTEGER);
CREATE TABLE IF NOT EXISTS sold_seats (     -- one row per seat a customer bought
    show_id TEXT, show_date TEXT, seat TEXT, reference TEXT,
    PRIMARY KEY (show_id, show_date, seat)); -- the database itself refuses to sell a seat twice
CREATE TABLE IF NOT EXISTS bookings (
    reference TEXT PRIMARY KEY, show_id TEXT NOT NULL, show_date TEXT NOT NULL, seats TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'booked', booked_at TEXT DEFAULT CURRENT_TIMESTAMP);
"""


@contextmanager
def connect():
    """A connection for one piece of work: committed at the end, rolled back on any error, then closed."""
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row  # rows behave like dicts: row["title"]
    try:
        with con:
            yield con
    finally:
        con.close()


def sync() -> None:
    """Create the tables if needed and make the catalogue match movies.json."""
    data = json.loads((APP_DIR / "movies.json").read_text(encoding="utf-8"))
    movies = [(m["id"], m["title"], m["certificate"], m["runtime"], m["genre"], m["rating"], m["languages"], m["tagline"])
              for m in data["movies"]]
    with connect() as con:
        con.executescript(SCHEMA)
        con.executemany("""INSERT INTO movies VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET
            title=excluded.title, certificate=excluded.certificate, runtime=excluded.runtime, genre=excluded.genre,
            rating=excluded.rating, languages=excluded.languages, tagline=excluded.tagline""", movies)
        con.executemany("""INSERT INTO shows VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET
            movie_id=excluded.movie_id, cinema=excluded.cinema, screen=excluded.screen,
            time=excluded.time, price=excluded.price""", data["shows"])
        _remove_missing(con, "shows", [row[0] for row in data["shows"]])
        _remove_missing(con, "movies", [m[0] for m in movies])


def _remove_missing(con: sqlite3.Connection, table: str, keep: list[str]) -> None:
    """Delete catalogue rows that are no longer in movies.json."""
    con.execute(f"DELETE FROM {table} WHERE id NOT IN ({', '.join('?' * len(keep))})", keep)


def reset() -> None:
    """Remove every customer's seats and bookings. The catalogue stays."""
    with connect() as con:
        con.execute("DELETE FROM sold_seats")
        con.execute("DELETE FROM bookings")


if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else ""
    if command not in ("sync", "reset"):
        sys.exit("Usage: python -m app.db sync | reset")
    sync()  # always: the tables must exist before a reset
    if command == "reset":
        reset()
    print(f"{command}: done ({DB_PATH})")
