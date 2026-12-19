# CineBook docs: start here

Read them in this order. Each one is short and uses CineBook's own code and real logs.

| # | Read | You'll learn |
|---|---|---|
| 1 | [../README.md](../README.md) | what CineBook is, how to run it, the two ways to book |
| 2 | [architecture.md](architecture.md) | every piece of the project and one booking, step by step |
| 3 | [agui.md](agui.md) | **AG-UI**: runs, events (a real log), shared state, clicks, the payment pause |
| 4 | [a2ui.md](a2ui.md) | **A2UI**: surfaces, components, data binding, one-part updates, actions, safety |
| 5 | [../commands.md](../commands.md) | every command: a new Google Cloud project, setup, run, check, deploy, delete |
| 6 | [deploy.md](deploy.md) | putting it online on Cloud Run |
| 7 | [troubleshooting.md](troubleshooting.md) | what an error means and how to fix it |
| – | [course-map.md](course-map.md) | for teachers: which lecture uses which file |

Prefer to learn by running code? The notebooks teach the same ideas on a tiny weather agent first:
`notebooks/01_agui_basics.ipynb` → `02_a2ui_basics.ipynb` → `03_weather_app.ipynb`. The slides are in
[presentation/](../presentation/) ([live](https://anjanimalhotra.github.io/cinebook-bot/presentation/)).

## The three pieces, in one line each

| Piece | One line | From |
|---|---|---|
| **Google ADK** | the agent: reads the message, picks a tool, calls it | Google |
| **AG-UI** | the live connection: one request in, a stream of events out (text, tool calls, state) | AG-UI project (CopilotKit) |
| **A2UI** | the screens: JSON that describes cards and buttons; the app draws them with its own parts | Google |

```
 You ──► Page ──(AG-UI: RunAgentInput)──► Server ──► ADK agent ──► tool ──► state["a2ui"] = a screen (A2UI)
 You ◄── Page ◄──(AG-UI: events, STATE_DELTA carries the screen)──────────────────────────┘
```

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
