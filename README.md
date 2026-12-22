# AG-UI & A2UI basics: notebooks

How does an AI agent get a real user interface, not just a chat box? This branch teaches the two protocols that do
it, one at a time, in short notebooks, then puts them together in a small weather app you build from scratch.

| Protocol | In one line | From |
|---|---|---|
| **AG-UI** | the live connection: the page sends one request, the agent streams back many small events | AG-UI project (CopilotKit) |
| **A2UI** | the screens: the agent sends a blueprint in JSON, the app draws it with its own parts | Google |

The agents are built with **Google ADK** and run on **Gemini through Vertex AI**: every model call is real.

## Branches

Each branch is built on top of the one before it, so they always stay in step.

| Branch | Built on | What it adds |
|---|---|---|
| **`notebooks`** | | the AG-UI and A2UI basics notebooks and the weather-app mini project (**this branch**) |
| `legacy` | `notebooks` | CineBook, a movie-ticket website with no AI: the "before" picture |
| `agui-assistant` | `legacy` | CineBook's AI booking assistant (Google ADK + AG-UI + A2UI) and its docs |
| `main` | `agui-assistant` | the presentation and the hands-on assignment: everything |

## Quick start

You need **Python 3.12+** and a Google Cloud project with Vertex AI ([commands.md](commands.md), section 0, starts
from zero).

```bash
git clone <your-repo-url> cinebook-bot && cd cinebook-bot
git switch notebooks
python3 -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                     # then set your project id in it
gcloud auth application-default login                    # lets the notebooks call Gemini as you
cd notebooks && jupyter lab
```

## The notebooks, in order

```mermaid
flowchart LR
    n1["01 · AG-UI basics<br/>notebook, standalone"] --> n2["02 · A2UI basics<br/>notebook, standalone"]
    n2 --> n3["03 · Weather app<br/>built from scratch in a notebook"]
    n3 --> wa["weather_app/<br/>the same code as Python files,<br/>run in the browser"]
```

| # | Notebook | Teaches | Model requests |
|---|---|---|---|
| 01 | `01_agui_basics` | AG-UI on its own: events, the SSE stream, `RunAgentInput`, a tiny dice agent served over AG-UI, shared state | about 4 |
| 02 | `02_a2ui_basics` | A2UI on its own (a coffee order card): surface, components, `@path`, the data model, one-part updates, a CheckBox, actions, the catalog | none |
| 03 | `03_weather_app` | the mini project, step by step: data → A2UI card → tool → agent → serve over AG-UI → a button click | about 4 |

Every notebook starts with the problem it solves and an everyday picture, has a word table, and puts a short
**what we do / why** note above every code cell. Diagrams are in `notebooks/diagrams/`.

After notebook 03, run the same weather app as a real web page:

```bash
cd notebooks
uvicorn weather_app.server:app --port 8001     # open http://127.0.0.1:8001
```

The full guide (what each file is for, the helpers, troubleshooting) is **[docs/00-notebooks.md](docs/00-notebooks.md)**.
Every command is in **[commands.md](commands.md)**.

## Layout

```
notebooks/
  01_agui_basics.ipynb    AG-UI on its own
  02_a2ui_basics.ipynb    A2UI on its own
  03_weather_app.ipynb    the weather app, built from scratch
  helpers.py              stand-ins for a server and a browser, so the notebooks can focus on the protocols
  diagrams/               the notebooks' diagrams (Mermaid source + SVG)
  weather_app/            the same weather app as files: forecast, card, agent, server, index.html
docs/00-notebooks.md      the guide to the notebooks
commands.md               every command: a Google Cloud project from zero, setup, notebooks, clean up
```
