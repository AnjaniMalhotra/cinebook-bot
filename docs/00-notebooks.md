# The notebooks: a guide

Three short notebooks, then a small app. Read them in order: each one uses only what the ones before taught.

```mermaid
flowchart LR
    n1["01 · AG-UI basics"] --> n2["02 · A2UI basics"] --> n3["03 · Weather app<br/>built in a notebook"] --> wa["weather_app/<br/>the same app as files"]
```

## What each one teaches

| Notebook | The problem it solves | You'll be able to |
|---|---|---|
| `01_agui_basics` | a page needs to see what the agent is doing **while** it works, not just the final answer | read an AG-UI event stream; serve an ADK agent over AG-UI; follow shared state |
| `02_a2ui_basics` | some answers are better as a **screen** than as text, but the agent must not send code | write the three A2UI messages; use `@path` binding; update one value or one part; handle a click |
| `03_weather_app` | putting both together in a real app | build data → screen → tool → agent → server → click, and run it as a web page |

There is no agent in notebook 02: you write the A2UI JSON by hand, so you see every piece. In notebook 03 a **tool**
builds that same JSON, and AG-UI carries it to the page inside shared state.

## The files, and why each exists

| File | What it is | Why |
|---|---|---|
| `notebooks/helpers.py` | `serve`, `run`, `show`, `state_from`, `preview` | a notebook has no web server and no browser: these small stand-ins play those parts, so each cell can focus on one idea |
| `notebooks/diagrams/*.mmd` + `.svg` | the diagrams in the notebooks | the `.mmd` file is the source (Mermaid); the `.svg` image is what the notebook shows |
| `notebooks/weather_app/forecast.py` | step 1: the data | a plain function, no AI |
| `notebooks/weather_app/card.py` | step 2: the screen, as A2UI | built in code and validated, never written by the model |
| `notebooks/weather_app/agent.py` | steps 3 and 4: the tool and the agent | the tool puts the card in shared state; the agent runs on Gemini (Vertex AI) |
| `notebooks/weather_app/server.py` | step 5: AG-UI on the server | `ADKAgent` + `add_adk_fastapi_endpoint` |
| `notebooks/weather_app/index.html` | step 6: the browser | `@ag-ui/client`, a small A2UI renderer and a live event log |

What each helper stands in for:

| In the notebook | In a real app |
|---|---|
| `helpers.serve(agent)` | `server.py`, run with `uvicorn` |
| `helpers.run(client, text)` | `@ag-ui/client` in the page: POST a `RunAgentInput`, read the events |
| `helpers.state_from(events)` | the page applying `STATE_SNAPSHOT` and `STATE_DELTA` to its copy of the state |
| `helpers.preview(messages)` | the A2UI renderer in the page |
| `helpers.show(events)` | the event log next to the chat |

## Running them

1. Set up Vertex AI once ([commands.md](../commands.md), sections 0 and 1).
2. `cd notebooks && jupyter lab`, then open `01_agui_basics.ipynb`.
3. Run the cells top to bottom (Shift+Enter). The saved outputs are from a real run; yours will word the replies a
   little differently.
4. After notebook 03: `uvicorn weather_app.server:app --port 8001` and open http://127.0.0.1:8001.

Cost: notebooks 01 and 03 make about 4 Gemini requests each; 02 makes none.

## Words you'll meet

| Word | Meaning |
|---|---|
| Event | a small JSON message about one thing that happened: `RUN_STARTED`, `TOOL_CALL_START`, `STATE_DELTA`… |
| SSE | Server-Sent Events: the events travel as `data:` lines on one open HTTP response |
| Run | one turn: one request in, a stream of events out |
| `RunAgentInput` | the one request the page sends to start a run |
| Thread | the conversation: the same `threadId` on every run, so the agent remembers |
| Shared state | data both the agent and the page see; a tool writes `tool_context.state`, the page gets `STATE_DELTA` |
| `ADKAgent` | the translator from `ag-ui-adk`: AG-UI request in, the ADK agent runs, AG-UI events out |
| Surface | one named area of the screen that the agent draws in |
| Component | one part of a screen (Text, Button, CheckBox…), with an `id`; sent as a flat list |
| Data model | the values a screen shows, kept apart from its components |
| `@path` | a blank in a component, filled from the data model: `{"@path": "/price"}` |
| Action | what a button sends back to the agent when clicked |
| Catalog | the list of components the app agrees to draw; anything else is refused |

## Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| `AssertionError: Set up Vertex AI in .env first` | Set `GOOGLE_GENAI_USE_ENTERPRISE=TRUE` and `GOOGLE_CLOUD_PROJECT` in the project's `.env` (commands.md, section 1), then restart the kernel |
| `DefaultCredentialsError` / `Reauthentication is needed` | Your Google login for code has expired: `gcloud auth application-default login`, then restart the kernel |
| `403` "Access requires an eligible paid billing account" | Vertex AI needs a full (paid) billing account on the project: Cloud Console → **Billing** → activate it |
| `403 PERMISSION_DENIED` | The Vertex AI API is off: `gcloud services enable aiplatform.googleapis.com` |
| `429` / `RESOURCE_EXHAUSTED` | Too many requests for now: wait a minute, or set another `GEMINI_MODEL` in `.env` |
| `ModuleNotFoundError: helpers` or `weather_app` | Start Jupyter from the `notebooks` folder: the notebooks import files that sit next to them |
| The diagrams show as broken images | Same cause: open the notebook from the `notebooks` folder, so `diagrams/…svg` is found |
| Your replies differ from the saved outputs | Normal: Gemini words things differently each run. The event types and tool calls should match |
| `address already in use` (port 8001) | The weather app is already running in another terminal: stop it (Ctrl+C) or use `--port 8002` |
| The weather page says "Error: …" | The rows above apply (login, quota, billing); the event log on the right shows where it stopped |
