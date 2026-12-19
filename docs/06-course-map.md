# Course map

How CineBook fits **Part 10 · Agent UI Layer: AG-UI and A2UI**.

| Lecture | Type | Use |
|---|---|---|
| Why the UI Layer is a System Design Problem | Theory | Demo the finished site first; compare with a text-only booking chat |
| The Agent Protocol Stack: MCP, A2A, AG-UI, A2UI | Theory | The diagram in `docs/01-architecture.md`; CineBook uses AG-UI and A2UI |
| AG-UI Fundamentals | Notebook + doc | `notebooks/01_agui_basics.ipynb`, then `docs/02-agui.md` (CineBook's real event log) |
| Hands-on: Connect an ADK Agent to a Frontend with AG-UI | Notebook | `01_agui_basics.ipynb` §4–6: a dice agent served over AG-UI, its events and shared state |
| A2UI Fundamentals | Notebook + doc | `notebooks/02_a2ui_basics.ipynb`, then `docs/03-a2ui.md` (CineBook's real A2UI JSON) |
| Hands-on: Generative UI with A2UI over AG-UI | Mini project | `notebooks/03_weather_app.ipynb` builds it step by step; then the same code in `notebooks/weather_app/*.py`, run with `uvicorn weather_app.server:app --port 8001` |
| Shared State, Frontend Actions and Human-in-the-Loop | Code + doc | `docs/02-agui.md` §3–5, then CineBook: `app/tools.py`, `app/checkout.py`, `app/guards.py`, `web/assistant.js` |
| Design Decision: Chat vs Generative UI vs MCP Apps | Theory | "Design decisions" in `docs/01-architecture.md` |
| Mini Project: Interactive Agent App on Cloud Run | Project | Walk through `app/` and `web/`, run it, then `docs/04-deploy.md` |

## Suggested order for the mini-project lecture

1. `app/cinema.py`, `app/seats.py`, `app/db.py`: plain business data in SQLite, no AI.
2. `app/ui.py`, then `app/seatmap.py`: screens as A2UI.
3. `app/tools.py`, then `app/checkout.py`: tools that write shared state. `app/extras.py` shows money decided in code.
4. `app/guards.py`: the rule enforced in code.
5. `app/agent.py`: the agent and its instruction.
6. `app/server.py`: three lines turn it into an AG-UI endpoint.
7. `web/assistant.js`, then `web/a2ui.js`: the browser side.
8. Run it, open **Under the hood · AG-UI events**, hold the pre-ticked D4 + D5 to show the "just sold" update, add a
   snack with `SNACKS20`, and narrate each event.
9. Deploy with `docs/04-deploy.md`.

## Exercises for students

1. **Easy:** add a movie with two shows. Only `app/movies.json` changes; run `python -m app.db sync` and the home page,
   booking pages and agent pick it up without a restart.
2. **Medium:** add a **Change show** button on the seat map that goes back to the showtimes.
3. **Medium:** show the number of seats ticked on the Hold button ("Hold 2 seats").
4. **Easy:** add a fourth offer code (for example `MATINEE`: ₹40 off shows before 13:00). Only `app/extras.py` changes.
5. **Stretch:** pre-tick the best seats on the booking pages too, using a new `/api/shows/{id}` field from `best_seats()`.
