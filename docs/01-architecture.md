# Architecture

The map of the whole project. For the two protocols in depth, with real logs and JSON, read
[02-agui.md](02-agui.md) (the live connection) and [03-a2ui.md](03-a2ui.md) (the screens).

## The pieces

Every file, and who calls whom. Read it top to bottom: the browser, the two doors into the server, then the agent
side on the left and the plain business code it shares with the booking pages on the right.

```mermaid
flowchart TB
    subgraph Browser["Browser · web/"]
        direction LR
        home["home.js<br/>home page, chat open/close"]
        pages["pages.js<br/>booking pages"]
        assistant["assistant.js<br/>@ag-ui/client"]
        view["view.js<br/>chat, booking panel"]
        a2uijs["a2ui.js<br/>draws A2UI screens"]
        assistant --> view --> a2uijs
    end

    subgraph Server["Server · app/"]
        serverpy["server.py · FastAPI"]

        subgraph AgentSide["The assistant"]
            agent["agent.py<br/>ADK LlmAgent + instruction"]
            guards["guards.py<br/>no booking without approval"]
            tools["tools.py · checkout.py<br/>the agent's tools"]
            screens["ui.py · seatmap.py<br/>A2UI screens + validator"]
        end

        api["booking_api.py<br/>JSON for the pages"]

        subgraph Business["Plain business code: no AI"]
            extras["extras.py<br/>bill(): snacks, offers"]
            cinema["cinema.py<br/>movies, shows"]
            seats["seats.py · bookings.py<br/>sold seats, bookings"]
            db[("db.py<br/>SQLite: cinebook.db")]
        end
    end

    gemini(["Gemini<br/>on Vertex AI"])

    assistant <-->|"AG-UI: POST /agent<br/>events back (SSE)"| serverpy
    pages <-->|"JSON: /api/..."| api
    serverpy --> agent
    serverpy --> api
    agent <--> gemini
    agent --> tools
    guards -. "checks before book_tickets" .-> tools
    tools --> screens
    tools --> extras & cinema & seats
    api --> extras & cinema & seats
    cinema & seats --> db
```

## Two ways to book, one cinema

```mermaid
flowchart LR
    you(["Customer"])
    you -->|"clicks"| pages["Booking pages<br/>web/pages.js"]
    you -->|"chats and taps cards"| chat["Assistant<br/>web/assistant.js"]
    pages -->|"plain JSON, no model"| api["booking_api.py"]
    chat -->|"AG-UI, Gemini picks a tool"| tools["tools.py · checkout.py"]
    api --> same["the same functions:<br/>extras.bill() · cinema.py · seats.py"]
    tools --> same
    same --> db[("one SQLite database")]
```

The **booking pages** (`web/pages.js`) are an ordinary website: movie → showtimes → seats → checkout. They call
plain JSON routes in `booking_api.py` (`GET /api/movies/{id}/shows`, `GET /api/shows/{id}`, `GET /api/extras`,
`POST /api/quote`, `POST /api/book`) and use no model requests. Both paths price an order with `extras.bill()`, so
snacks and offer codes cost the same everywhere and the browser never decides the total. Those routes call the same `cinema.py` and `seats.py` functions as the agent's tools, and both read
the same SQLite database (`app/db.py`), so both paths see the same seats: book D3 on a page and the assistant's seat map shows D3 as sold. Comparing the two is a good way to
discuss *chat vs generative UI vs a classic UI*.

## One booking with the assistant, step by step

The booking panel in the chat shows five stages (`state["booking"]["stage"]`). Each arrow is a click or a message,
and the tool the agent calls for it:

```mermaid
stateDiagram-v2
    direction LR
    [*] --> ChooseShow: "2 tickets for Ramayana"<br/>find_showtimes
    ChooseShow --> ChooseShow: date chip<br/>find_showtimes
    ChooseShow --> ChooseSeats: Pick<br/>show_seat_map
    ChooseSeats --> ChooseSeats: Hold, but D5 just sold<br/>hold_seats
    ChooseSeats --> AddSnacks: Hold seats<br/>hold_seats
    AddSnacks --> ConfirmPayment: Continue to pay<br/>add_extras, confirm_payment
    ConfirmPayment --> Booked: Pay now<br/>book_tickets
    ConfirmPayment --> AddSnacks: Cancel
    Booked --> [*]

    ChooseShow: Choose a show
    ChooseSeats: Choose seats
    AddSnacks: Add snacks
    ConfirmPayment: Confirm payment
    Booked: Booked · e-ticket
```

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

## Reading the code, in order

New to the project? Read the files in this order. Each one is short (under 120 lines) and builds on the ones before.
You don't need to read the booking pages (`web/pages.js`, `app/booking_api.py`) to learn AG-UI and A2UI.

| # | File | Read it for | Look for |
|---|---|---|---|
| 1 | `app/cinema.py` | the business: movies and shows | plain Python, no AI |
| 2 | `app/extras.py` | the money: `bill()` | why prices come from code, never from the model |
| 3 | `app/ui.py` | A2UI: the showtimes screen | `surface()`: the three messages, validated |
| 4 | `app/seatmap.py` | A2UI: the seat map | CheckBoxes bound to `/selection/<seat>`; `seat_sold_update()` replaces one part by id |
| 5 | `app/tools.py` | the agent's tools | each tool writes `tool_context.state["a2ui"]` and `["booking"]` |
| 6 | `app/checkout.py` | the last tools: snacks, booking, e-ticket | `skip_summarization` saves a model request |
| 7 | `app/guards.py` | human in the loop, enforced in code | `book_tickets` is blocked until `confirm_payment` is approved |
| 8 | `app/agent.py` | the ADK agent | the instruction, the tools, `AGUIToolset`, the guard |
| 9 | `app/server.py` | AG-UI on the server | `ADKAgent` + `add_adk_fastapi_endpoint`: that's all it takes |
| 10 | `web/assistant.js` | AG-UI in the browser | `HttpAgent`, the subscriber, the `confirm_payment` tool |
| 11 | `web/a2ui.js` | A2UI in the browser | the renderer: the catalog check, two-way binding, actions |
| 12 | `web/view.js` | what the person sees | the chat, the booking panel, the event log |

Tip: the weather app in `notebooks/weather_app/` is the same shape in five small files. Read it first if this feels
like a lot.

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
