# CineBook (booking site): project context for Claude

## What this branch is

`legacy` is CineBook's **existing booking system**: a movie-ticket website for made-up Bengaluru cinemas, with a
small FastAPI JSON API and no AI. It's the "before" picture for a course on agent UIs: the `agui-assistant`
branch adds a booking assistant (Google ADK + AG-UI + A2UI) on top of it, and `main` is a copy of `agui-assistant`.
Keep this branch free of any agent code. Shared files (booking pages, API, styles, presentation) change here
first; then `agui-assistant` is rebased on `legacy` and `main` is moved to match it.

## Rules for changes

- Keep it simple and readable: plain functions, clear names, a short docstring saying *why*. Each `.py` file under 120 lines.
- The server decides money: `extras.bill()` prices every quote and booking; the browser only shows it.
- Frontend: plain ES modules, no build step, no framework. Shared helpers live in `web/dom.js`.
- Data lives in SQLite through `app/db.py` (standard library `sqlite3`, plain SQL). Ask first before anything heavier
  (auth, a database server, real payments).
- Keep `README.md` in step with the code.

## How to work on it

```bash
source .venv/bin/activate
uvicorn app.server:app --reload     # http://127.0.0.1:8000
```

There are no automated tests: after a change, run the manual checks in `commands.md` (section 3).
After changing the UI, check it in the browser (light and dark theme, phone width).

## Map of the code

```
app/server.py       FastAPI app: API router, /healthz, static site
app/booking_api.py  JSON routes: movies, shows, seats, extras, quote, book, cancel
app/db.py           SQLite (cinebook.db): tables, sync() from movies.json on every start, reset
app/bookings.py     confirmed bookings (reference -> show, date, seats), cancel frees the seats
app/cinema.py       movies and shows (the catalogue), read from the database
app/seats.py        sold seats by real date; reserve() (the database refuses a double sale)
app/extras.py       snack combos, offer codes, bill()
app/movies.json     19 movies + daily shows at 6 cinemas (edit, then restart or `python -m app.db sync`)
web/                index.html, home.js, pages.js, bookings.js, dom.js, styles.css
web/posters/        optional <movie id>.jpg posters · web/snacks/: optional <snack id>.jpg photos
presentation/       the AG-UI & A2UI slides (static HTML, GitHub Pages)
commands.md         every command to run, test and deploy
```

`_to_delete/` (git-ignored) holds files waiting for the owner's approval before they are deleted. Never delete
files directly: move them there and ask.
