# AG-UI in CineBook: how the agent talks to the page

**AG-UI** (Agent–User Interaction protocol, from the AG-UI project / CopilotKit) is the live connection between an
agent and the app a person uses. This page explains it with CineBook's own code and **a real event log** recorded
from one booking.

> New to it? Run `notebooks/01_agui_basics.ipynb` first: it builds the same ideas on a tiny weather agent.

## The idea in one picture

The page sends **one request**. The agent answers with **many small events**, as they happen.

```
 Browser (web/assistant.js)                       Server (app/server.py)
 ┌────────────────────────┐  1 request: RunAgentInput  ┌────────────────────────┐
 │  @ag-ui/client          │ ─────────────────────────► │ ag-ui-adk  (ADKAgent)   │
 │  HttpAgent              │                            │   runs the ADK agent    │
 │                         │ ◄───────────────────────── │   (app/agent.py)        │
 └────────────────────────┘  many events (SSE stream)  └────────────────────────┘
```

Without AG-UI, a chat page gets one finished block of text at the end. With AG-UI it gets everything **while it
happens**: "the agent is calling `find_showtimes`", the reply word by word, and the data the agent changed.

## The words you need

| Word | Meaning | In CineBook |
|---|---|---|
| **Run** | One turn of the agent: starts, does work, finishes | every message or click starts one |
| **RunAgentInput** | The request that starts a run (JSON) | built by `HttpAgent.runAgent()` in `web/assistant.js` |
| **Event** | A small JSON object with a `type` | `RUN_STARTED`, `TOOL_CALL_START`, `STATE_DELTA`… |
| **SSE** | Server-Sent Events: the HTTP response stays open and sends one `data:` line per event | `POST /agent` |
| **Thread** | One conversation. Same `threadId` = the server remembers the chat | one per chat; **↺** starts a new one |
| **Shared state** | A JSON object both sides can see | `booking` (the side panel) and `a2ui` (the screens) |
| **Frontend tool** | A tool the *browser* declares and runs; the agent can call it | `confirm_payment` (the Pay now card) |

## 1 · The request: RunAgentInput

Every run starts with one `POST /agent`. This is what the page sent for *"2 tickets for Ramayana tonight after 7 pm"*
(ids shortened):

```json
{
  "threadId": "8c1f…",                 // which conversation
  "runId": "r-1",                      // this turn
  "messages": [                        // the conversation so far
    { "id": "m-1", "role": "user", "content": "2 tickets for Ramayana tonight after 7 pm" }
  ],
  "state": {},                         // shared state as the page knows it
  "tools": [                           // tools that run in the browser
    { "name": "confirm_payment", "description": "Ask the customer to confirm the payment…",
      "parameters": { "type": "object", "properties": { "summary": {…}, "total": {…} } } }
  ],
  "context": [], "forwardedProps": {}
}
```

## 2 · The answer: a stream of events (real log)

This is the real stream for that message, recorded from CineBook with Gemini on Vertex AI (long values shortened):

```text
RUN_STARTED                {"protocolVersion": "1.0"}
TOOL_CALL_START            {"toolCallId": "call_1246…", "toolCallName": "find_showtimes"}
TOOL_CALL_ARGS             {"delta": "{\"after\":\"19:00\",\"party_size\":2,\"day\":0,\"movie\":\"Ramayana Part 1\"}"}
TOOL_CALL_END              {"toolCallId": "call_1246…"}
REASONING_ENCRYPTED_VALUE  (Gemini's hidden thinking, encrypted: the page ignores it)
TOOL_CALL_RESULT           {"content": "{\"shows\": [\"19:15 Ramayana Part 1 at Orbit Koramangala (₹320)\", …]}"}
STATE_DELTA                {"delta": [{"op": "add", "path": "/booking", "value": {…}},
                                      {"op": "add", "path": "/a2ui",    "value": [ …the showtimes screen… ]}]}
TEXT_MESSAGE_START         {"messageId": "2de3…", "role": "assistant"}
TEXT_MESSAGE_CONTENT       {"delta": "Here are"}
TEXT_MESSAGE_CONTENT       {"delta": " the showtimes for Ramayana Part 1 tonight after 7 PM."}
TEXT_MESSAGE_END           {"messageId": "2de3…"}
STATE_SNAPSHOT             {"snapshot": {"booking": {…}, "a2ui": [ … ], "_ag_ui_thread_id": …}}
RUN_FINISHED               {}
```

How the page uses each one (`subscriber` in `web/assistant.js`, drawing in `web/view.js`):

