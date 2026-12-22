# 🎬 CineBook

A movie-ticket website for made-up Bengaluru cinemas: 19 films, 6 cinemas, five days of shows.
Pick a movie, a date and a showtime, choose your seats, add snacks and an offer code, pay, and download your ticket.

This is the **existing booking system**: a plain website with a small JSON API, and no AI. It is the "before"
picture for a course on agent user interfaces.

## Branches

Each branch is built on top of the one before it, so they always stay in step.

| Branch | Built on | What it adds |
|---|---|---|
| `notebooks` |  | the AG-UI and A2UI basics notebooks and the weather-app mini project |
| **`legacy`** | `notebooks` | CineBook, a movie-ticket website with no AI: the "before" picture (**this branch**) |
| `agui-assistant` | `legacy` | CineBook's AI booking assistant (Google ADK + AG-UI + A2UI) and its docs |
| `main` | `agui-assistant` | the presentation and the hands-on assignment: everything |

## Quick start

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.server:app --reload     # http://127.0.0.1:8000
```

Needs Python 3.12 or newer. No API keys and no database server: the data lives in a small SQLite file,
`cinebook.db`, created the first time the server starts. Every command (manual checks, notebooks, Cloud Run) is in [commands.md](commands.md).

**The notebooks** (from the `notebooks` branch) are here too: AG-UI and A2UI basics, then a weather app built
from scratch. They call Gemini on Vertex AI; the guide is [docs/00-notebooks.md](docs/00-notebooks.md).

## Data

| What | Where | Survives a restart? |
|---|---|---|
| Movies and the daily schedule | `app/movies.json`, copied into the database on every start | yes |
| Seats customers buy, and bookings | `cinebook.db` (tables `sold_seats`, `bookings`) | yes |
| My bookings list | each visitor's browser (localStorage) | yes, per browser |

**Add a movie:** add it and its shows to `app/movies.json`, then restart the server or run `python -m app.db sync`.
The site shows it straight away; sold seats and bookings are never touched by a sync.
**A fresh cinema** (every customer's seats and bookings removed): `python -m app.db reset`.

## How a booking works

| Page | Route | What happens |
|---|---|---|
| Home | `#top` | Featured banner, "Now showing" with genre filters and search |
| Movie | `#/movie/<id>` | Details, formats, cinemas, "Book tickets" |
| Showtimes | `#/movie/<id>/shows/<day>` | Date strip (today + 4 days), every cinema's times; started, filling fast and housefull shows are marked |
| Seats | `#/show/<show id>` | "How many seats?", then the seat map; picking one seat too many swaps out the first |
| Checkout | `#/checkout` | Snack combos, offer codes, the bill (asked from the server on every change), pay |
| Confirmed | (after paying) | The ticket, a PNG download, a link to My bookings |
| My bookings | `#/bookings` | Upcoming, past and cancelled bookings, kept in this browser; cancelling frees the seats |

The browser never works out money: every change at checkout calls `POST /api/quote`, and `POST /api/book`
prices the order again before it reserves the seats.

## The API

```
GET  /api/movies                    now showing, with ratings and the lowest ticket price
GET  /api/movies/{id}/shows?day=0   one movie's shows on a day (0 = today … 4), with free seats
GET  /api/shows/{id}                one show: date, price, fee, seat layout, sold seats
GET  /api/extras                    snack combos and offer codes
POST /api/quote                     the bill for {show_id, seats, snacks, offer_code}
POST /api/book                      book it: 409 if a seat was just sold
POST /api/bookings/{ref}/cancel     cancel a booking: its seats go back on sale
GET  /healthz                       health check
```

Offer codes: `FIRSTSHOW` (₹100 off), `SNACKS20` (20% off snacks, needs a snack), `GROUP4` (₹50 off each ticket for 4+).
A ₹30 convenience fee applies per booking; GST is included in prices.

## Project layout

```
app/
  server.py       FastAPI: the API router, /healthz, the website
  booking_api.py  the JSON routes above
  db.py           the SQLite database: tables, sync from movies.json, reset
  cinema.py       movies and shows (the catalogue), read from the database
  seats.py        which seats are sold, and reserving them (never the same seat twice)
  bookings.py     confirmed bookings, so a cancellation can free its seats
  extras.py       snack combos, offer codes and bill()
  movies.json     the movies and the daily schedule (edit freely, then sync)
web/
  index.html      the page shell, header, home sections, "How many seats?" dialog
  home.js         home page: banner, genre filters, search, theme switch, posters
  pages.js        the booking pages and the hash router
  bookings.js     My bookings (localStorage), cancel, ticket download
  dom.js          small shared helpers: elements, formatting, API calls
  styles.css      light and dark themes, every page's layout
  posters/        optional poster images (see posters/README.md)
  snacks/         optional snack combo photos (see snacks/README.md)
notebooks/        AG-UI and A2UI basics, then the weather app (see docs/00-notebooks.md)
docs/00-notebooks.md   the guide to the notebooks
commands.md       every command to set up, run, test and deploy
```

## Images

The site works without any image files: each poster is drawn from the movie's initials on its genre's colours. To use real artwork, add
`web/posters/<movie id>.jpg` (portrait, about 2:3) and `web/snacks/<snack id>.jpg` (landscape, about 16:9). The
READMEs in those folders list every file name. Use images you have the right to use.

## Deploy to Cloud Run

```bash
gcloud run deploy cinebook --source . --region asia-south1 --allow-unauthenticated
```

Cloud Run builds the `Dockerfile` (no local Docker needed): one container serves the site and the API on `$PORT`.
There the database file lives in `/tmp`, so it starts fresh with each new instance and isn't shared between instances:
keep a single instance (`--max-instances 1`) for the demo. A real system would use a managed database (Cloud SQL or Firestore).

## Demo limits

- Payments are not real. Locally, seats and bookings are kept until `python -m app.db reset`; on Cloud Run, until the instance restarts.
- My bookings is remembered per browser (there are no accounts). Cancelling frees the seats on the server.
- Movies, cinemas, ratings, shows and prices are made up.
