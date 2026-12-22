# 🎬 CineBook

A movie-ticket website for made-up Bengaluru cinemas: 19 films, 6 cinemas, five days of shows. It has **two ways
to book**: click through the booking pages yourself, or ask the **booking assistant** docked beside them.

Ask *"2 tickets for Ramayana tonight after 7 pm"*. Showtime cards with date chips appear in the chat, then a seat
map, a snacks-and-offers card, a payment confirmation and an e-ticket. Everything happens on the page.

**▶ Live presentation (AG-UI & A2UI): https://anjanimalhotra.github.io/cinebook-bot/presentation/**

| Piece | What it does here | From |
|---|---|---|
| **Google ADK** | the agent: understands the request and calls tools | Google |
| **AG-UI** | the live connection: streams text, tool progress and state; carries clicks back | AG-UI project (CopilotKit) |
| **A2UI** | the screens: showtimes, seat map, add-ons and ticket, described as validated JSON | Google |

![flow](docs/flow.svg)

## Branches

Each branch is built on top of the one before it, so they always stay in step.

| Branch | Built on | What it adds |
|---|---|---|
| `notebooks` |  | the AG-UI and A2UI basics notebooks and the weather-app mini project |
| `legacy` | `notebooks` | CineBook, a movie-ticket website with no AI: the "before" picture |
| `agui-assistant` | `legacy` | CineBook's AI booking assistant (Google ADK + AG-UI + A2UI) and its docs |
| **`main`** | `agui-assistant` | the presentation and the hands-on assignment: everything (**this branch**) |

---

## Quick start

You need **Python 3.12+** and Gemini: either on **Vertex AI** in your Google Cloud project, or a free **API key**
from https://aistudio.google.com/apikey. [commands.md](commands.md) (section 1) shows both.

```bash
git clone <your-repo-url> cinebook-bot && cd cinebook-bot
git switch agui-assistant
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # then set up Gemini: Vertex AI project or API key
uvicorn app.server:app --reload
```

Open **http://127.0.0.1:8000**. Every other command (manual checks, notebooks, weather app, presentation, Cloud Run)
is in **[commands.md](commands.md)**.

## Data

There's no database server: the data lives in a small SQLite file, `cinebook.db`, created the first time the server starts.

