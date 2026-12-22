# CineBook: project context for Claude

## Why this project exists

CineBook is a **teaching project** for an Udemy course, *Agentic AI & FDE Engineering Bootcamp on GCP*,
specifically **Part 10 · Agent UI Layer: AG-UI and A2UI**. Students learn how an AI agent gets a real user
interface, not just a chat box. Every change should make the project **easier to teach and understand**.

The business is made up: a movie-ticket site in Bengaluru with a booking assistant built into its home page.

## What it demonstrates

| Concept | Where | What students should see |
|---|---|---|
| **Google ADK** agent | `app/agent.py` | an `LlmAgent` with tools, instruction and a `before_tool_callback` |
| **AG-UI** (live agent ↔ app connection) | `app/server.py`, `web/assistant.js` | streamed events: text, tool calls, `STATE_DELTA`, browser-side tools |
| **Shared state** | `app/tools.py` → `web/view.js` | tools write `tool_context.state`; the booking panel updates live |
| **Human-in-the-loop** | `confirm_payment` (declared in `web/assistant.js`) + `app/guards.py` | the run pauses for the user; code, not the model, enforces the rule |
| **A2UI** (screens as JSON) | `app/ui.py`, `app/seatmap.py`, `app/checkout.py`, `web/a2ui.js` | flat components + data model, validated with Google's SDK, drawn by the app |
| Two-way binding, one-component updates | seat map, add-ons card | best seats pre-ticked; ticks stay in the browser until **Hold**; a sold seat is replaced by id and the next-best seats ticked; snacks (CheckBox) + offer code (TextField) sent by **Continue to pay** |
| Money decided by code | `app/extras.py` | `bill()` prices seats, snacks and offer codes for both the assistant and the booking pages |

