# 🎬 CineBook

A movie-ticket website for made-up Bengaluru cinemas: 19 films, 6 cinemas, five days of shows.
Pick a movie, a date and a showtime, choose your seats, add snacks and an offer code, pay, and download your ticket.

This is the **existing booking system**: a plain website with a small JSON API, and no AI. It is the "before"
picture for a course on agent user interfaces.

## Branches

| Branch | What it has |
|---|---|
| `legacy` | The booking site with no AI (this README), plus the [presentation](presentation/) on AG-UI and A2UI |
| `agui-assistant` | Everything in `legacy`, plus an AI booking assistant (Google ADK + AG-UI + A2UI), teaching notebooks and a hands-on assignment |
| `main` | The same as `agui-assistant`: the finished project |

## Quick start

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.server:app --reload     # http://127.0.0.1:8000
```

Needs Python 3.12 or newer. No API keys or database: movies come from `app/movies.json` and sold seats are kept
in memory. Every command (manual checks, presentation, Cloud Run) is in [commands.md](commands.md).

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
  bookings.py     confirmed bookings, so a cancellation can free its seats
  cinema.py       movies, shows and seats (in memory)
  extras.py       snack combos, offer codes and bill()
  movies.json     the movies and the daily schedule (edit freely)
web/
  index.html      the page shell, header, home sections, "How many seats?" dialog
  home.js         home page: banner, genre filters, search, theme switch, posters
  pages.js        the booking pages and the hash router
  bookings.js     My bookings (localStorage), cancel, ticket download
  dom.js          small shared helpers: elements, formatting, API calls
  styles.css      light and dark themes, every page's layout
  posters/        optional poster images (see posters/README.md)
  snacks/         optional snack combo photos (see snacks/README.md)
presentation/     the AG-UI & A2UI slides (static; see presentation/README.md)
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

Cloud Run builds the `Dockerfile` (no local Docker needed): one container serves the site and the API on `$PORT`. Seats live in memory, so keep a single
instance (`--max-instances 1`) for the demo; a real system would use a database.

## Demo limits

- Seats reset when the server restarts. Payments are not real.
- My bookings is remembered per browser (there are no accounts). Cancelling frees the seats on the server.
- Movies, cinemas, ratings, shows and prices are made up.
