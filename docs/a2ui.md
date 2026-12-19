# A2UI in CineBook: screens sent as data

**A2UI** (Agent-to-User Interface, from Google) lets an agent describe a screen as **JSON**. The app draws that
JSON with **its own** buttons, cards and checkboxes. No HTML or JavaScript ever comes from the agent.

In CineBook, every card in the chat is A2UI: the showtimes, the seat map, the snacks-and-offers card and the
e-ticket. The JSON on this page was produced by the real tool code (`app/ui.py`, `app/seatmap.py`).

> New to it? Run `notebooks/02_a2ui_basics.ipynb` first: it builds one weather card step by step.

## The idea in one picture

```
 Tool (Python)                  Shared state ("a2ui")              Browser (web/a2ui.js)
 ┌──────────────────┐           ┌──────────────────────┐           ┌──────────────────────┐
 │ showtimes_surface │  builds   │ 1 createSurface       │  AG-UI    │ draws each component │
 │ seat_map_surface  │ ────────► │ 2 updateComponents    │ ────────► │ with its own HTML     │
 │ …                 │ validates │ 3 updateDataModel     │ STATE_    │ and its own CSS       │
 └──────────────────┘           └──────────────────────┘  DELTA    └──────────────────────┘
                                                                              │ click
                                                     "A2UI action: {…}"  ◄────┘ (a new AG-UI run)
```

AG-UI is the **road** (it carries things live). A2UI is the **parcel** (a screen, described as data). See
[agui.md](agui.md) for the road.

## The words you need

| Word | Meaning | In CineBook |
|---|---|---|
| **Surface** | One area of the screen the agent can draw in, with an id | `showtimes`, `seats`, `extras`, `ticket` |
| **Component** | One part: a Text, a Button, a Row… Each has an `id` | 78 in the seat map (48 seats + rows, labels, button) |
| **Flat list** | Components are not nested. A container lists its children **by id** | `"children": ["heading", "dates", "show_0"]` |
| **Data model** | The values, kept apart from the parts | `{"heading": "Ramayana Part 1 · Today", …}` |
| **Binding** | `{"@path": "/heading"}` means "show the value at /heading" | every Text with a changing value |
| **Catalog** | The list of components the app agrees to draw | Google's basic catalog: Column, Row, Card, Text, Button, CheckBox, TextField, Divider |
| **Action** | What a Button sends back when it is clicked | `select_show`, `hold_seats`, `continue_to_pay`… |

## 1 · Three messages draw one screen

This is what `showtimes_surface()` in `app/ui.py` produced for one Ramayana show (real output, shortened):

**① createSurface**: open a space on the screen.

```json
{"version": "1.0", "createSurface": {"surfaceId": "showtimes",
  "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"}}
```

**② updateComponents**: the parts. A **flat list**; containers point at children by id.

```json
{"version": "1.0", "updateComponents": {"surfaceId": "showtimes", "components": [
  {"id": "root",        "component": "Column", "children": ["heading", "subheading", "dates", "show_0"]},
  {"id": "heading",     "component": "Text",   "text": {"@path": "/heading"}},
  {"id": "show_0",      "component": "Card",   "child": "show_0_row"},
  {"id": "show_0_row",  "component": "Row",    "children": ["show_0_info", "show_0_pick"]},
  {"id": "show_0_time", "component": "Text",   "text": {"@path": "/shows/0/time"}},
  {"id": "show_0_pick", "component": "Button", "child": "show_0_pick_label", "variant": "primary",
   "action": {"event": {"name": "select_show", "context": {"show_id": "RMN-1915"}}}},
  {"id": "show_0_pick_label", "component": "Text", "text": "Pick"},
  …
]}}
```

**③ updateDataModel**: the values the parts point at.

```json
{"version": "1.0", "updateDataModel": {"surfaceId": "showtimes", "path": "/", "value": {
  "heading": "Ramayana Part 1 · Today",
  "subheading": "★ 9.2/10 · Mythology · U",
  "shows": [{"time": "19:15", "place": "Orbit Koramangala · Audi 2 · Dolby", "price": "₹320 per seat"}]
}}}
```

The browser starts at `root` and follows the ids to build the tree:

```
root (Column)
├── heading (Text)        → "Ramayana Part 1 · Today"     (from /heading)
├── subheading (Text)     → "★ 9.2/10 · Mythology · U"
├── dates (Row)           → Today | Tomorrow | Mon 21 Dec | …   (5 Buttons)
└── show_0 (Card)
    └── show_0_row (Row)
        ├── show_0_info (Column) → "19:15" · "Orbit Koramangala · Audi 2 · Dolby" · "₹320 per seat"
        └── show_0_pick (Button) → "Pick"
```

**Why parts and data are separate:** the parts say *what kind* of screen it is; the data says *what's in it*.
To change a value, the agent sends only new data. To change one part, it sends only that part (section 4).

## 2 · Who builds the JSON? The tools, not the model

| Screen | Built by | Sent when |
|---|---|---|
| Showtimes (cards + date chips) | `showtimes_surface()` in `app/ui.py` | `find_showtimes` |
| Seat map (CheckBoxes + Hold button) | `seat_map_surface()` in `app/seatmap.py` | `show_seat_map` |
| "Just sold" update | `seat_sold_update()` in `app/seatmap.py` | `hold_seats`, when a seat sells |
| Snacks + offer code | `extras_surface()` in `app/checkout.py` | `hold_seats` succeeds |
| E-ticket | `ticket_surface()` in `app/checkout.py` | `book_tickets` |

