"""The booking site's JSON API, end to end: browse, pick a show, get a quote, book."""

import importlib

import pytest
from fastapi.testclient import TestClient

from app import cinema
from app.server import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def fresh_seats():
    importlib.reload(cinema)  # every test starts with the same sold seats


def test_movies_and_shows():
    movies = client.get("/api/movies").json()
    assert len(movies) == 19 and {"rating", "from_price"} <= movies[0].keys()

    tomorrow = client.get("/api/movies/ramayana/shows?day=1").json()
    assert tomorrow["days"][:2] == ["Today", "Tomorrow"]
    assert all(s["day"] == 1 and s["id"].endswith("+1") for s in tomorrow["shows"])
    assert client.get("/api/movies/nope/shows").status_code == 404


def test_a_show_has_its_seats_and_date():
    show = client.get("/api/shows/RMN-1530+1").json()
    assert show["date"] == "Tomorrow" and show["iso_date"] == cinema.show_date(1).isoformat()
    assert show["rows"] == "ABCDEF" and show["per_row"] == 8 and show["fee"] == 30
    assert set(show["taken"]) == cinema.taken_seats("RMN-1530+1")


def test_quote_uses_the_server_bill():
    order = {"show_id": "RMN-1530", "seats": ["A1"], "snacks": ["nachos_combo"], "offer_code": "snacks20"}
    assert client.post("/api/quote", json=order).json()["total"] == 240 + 290 + 30 - 58
    bad = client.post("/api/quote", json={**order, "offer_code": "NOPE"})
    assert bad.status_code == 400 and bad.json()["detail"] == "NOPE isn't a valid offer code."


def test_a_seat_can_be_booked_once():
    free = sorted(set(cinema.ALL_SEATS) - cinema.taken_seats("RMN-1530"))[:2]
    order = {"show_id": "RMN-1530", "seats": free}
    booked = client.post("/api/book", json=order)
    assert booked.status_code == 200 and booked.json()["reference"].startswith("CB-")
    assert set(free) <= set(client.get("/api/shows/RMN-1530").json()["taken"])
    assert client.post("/api/book", json=order).status_code == 409


def test_health_and_website():
    assert client.get("/healthz").json() == {"status": "ok"}
    assert "CineBook" in client.get("/").text
