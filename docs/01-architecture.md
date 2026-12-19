# Architecture

The map of the whole project. For the two protocols in depth, with real logs and JSON, read
[02-agui.md](02-agui.md) (the live connection) and [03-a2ui.md](03-a2ui.md) (the screens).

## The pieces

```
 Browser (web/)                                   Server (app/)
┌─────────────────────────────┐  AG-UI (SSE)  ┌────────────────────────────────────┐
│ home.js     home page       │               │ server.py   FastAPI + ag-ui-adk      │
│ assistant.js @ag-ui/client  │ ────────────► │             POST /agent, /api/*      │
│ view.js     chat, panel     │ ◄──────────── │ agent.py    ADK LlmAgent (Gemini)    │
│ a2ui.js     draws A2UI      │    events     │ tools.py    find_showtimes,          │
└─────────────────────────────┘               │             show_seat_map, hold_seats│
                                              │ checkout.py add_extras, book_tickets │
                                              │ guards.py   before_tool_callback     │
                                              │ ui.py, seatmap.py  A2UI + validator  │
                                              │ extras.py   snacks, offers, bill()   │
                                              │ booking_api.py  /api/* for the pages │
                                              │ cinema.py   movies, shows            │
                                              │ seats.py    sold seats, reserve()    │
                                              │ db.py       SQLite: cinebook.db      │
                                              └────────────────────────────────────┘
```

## Two ways to book, one cinema

The **booking pages** (`web/pages.js`) are an ordinary website: movie → showtimes → seats → checkout. They call
plain JSON routes in `booking_api.py` (`GET /api/movies/{id}/shows`, `GET /api/shows/{id}`, `GET /api/extras`,
`POST /api/quote`, `POST /api/book`) and use no model requests. Both paths price an order with `extras.bill()`, so
snacks and offer codes cost the same everywhere and the browser never decides the total. Those routes call the same `cinema.py` and `seats.py` functions as the agent's tools, and both read
the same SQLite database (`app/db.py`), so both paths see the same seats: book D3 on a page and the assistant's seat map shows D3 as sold. Comparing the two is a good way to
discuss *chat vs generative UI vs a classic UI*.

## One booking with the assistant, step by step

| # | What happens | Protocol | Where in the code |
|---|---|---|---|
| 1 | You ask for Ramayana in the chat. The page starts a run (`RunAgentInput`). | AG-UI | `assistant.js` `ask()` |
| 2 | Gemini calls `find_showtimes` (with a movie, or `movie=""` and a `genre`); it writes `state["booking"]` and the showtimes as A2UI. | ADK + A2UI | `tools.py`, `ui.py` |
| 3 | ag-ui-adk streams `TOOL_CALL_*`, `STATE_DELTA` and the reply; the page draws the cards. | AG-UI → A2UI | `server.py`, `a2ui.js` |
| 3b | You tap a date chip. Its `select_date` action brings the agent back to `find_showtimes` with `day`. | A2UI → AG-UI → ADK | `_date_chips()` in `ui.py` |
| 4 | You tap **Pick**. The renderer builds an A2UI `action`; the page sends it as a new run. | A2UI → AG-UI | `onA2UIAction()` |
| 5 | `show_seat_map` sends the seat map: free seats are CheckBoxes bound to `/selection/<seat>`, and the best seats together start ticked. | A2UI | `seatmap.py` (`best_seats()`) |
| 6 | You tick seats. Only the browser's copy of the data model changes. Nothing is sent yet. | A2UI | `a2ui.js` |
| 7 | **Hold seats** sends the action; its context reads `/selection`, so one click carries every tick. | A2UI → AG-UI | `seatmap.py` (action), `a2ui.js` |
| 8 | If someone else just bought a seat, two small messages grey it out and tick the next-best seats. | A2UI | `seat_sold_update()` |
| 9 | Seats held; the add-ons card appears: snack CheckBoxes and an offer-code TextField, bound like the seats. | A2UI | `extras_surface()` in `checkout.py` |
| 10 | **Continue to pay** sends both; Gemini calls `add_extras`, which prices it with `extras.bill()`. | A2UI → AG-UI → ADK | `checkout.py`, `extras.py` |
| 11 | Gemini calls `confirm_payment`, a tool **the browser declared**, with that total. The run waits. | AG-UI | `AGUIToolset` in `agent.py` |
| 12 | You press **Pay now**; the answer is that tool call's result. | AG-UI | `answerConfirm()` |
| 13 | The guard checks the approval and the total; `book_tickets` issues the A2UI ticket. | ADK + A2UI | `guards.py`, `checkout.py` |

## Design decisions

**Tools build the A2UI; the model doesn't write it.** The model chooses the movie, show and seats. `ui.py` and
`seatmap.py` turn real data into components and run Google's validator before sending. Screens are predictable,
cheap and testable. (The other approach, where the model writes A2UI from a catalog and examples, suits screens
you can't predict. See ADK's A2UI guide.)

**A2UI travels in shared state.** Tools put messages in `state["a2ui"]`; ag-ui-adk streams them as `STATE_DELTA`.
This works with any AG-UI client and survives reconnects (the page also gets a `STATE_SNAPSHOT`).

**Two-way binding stays in the browser until a button sends it.** Ticking seats costs no requests. When the agent
sends new data for a surface, the browser's copy is replaced; that's how the next-best seats get ticked.

**Clicks cost one model request.** After `show_seat_map`, `hold_seats` and `book_tickets` the screen already shows the result,
so these tools set ADK's `skip_summarization`. Thinking is `low`, and retries are short so a used-up quota shows
as an error within seconds.

**The important rule lives in code.** The instruction asks for payment confirmation; `guards.py` enforces it and
checks that the total didn't change after approval.

## What to change for production

| Here | In production |
|---|---|
| SQLite file (`cinebook.db`, `app/db.py`); catalogue synced from `movies.json` | a managed database (Cloud SQL or Firestore), fed by the cinema chain's systems; seat locks that expire |
| `use_in_memory_services=True` | a database-backed ADK session service |
| `user_id="guest"` | the signed-in user's id |
| `confirm_payment` approves instantly | a real payment provider, then `book_tickets` |
| My bookings is kept per browser (localStorage); bookings and cancellations are rows in SQLite (`app/bookings.py`); the 1-hour hold timer is browser-only | user accounts, a bookings table and refunds; holds that expire and release seats on the server |
| Small renderer in `a2ui.js` | an official renderer (`@a2ui/react`, `@a2ui/lit`, `@a2ui/angular`) |
| AG-UI client from a CDN | an npm dependency in a bundled frontend |