The model only chooses *which* tool to call and with *what* arguments. Plain Python turns real data into
components. So the screens are always correct, cost no extra tokens and can be tested like any function.

Every screen passes Google's validator before it is sent:

```python
# app/ui.py
CATALOG = BasicCatalog("1.0")              # the parts the browser agrees to draw

def validated(messages):
    validate_payload([CATALOG], messages)  # raises if anything is wrong or unknown
    return messages
```

## 3 · Two-way binding: ticks stay in the browser

The seat map's free seats are CheckBoxes **bound** to the data model:

```json
{"id": "D4", "component": "CheckBox", "label": "D4", "value": {"@path": "/selection/D4"}}
```

and the data model starts with the best seats already ticked (`best_seats()` in `app/seatmap.py`):

```json
"selection": {"A1": false, …, "D4": true, "D5": true, …}
```

```mermaid
sequenceDiagram
    participant U as Customer
    participant B as Browser (a2ui.js)
    participant A as Agent
    U->>B: ticks C4, unticks D5
    Note over B: only the browser's copy of /selection changes.<br/>Nothing is sent, no model request.
    U->>B: taps Hold seats
    B->>A: A2UI action hold_seats, context.selection = the whole /selection
    A->>A: hold_seats(show_id, seats = the ones that are true)
```

The Hold button's action reads the whole selection at the moment of the click:

```json
{"id": "hold", "component": "Button", "child": "hold_label",
 "action": {"event": {"name": "hold_seats",
                      "context": {"show_id": "RMN-1915", "selection": {"@path": "/selection"}}}}}
```

The snacks card works the same way: four CheckBoxes bound to `/snacks/<id>` and a TextField bound to
`/offer_code`, all sent together by **Continue to pay**.

## 4 · Changing one part: the "just sold" moment

When you hold D4 + D5, a simulated customer buys D5 first (on purpose, to show this). The tool doesn't redraw the
whole seat map. It sends **two small messages** (real output of `seat_sold_update("D5", ["D3", "D4"])`):

```json
{"version": "1.0", "updateComponents": {"surfaceId": "seats", "components": [
  {"id": "D5", "component": "Text", "variant": "caption", "text": "✕"}
]}}
```

```json
{"version": "1.0", "updateDataModel": {"surfaceId": "seats", "path": "/selection",
  "value": {"A1": false, …, "D3": true, "D4": true, …}}}
```

① replaces the component with id `D5` (a CheckBox) by a sold mark. ② ticks the next-best seats. Because the list
is flat and every part has an id, one part can be swapped without touching the other 77.

## 5 · A click goes back to the agent

When a Button is clicked, `web/a2ui.js` resolves the `@path`s in its context and builds a spec-shaped action:

```json
{"version": "1.0", "action": {"name": "select_show", "surfaceId": "showtimes",
  "sourceComponentId": "show_0_pick", "timestamp": "2026-12-19T18:00:00Z",
  "context": {"show_id": "RMN-1915"}}}
```

`web/assistant.js` sends it as a chat message starting with `A2UI action:`, which starts a new AG-UI run. The
instruction in `app/agent.py` maps each action name to a tool. All the actions:

| Action | Sent by | The agent calls |
|---|---|---|
| `select_date` | a date chip | `find_showtimes` with that `day` |
| `select_show` | **Pick** | `show_seat_map` |
| `hold_seats` | **Hold seats** | `hold_seats` with the ticked seats |
| `continue_to_pay` | **Continue to pay** | `add_extras` with the ticked snacks and the offer code |

## 6 · Safety: only catalog parts

The agent sends a **description**, never code. `web/a2ui.js` knows eight components; anything else is refused and
shown as a red line, never run:

```js
const CATALOG = new Set(["Column", "Row", "Card", "Text", "Button", "CheckBox", "TextField", "Divider"]);
if (!CATALOG.has(c.component)) return el("p", "a2ui-refused", id, `Refused unknown component "${c.component}".`);
```

All text is set with `textContent`, so even a value like `<script>` shows as plain text. On the server,
`validate_payload` refuses unknown components before they are sent at all.

## 7 · How A2UI travels: in shared state

CineBook puts the A2UI messages in `state["a2ui"]`. AG-UI delivers every change as a `STATE_DELTA` event, so A2UI
needs **no custom event type** and works with any AG-UI client. In the real log of the ask in [agui.md](agui.md):

```text
STATE_DELTA  [{"op": "add", "path": "/a2ui", "value": [ {"createSurface": …}, {"updateComponents": …}, {"updateDataModel": …} ]}]
```

`web/view.js` reads `state.a2ui`, `buildSurfaces()` in `web/a2ui.js` applies the messages in order, and the newest
surface is drawn as the assistant's card in the chat.

## Where it is in the code

| What | File |
|---|---|
| Shared helpers: `surface()`, `text()`, `validated()`, the catalog | `app/ui.py` |
| Showtimes screen | `app/ui.py` |
| Seat map, best seats, "just sold" | `app/seatmap.py` |
| Snacks card, e-ticket | `app/checkout.py` |
| The renderer (≈130 lines): build, bind, draw, actions | `web/a2ui.js` |
| Showing the newest surface; the seat-map pop-out | `web/view.js` |

In production you'd use an official renderer instead of `a2ui.js`: `@a2ui/react`, `@a2ui/lit` or `@a2ui/angular`.

Official docs: [a2ui.org](https://a2ui.org) · [A2UI in ADK](https://adk.dev/integrations/a2ui/)
