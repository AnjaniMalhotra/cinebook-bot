# CineBook docs: start here

The files are numbered in reading order. Each one is short and uses CineBook's own code and real logs.

**Before you start** (in the project folder): [../README.md](../README.md) says what CineBook is and how to run it;
[../commands.md](../commands.md) has every command, from a brand-new Google Cloud project to deleting it.

| # | Read | You'll learn |
|---|---|---|
| 01 | [01-architecture.md](01-architecture.md) | every piece of the project, and one booking step by step |
| 02 | [02-agui.md](02-agui.md) | **AG-UI**: runs, events (a real log), shared state, clicks, the payment pause |
| 03 | [03-a2ui.md](03-a2ui.md) | **A2UI**: surfaces, components, data binding, one-part updates, actions, safety |
| 04 | [04-deploy.md](04-deploy.md) | putting it online on Cloud Run |
| 05 | [05-troubleshooting.md](05-troubleshooting.md) | what an error means and how to fix it |
| 06 | [06-course-map.md](06-course-map.md) | for teachers: which lecture uses which file, and exercises |

Prefer to learn by running code? Start with the notebooks: AG-UI and A2UI on their own first, then a small weather app built from scratch:
`notebooks/01_agui_basics.ipynb` → `02_a2ui_basics.ipynb` → `03_weather_app.ipynb`. The slides are in
[presentation/](../presentation/) ([live](https://anjanimalhotra.github.io/cinebook-bot/presentation/)).

## The three pieces, in one line each

| Piece | One line | From |
|---|---|---|
| **Google ADK** | the agent: reads the message, picks a tool, calls it | Google |
| **AG-UI** | the live connection: one request in, a stream of events out (text, tool calls, state) | AG-UI project (CopilotKit) |
| **A2UI** | the screens: JSON that describes cards and buttons; the app draws them with its own parts | Google |

How the three fit together, in one picture: ADK does the thinking, AG-UI carries things live, A2UI describes the screen.

```mermaid
flowchart LR
    you(["You"]) -->|"type or tap"| page["Page<br/>web/"]
    page -->|"AG-UI<br/>RunAgentInput"| agent["ADK agent<br/>+ Gemini"]
    agent -->|"calls"| tool["Tool<br/>Python"]
    tool -->|"state['a2ui'] =<br/>a screen as A2UI"| events["ag-ui-adk"]
    events -->|"AG-UI events<br/>STATE_DELTA carries the screen"| page
    page -->|"draws it"| you

    classDef adk fill:#e8f0fe,stroke:#4285f4,color:#1a1a1a
    classDef agui fill:#e6f7ff,stroke:#1a8fd8,color:#1a1a1a
    classDef a2ui fill:#f1ecff,stroke:#7656ee,color:#1a1a1a
    class agent,tool adk
    class events agui
    class page a2ui
```

Blue: ADK (the agent). Light blue: AG-UI (the live line). Purple: where A2UI is drawn.

## Small glossary

| Term | Meaning |
|---|---|
| Run | one turn of the agent (a message or a click starts one) |
| Event | a small JSON object the server streams: `TOOL_CALL_START`, `STATE_DELTA`… |
| Shared state | JSON both sides see; CineBook uses `booking` and `a2ui` |
| Frontend tool | a tool the browser declares and runs: `confirm_payment` |
| Surface | one A2UI screen area: `showtimes`, `seats`, `extras`, `ticket` |
| Data binding | `{"@path": "/heading"}`: show the value at `/heading` |
| Action | what an A2UI Button sends back when clicked |
| Guard | Python that blocks a tool: `guards.py` stops `book_tickets` until payment is approved |
| Vertex AI | Google Cloud's way to run Gemini; billed to your project, no API key needed |