| Event | What the page does |
|---|---|
| `RUN_STARTED` | shows "Working on it…" |
| `TOOL_CALL_START` | shows "🔎 Finding showtimes…" before the tool even runs |
| `TOOL_CALL_ARGS` / `TOOL_CALL_END` | the tool's arguments arrive; for `confirm_payment` the page remembers them |
| `TOOL_CALL_RESULT` | what the tool returned to the model (the page doesn't need it here) |
| `STATE_DELTA` | the shared state changed: redraw the booking panel and the A2UI screen |
| `TEXT_MESSAGE_*` | the reply, piece by piece: glue the `delta`s together |
| `STATE_SNAPSHOT` | the whole state at the end, so the page is surely in step |
| `RUN_ERROR` | shows the red error line (for example, a used-up quota) |
| `RUN_FINISHED` | hides "Working on it…" |

You can watch these live in the app: open **Under the hood · AG-UI events** at the bottom of the chat.

## 3 · Shared state: how the side panel and the screens update

The agent never sends "draw this" messages. Its **tools write to `tool_context.state`**, and ag-ui-adk turns every
change into a `STATE_DELTA` event: a [JSON Patch](https://jsonpatch.com/) that says only *what changed*.

```python
# app/tools.py, find_showtimes()
tool_context.state["booking"] = {"movie": "Ramayana Part 1", "party_size": 2, "date": "Today", "stage": "Choose a show"}
tool_context.state["a2ui"] = showtimes_surface(shows, party_size, after)    # the screen, as A2UI
```

```text
STATE_DELTA  [{"op": "add", "path": "/booking", "value": {"movie": "Ramayana Part 1", "stage": "Choose a show", …}},
              {"op": "add", "path": "/a2ui",    "value": [ …3 A2UI messages… ]}]
```

```js
// web/assistant.js: the client applies the patch; we just redraw
onStateChanged: ({ state }) => view.renderState(state, onA2UIAction),
```

Two keys, two jobs:

| Key | Written by | Drawn by |
|---|---|---|
| `booking` | every tool (`tools.py`, `checkout.py`) | the steps and facts panel (`view.js`, `renderBooking`) |
| `a2ui` | the tools, through `ui.py`, `seatmap.py`, `checkout.py` | the chat card (`a2ui.js`); see [03-a2ui.md](03-a2ui.md) |

> **Good to know:** the page sends its copy of the state back with every run (`"state"` in RunAgentInput). The
> official client keeps that copy right by applying every `STATE_DELTA`. A hand-written client that skips deltas
> sends old values back, and the server would use them. (We saw exactly that while recording these logs: the
> payment guard then refused to book, because the old total no longer matched.)

## 4 · A click is just another run

Buttons on an A2UI screen don't call the server directly. The page turns a click into a normal user message that
starts with `A2UI action:` and runs the agent again. Real message sent when **Pick** was tapped:

```text
A2UI action: {"version":"1.0","action":{"name":"select_show","surfaceId":"showtimes",
              "sourceComponentId":"show_0_pick","context":{"show_id":"RMN-1915"}}}
```

The instruction in `app/agent.py` tells the model what each action means ("select_show: call show_seat_map…").
The real events for that run:

```text
RUN_STARTED
TOOL_CALL_START     {"toolCallName": "show_seat_map"}
TOOL_CALL_ARGS      {"delta": "{\"show_id\":\"RMN-1915\"}"}
TOOL_CALL_END
TOOL_CALL_RESULT    {"content": "{\"shown\": \"RMN-1915\"}"}
STATE_DELTA         [/booking (stage: "Choose seats"), /a2ui (the seat map)]
STATE_SNAPSHOT
RUN_FINISHED                                   ← no TEXT_MESSAGE: the seat map says it all
```

There is no reply text because `show_seat_map` sets `skip_summarization`: the screen already shows the result, so
ADK doesn't ask the model to write a reply. That saves one model request per click.

## 5 · Human in the loop: the run waits for you

Paying must be the customer's decision, not the model's. CineBook does that with a **frontend tool**:

```mermaid
sequenceDiagram
    participant P as Page (assistant.js)
    participant S as Server (ag-ui-adk + ADK)
    participant G as Gemini
    P->>S: run: "Continue to pay" (tools: [confirm_payment])
    S->>G: what next?
    G-->>S: call add_extras(snacks, offer_code)
    S-->>P: TOOL_CALL_* add_extras, STATE_DELTA (total ₹1006)
    G-->>S: call confirm_payment(summary, total=1006)
    S-->>P: TOOL_CALL_START/ARGS/END confirm_payment, RUN_FINISHED
    Note over P: The run is over. The page shows the Pay now card and waits.
    P->>S: new run: role "tool", toolCallId, {"approved": true, "total": 1006}
    S->>S: guards.py: approved? same total? ✔
    S->>G: (tool result)
    G-->>S: call book_tickets()
    S-->>P: TOOL_CALL_* book_tickets, STATE_DELTA (ticket), RUN_FINISHED
```

The same flow in the real log:

```text
── run 5: "Continue to pay" ──────────────────────────────────────────────
TOOL_CALL_START   {"toolCallName": "add_extras"}
TOOL_CALL_ARGS    {"delta": "{\"offer_code\":\"SNACKS20\",\"snacks\":[\"popcorn_combo\"]}"}
TOOL_CALL_RESULT  {"content": "{\"total\": 1006, \"discount\": 84, \"next\": \"Ask the customer to confirm…\"}"}
STATE_DELTA       [/booking: stage "Confirm payment", total 1006]
TOOL_CALL_START   {"toolCallId": "call_1415…", "toolCallName": "confirm_payment"}
TOOL_CALL_ARGS    {"delta": "{\"total\":1006,\"summary\":\"Ramayana Part 1 (2 tickets, D3, D4) + Popcorn Combo…\"}"}
TOOL_CALL_END
RUN_FINISHED                         ← the server does not run confirm_payment: the browser does

── the customer taps Pay now. Run 6 sends: ─────────────────────────────────
{"role": "tool", "toolCallId": "call_1415…", "content": "{\"approved\": true, \"total\": 1006}"}

── run 6 ─────────────────────────────────────────────────────────────────
TOOL_CALL_START   {"toolCallName": "book_tickets"}
TOOL_CALL_RESULT  {"content": "{\"reference\": \"CB-F651\", \"seats\": [\"D3\", \"D4\"], \"total\": 1006}"}
STATE_DELTA       [/booking: stage "Booked", reference "CB-F651"], [/a2ui: the e-ticket]
RUN_FINISHED
```

Three pieces make it work:

| Piece | Where | Job |
|---|---|---|
| The browser declares the tool | `FRONTEND_TOOLS` in `web/assistant.js` | sent in `tools` with every run |
| The agent can see it | `AGUIToolset(tool_filter=["confirm_payment"])` in `app/agent.py` | adds the browser's tool to the agent's tools |
| **Code** enforces the rule | `require_payment_confirmation` in `app/guards.py` (an ADK `before_tool_callback`) | `book_tickets` is blocked unless the latest `confirm_payment` answer is `approved: true` **for the current total** |

The instruction asks the model to confirm first, but a prompt is only a request. The guard is code, so the rule
holds even if the model forgets. A real refusal from the guard looks like this:

```text
TOOL_CALL_RESULT  {"content": "{\"error\": \"Blocked: the total changed after approval. Ask again with confirm_payment.\"}"}
```

## 6 · The whole booking, run by run

From the real recording (six runs, one booking: CB-F651, seats D3 + D4, ₹1006):

| # | The page sends | Tool the model calls | What changes on screen | Reply text? |
|---|---|---|---|---|
| 1 | "2 tickets for Ramayana tonight after 7 pm" | `find_showtimes` | showtime cards with date chips | yes |
| 2 | `A2UI action: select_show` | `show_seat_map` | seat map, D4 + D5 ticked | no (skipped) |
| 3 | `A2UI action: hold_seats` (D4, D5) | `hold_seats` | D5 turns ✕, D3 + D4 ticked | yes: "D5 was just booked…" |
| 4 | `A2UI action: hold_seats` (D3, D4) | `hold_seats` | snacks + offer code card | no (skipped) |
| 5 | `A2UI action: continue_to_pay` | `add_extras`, then `confirm_payment` | the Pay now card | no: the run pauses |
| 6 | tool result `{"approved": true, "total": 1006}` | `book_tickets` | the e-ticket | no (skipped) |

## 7 · Where it is in the code

| What | File |
|---|---|
| The AG-UI endpoint (three lines) | `app/server.py`: `ADKAgent(...)` + `add_adk_fastapi_endpoint(app, agent, path="/agent")` |
| The agent, its instruction and the browser tool | `app/agent.py` |
| Tools that write shared state | `app/tools.py`, `app/checkout.py` |
| The payment guard | `app/guards.py` |
| The client: runs, events, the Pay now answer | `web/assistant.js` |
| Drawing messages, state and the event log | `web/view.js` |

## Try it yourself

- In the app: open **Under the hood · AG-UI events** and book a ticket. Each line is one event.
- In the browser: DevTools → Network → the `agent` request → **Response** shows the raw `data:` lines.
- Without the page, one run from a terminal (the server must be running):

  ```bash
  curl -N -X POST http://127.0.0.1:8000/agent -H "Content-Type: application/json" -H "Accept: text/event-stream" \
    -d '{"threadId":"t1","runId":"r1","state":{},"messages":[{"id":"m1","role":"user","content":"2 tickets for Ramayana after 7 pm"}],"tools":[],"context":[],"forwardedProps":{}}'
  ```

Official docs: [docs.ag-ui.com](https://docs.ag-ui.com) · [AG-UI in ADK](https://adk.dev/integrations/ag-ui/)