| What | Where | Survives a restart? |
|---|---|---|
| Movies and the daily schedule | `app/movies.json`, copied into the database on every start | yes |
| Seats customers buy, and bookings | `cinebook.db` (tables `sold_seats`, `bookings`) | yes |
| My bookings list | each visitor's browser (localStorage) | yes, per browser |
| Assistant chat sessions | server memory (ADK's in-memory session service) | no |

**Add a movie:** add it and its shows to `app/movies.json`, then restart the server or run `python -m app.db sync`.
The site and the assistant know it straight away; sold seats and bookings are never touched by a sync.
**A fresh cinema** before a demo (every customer's seats and bookings removed, so the "D5 just sold" moment happens
again): `python -m app.db reset`.

### Book it yourself (no AI)

Click a poster → **Book tickets** → pick a date and a showtime → "How many seats?" → choose seats → **Pay** → add
snacks and an offer code → **Confirm and pay**. These pages (`web/pages.js`) call plain JSON routes in
`app/booking_api.py` and share seats with the assistant: seats you book here show as sold in the assistant's seat map.

### Book with the assistant (the AG-UI + A2UI demo)

Type in the chat, tap a suggestion, or press **✨ Book with the assistant** on a movie page. Then:

1. Tap a date chip to see another day (optional), then tap **Pick** on a show. **⤢ Expand seat map** gives a bigger view.
2. The best seats together are already ticked (D4 and D5 for two people). Tap **Hold seats**. Someone else buys D5
   at that moment (on purpose, to show a live update): it greys out and D3 + D4 get ticked instead. Tap **Hold seats** again.
3. A card for snacks and an offer code appears. Tick a combo, try `FIRSTSHOW`, `SNACKS20` or `GROUP4`, open
   **View price breakdown**, then **Continue to pay** and **Pay now**.
4. Your e-ticket appears, with **Download ticket**.

You can also ask by genre: *"a comedy tonight after 7"* shows comedy shows from several movies.

- After **Hold seats**, a 1-hour hold timer runs.
- **🎟 My bookings** (or typing *"my bookings"* / *"cancel my booking"*) lists on-hold, upcoming and cancelled bookings.
  It doesn't use the model; cancelling a booking puts its seats back on sale.
- **Under the hood · AG-UI events** (bottom of the chat) shows every event as it arrives, colour-coded by type.
- The chat is open when the site loads on a computer: **–** minimises it, **↺** clears it. ☾/☀ switches the theme.

> **Requests:** a full booking uses about 9 model requests (one per tool call or reply; see [docs/02-agui.md](docs/02-agui.md)). On Vertex AI they're billed to your project; with a
> free API key, the free tier limits requests per model per day.
> If the limit is reached, the page says so; wait for the reset or set another `GEMINI_MODEL` in `.env`.

---

## Project layout

```
cinebook-bot/
├── app/                   the backend (Python): what students study
│   ├── db.py              the SQLite database (cinebook.db): tables, sync from movies.json, reset
│   ├── cinema.py          movies and shows (the catalogue), read from the database
│   ├── seats.py           which seats are sold, and reserving them (never the same seat twice)
│   ├── movies.json        19 movies and their daily shows at 6 cinemas (edit, then sync)
│   ├── extras.py          snack combos, offer codes and bill() (business rules, no AI)
│   ├── booking_api.py     the booking pages' JSON API (shows, seats, quote, book, cancel)
│   ├── bookings.py        confirmed bookings, so a cancellation can free its seats
│   ├── ui.py              A2UI helpers and the showtimes screen
│   ├── seatmap.py         A2UI seat map: best seats pre-ticked, the one-seat "just sold" update
│   ├── tools.py           the agent's tools to find shows and hold seats; they write shared state
│   ├── checkout.py        after the hold: snacks + offer code card, add_extras, book_tickets, e-ticket
│   ├── guards.py          no booking until the customer confirms payment
│   ├── agent.py           the ADK agent and its instruction
│   └── server.py          AG-UI endpoint + booking API + the website
├── web/                   the website (plain ES modules, no build step)
│   ├── index.html         the page: header, home sections, the assistant dock, dialogs
│   ├── dom.js             small shared helpers: elements, formatting, API calls
│   ├── home.js            home page: banner, "Now showing", filters, search, chat open/close, theme
│   ├── pages.js           booking pages: movie → showtimes → seats → checkout, My bookings
│   ├── bookings.js        My bookings, cancel, hold timer, ticket download (browser only)
│   ├── assistant.js       AG-UI client: runs, events, payment confirmation
│   ├── view.js            draws the chat, booking panel and payment card
│   ├── a2ui.js            A2UI renderer (showtimes, seats, add-ons, ticket)
│   ├── breakdown.js       "View price breakdown" in the chat (priced by POST /api/quote)
│   ├── styles.css         the site · assistant.css: the chat and its A2UI cards
│   ├── posters/           optional movie posters (see posters/README.md)
│   └── snacks/            optional snack combo photos (see snacks/README.md)
├── notebooks/             AG-UI basics, A2UI basics, then a small weather app built from scratch
├── docs/                  architecture, course map, deployment, troubleshooting
├── presentation/          the AG-UI & A2UI slides (static; GitHub Pages ready)
├── assignment/            hands-on for students: ClaimDesk, an expense-claim assistant (problem statement + data)
├── commands.md            every command to set up, run, test and deploy
├── Dockerfile             what Cloud Run builds when you deploy (no local Docker needed)
└── requirements.txt       every Python package, pinned
```

Every Python file is under 120 lines.

## Assignment

[assignment/](assignment/) is the hands-on after this module: students build **ClaimDesk**, a small AG-UI + A2UI
assistant where employees submit expense claims and managers approve them. It's a one-page problem statement with
four rules, sample data and six checks: no solution is included.

## Notebooks

The course goes from the basics to a mini project to the full product:

```mermaid
flowchart LR
    n1["01 · AG-UI basics<br/>notebook, standalone"] --> n2["02 · A2UI basics<br/>notebook, standalone"]
    n2 --> n3["03 · Weather app<br/>built from scratch in a notebook"]
    n3 --> wa["weather_app/<br/>the same code as Python files,<br/>run in the browser"]
    wa --> cb["CineBook<br/>the full product"]
```

| # | Notebook | Teaches |
|---|---|---|
| 01 | `01_agui_basics` | AG-UI on its own: events, the SSE stream, `RunAgentInput`, a tiny dice agent served over AG-UI, shared state |
| 02 | `02_a2ui_basics` | A2UI on its own (a coffee order card): surface → components → data, binding, one-part updates, a CheckBox, actions, the catalog |
| 03 | `03_weather_app` | The mini project, step by step: data → A2UI card → tool → agent → serve over AG-UI → a button click |

01 and 02 use no app at all. 03 builds a weather app from scratch, and `notebooks/weather_app/` holds **the same
code as Python files**, one per step (`forecast.py`, `card.py`, `agent.py`, `server.py`, plus `index.html`, the
browser side), so students see it run as a real web app. Every cell explains what it does and why, with diagrams
(`notebooks/diagrams/`). The agents run on **Gemini through Vertex AI**: real LLM calls, set up in `.env` (`commands.md`,
section 0). Notebooks 01 and 03 make about 4 model requests each; 02 makes none.

## Images

The site works without any image files: each poster is drawn from the movie's initials on its genre's colours. To use real artwork, add
`web/posters/<movie id>.jpg` (portrait, about 2:3) and `web/snacks/<snack id>.jpg` (landscape, about 16:9). The
READMEs in those folders list every file name. Use images you have the right to use.

## Checking and deploying

There are no automated tests: [commands.md](commands.md) (section 3) has a short manual checklist.

To put CineBook online with Google Cloud Run, follow [docs/04-deploy.md](docs/04-deploy.md).

## Demo limits

- Payments are not real. Locally, seats and bookings are kept until `python -m app.db reset`; on Cloud Run, until the instance restarts.
- My bookings is remembered per browser (there are no accounts). Cancelling frees the seats on the server.
- The 1-hour hold timer runs in the browser: when it runs out, the held seats stay reserved on the server.
- Movies, cinemas, ratings, shows and prices are made up.

## Learn more

**Start with [docs/README.md](docs/README.md)**: the reading order, and a one-page glossary.

| Doc | What it explains |
|---|---|
| [Commands](commands.md) | a new Google Cloud project from zero, setup, run, checks, deploy, clean up |
| [01 · Architecture](docs/01-architecture.md) | every piece of the project, and one booking step by step |
| [02 · AG-UI in CineBook](docs/02-agui.md) | runs and events, with a **real event log** of one booking; shared state; clicks; the payment pause |
| [03 · A2UI in CineBook](docs/03-a2ui.md) | surfaces, components and data, with the **real JSON** the tools send; binding; one-part updates; safety |
| [04 · Deploy](docs/04-deploy.md) | putting it online on Cloud Run |
| [05 · Troubleshooting](docs/05-troubleshooting.md) | errors and how to fix them |
| [06 · Course map](docs/06-course-map.md) | for teachers: lectures ↔ files, exercises |

[Presentation (live)](https://anjanimalhotra.github.io/cinebook-bot/presentation/)

Official docs: [ADK](https://adk.dev) · [AG-UI](https://docs.ag-ui.com) · [AG-UI in ADK](https://adk.dev/integrations/ag-ui/) ·
[A2UI](https://a2ui.org) · [A2UI in ADK](https://adk.dev/integrations/a2ui/)
