# AG-UI & A2UI notebooks: project context for Claude

## Why this project exists

A **teaching project** for an Udemy course, *Agentic AI & FDE Engineering Bootcamp on GCP*, **Part 10 · Agent UI
Layer: AG-UI and A2UI**. Students learn how an AI agent gets a real user interface, not just a chat box. Every change
should make the project **easier to teach and understand**.

## The branches: a chain

Each branch is built on top of the one before it:

| Branch | Built on | Adds |
|---|---|---|
| `notebooks` | | the AG-UI and A2UI basics notebooks, the weather app, `docs/00-notebooks.md` (**this branch**) |
| `legacy` | `notebooks` | CineBook, the booking site with no AI |
| `agui-assistant` | `legacy` | CineBook's AI booking assistant and its docs |
| `main` | `agui-assistant` | the presentation and the assignment |

Make a change on the **lowest branch that owns the file**, then merge it upward, one step at a time:
`legacy` merges `notebooks`, `agui-assistant` merges `legacy`, `main` merges `agui-assistant`. Merging (not
rebasing) keeps the branches in step without rewriting their history.

## Rules for changes

- **Python is what students study: keep it simple and readable.** Each `.py` file stays **under 120 lines**. Plain
  functions, clear names, a short docstring explaining *why*. No clever abstractions.
- **Use only the official libraries and their documented APIs:** `google-adk`, `ag-ui-adk`, `ag-ui-protocol`,
  `a2ui-agent-sdk`, `@ag-ui/client`. Check the installed version's API first; these libraries change quickly.
- **The notebooks run on Gemini through Vertex AI**: real LLM calls. Save requests: re-run only the notebook you changed.
- Every code cell has a short **what we do / why** note above it. Notebook 03's code is copied from `weather_app/`,
  so change the files and the notebook together.
- Never commit or print secrets. `.env` (git-ignored) holds the Vertex AI settings. Never write a real project id,
  account or key into tracked files.
- Never delete files directly: move them into `_to_delete/` (git-ignored) and ask the owner to approve.

## How to work on it

```bash
source .venv/bin/activate
cd notebooks && jupyter lab
jupyter nbconvert --to notebook --execute --inplace <name>.ipynb    # re-run one, from notebooks/
```

Diagrams: edit `notebooks/diagrams/*.mmd`, then render the `.svg` next to it (Mermaid CLI with `htmlLabels: false`,
so the SVG shows everywhere). Keep `README.md`, `commands.md` and `docs/00-notebooks.md` in step.

## Map

```
notebooks/        01 AG-UI and 02 A2UI basics (standalone), 03 builds the weather app; helpers.py, diagrams/,
                  weather_app/ (the same app as files: forecast, card, agent, server, index.html)
docs/00-notebooks.md   the guide: order, files, helpers, words, troubleshooting
commands.md       a Google Cloud project from zero, setup, notebooks, clean up
```