Two ways to book: the booking pages (`web/pages.js`, plain JSON API in `app/booking_api.py`, no model) or the assistant.
Assistant flow: ask for a movie (or a genre) → showtime cards → pick → seat map (best seats ticked) → hold (D5 "just
sold" on first hold, on purpose) → snacks + offer code card → `add_extras` → `confirm_payment` → `book_tickets` → A2UI e-ticket.
My bookings (browser only, `web/bookings.js`) shows in the chat and as a full page (`#/bookings`).

## Rules for changes

- **Python is what students study: keep it simple, modular and readable.** Each `.py` file stays **under 120 lines**.
  Prefer plain functions, clear names and a short docstring explaining *why*. No clever abstractions.
- **Use only the official libraries and their documented APIs:** `google-adk`, `ag-ui-adk`, `ag-ui-protocol`,
  `a2ui-agent-sdk`, `@ag-ui/client`. Check the installed version's API before using something new; these libraries
  change quickly. Versions are pinned in `requirements.txt`.
- **Tools build the A2UI; the model doesn't write it.** Every surface goes through `validate_payload` before sending.
- **A2UI travels in shared state** (`state["a2ui"]`). Don't add custom event types.
- **Save model requests** (Vertex AI bills each one; an API key's free tier allows about 20 per model per day). Use `skip_summarization` when the screen already
  shows the result. Don't add extra LLM calls without a reason.
- Frontend files (`web/`) can be longer, but keep them tidy. Plain ES modules, no build step; `@ag-ui/client` loads
  from a pinned CDN URL. Shared helpers (`$`, `el`, `api`, formatting) live in `web/dom.js`: import them, don't copy them.
- **The branches are a chain:** `notebooks` → `legacy` → `agui-assistant` → `main`, each built on the one
  before. Make a change on the **lowest branch that owns the file**, then merge it upward one step at a time
  (`legacy` merges `notebooks`, `agui-assistant` merges `legacy`, `main` merges `agui-assistant`). Merging,
  not rebasing, keeps them in step without rewriting history.
- **Keep it simple:** for anything that adds complexity (auth, databases, payments, model-written A2UI), ask first.
- **Data lives in SQLite** through `app/db.py` (standard library `sqlite3`, plain SQL). `movies.json` is synced in on
  every start; sold seats and bookings are rows. Chat sessions stay in memory.
- Never commit or print secrets. `.env` (git-ignored) holds the Gemini settings: a Vertex AI project
  or a `GOOGLE_API_KEY`. Never write a real project id, account or key into tracked files.
- Never delete files directly: move them into `_to_delete/` (git-ignored) and ask the owner to approve.

## How to work on it

```bash
source .venv/bin/activate
uvicorn app.server:app --reload          # http://127.0.0.1:8000
cd notebooks && jupyter lab              # notebooks 01–03 + weather_app/
```

- There are no automated tests: after a change, run the manual checks in `commands.md` (section 3). Save model
  requests: check the booking pages and notebooks first, the assistant last.
- If you change `notebooks/`, re-run them from that folder with
  `jupyter nbconvert --to notebook --execute --inplace <name>.ipynb`. They call Gemini on Vertex AI for real (about 4
  requests each for 01 and 03), so re-run only the notebook you changed. Diagrams: edit `notebooks/diagrams/*.mmd`, then
  render the `.svg` next to it (Mermaid CLI with `htmlLabels: false`, so the SVG shows everywhere).
- After changing the UI: check it in the browser (light and dark theme, phone width) and in the AG-UI event log.
- Keep the docs in step: `README.md`, `commands.md`, and `docs/`: `README.md` (the index), `01-architecture.md`,
  `02-agui.md`, `03-a2ui.md`, `04-deploy.md`, `05-troubleshooting.md`, `06-course-map.md`. The numbers are the
  reading order: a new doc gets the next number and a row in `docs/README.md`. The logs and JSON in `02-agui.md`/`03-a2ui.md` are real: if a
  tool's output or the event stream changes, record them again rather than editing by hand.

## Map of the code

```
app/db.py         SQLite (cinebook.db): tables, sync() from movies.json on every start, reset
app/cinema.py     movies and shows (the catalogue), read from the database; movie search for the tools
app/seats.py      sold seats by real date; reserve() (the database refuses a double sale)
app/movies.json   19 movies + daily shows at 6 cinemas (edit, then restart or `python -m app.db sync`)
app/extras.py     snack combos, offer codes (FIRSTSHOW, SNACKS20, GROUP4), bill()
app/ui.py         A2UI: shared helpers, showtimes (one movie or a genre)
app/seatmap.py    A2UI: seat map, best_seats, seat_sold_update
app/tools.py      find_showtimes, show_seat_map, hold_seats
app/checkout.py   add_extras, book_tickets + A2UI add-ons card and ticket
app/guards.py     blocks book_tickets until confirm_payment is approved
app/agent.py      LlmAgent, instruction, AGUIToolset (for the browser tool)
app/booking_api.py  booking pages' JSON API: movies, shows, seats, extras, quote, book, cancel
app/bookings.py   confirmed bookings (reference -> show, date, seats); cancel frees the seats
app/server.py     FastAPI: POST /agent (AG-UI), the booking API router, static site
web/              index.html, dom.js (shared helpers), home.js, pages.js (booking pages), bookings.js,
                  assistant.js, view.js, a2ui.js, breakdown.js, styles.css, assistant.css
web/posters/      optional <movie id>.jpg posters · web/snacks/: optional <snack id>.jpg photos
notebooks/        01 AG-UI and 02 A2UI basics (standalone), 03 builds the weather app; helpers.py, diagrams/,
                  weather_app/ (the same app as files: forecast, card, agent, server, index.html)
docs/             README (start here), 00-notebooks, 01-architecture, 02-agui, 03-a2ui (real logs + JSON), 04-deploy,
                  05-troubleshooting, 06-course-map: numbered in reading order
presentation/     the AG-UI & A2UI slides (static HTML, GitHub Pages)
assignment/       students' hands-on: ClaimDesk expense-claim assistant (problem statement, data; no solution)
commands.md       every command to run, test and deploy
```

## Course context

Part 10 lectures this project serves: AG-UI Fundamentals · Connect an ADK agent to a frontend with AG-UI ·
Shared state, frontend actions and human-in-the-loop · A2UI Fundamentals · Generative UI with A2UI over AG-UI ·
Design decision: chat vs generative UI vs MCP Apps · Mini project: interactive agent app on Cloud Run.
See `docs/06-course-map.md`.
