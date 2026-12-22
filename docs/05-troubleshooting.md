# Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| Red message: "request limit is reached" | Too many requests (`429`). On Vertex AI, wait a minute (your project's per-minute quota); with an API key, the free tier's daily limit per model is used up (https://ai.dev/rate-limit). Or set another `GEMINI_MODEL` in `.env` |
| `API key not valid` | Option B (key): `.env` is missing or the key is wrong. Copy `.env.example` to `.env` and paste a key |
| `DefaultCredentialsError` / `Reauthentication is needed` | Option A (Vertex AI): run `gcloud auth application-default login` again |
| Red message: "needs a full (paid) billing account", or `403` "Access requires an eligible paid billing account" (Vertex AI) | The project's billing account is a free trial or isn't linked. Newer Gemini models on Vertex need a full (paid) billing account: Console → **Billing** → upgrade or link one. Or use option B, an API key |
| `403 PERMISSION_DENIED` (Vertex AI) | The Vertex AI API is off, or your account can't use the project: `gcloud services enable aiplatform.googleapis.com`, and check `GOOGLE_CLOUD_PROJECT` in `.env` |
| `404` for the model | Your key or project can't use `GEMINI_MODEL`, or the model was retired. List models with `client.models.list()` from `google-genai` |
| "Loading movies…" never ends | The server isn't running, or you opened the HTML file directly. Run `uvicorn app.server:app --reload` and use http://127.0.0.1:8000 |
| Send does nothing | The AG-UI client loads from a CDN. Check your internet connection and the browser console |
| Showtimes only in text, no cards | The model replied without calling `find_showtimes`. Name the movie clearly; check the instruction in `app/agent.py` |
| "D5 was just booked by someone else" | Working as designed: a simulated customer buys D5 the first time seats are held for a show |
| "D5 just sold" doesn't happen any more | D5 stays sold after the first demo of that show today (it's in the database). Run `python -m app.db reset` |
| A new movie in `movies.json` doesn't show | Run `python -m app.db sync`, or restart the server |
| `sqlite3.OperationalError: database is locked` | Another program has `cinebook.db` open in a write. Close it (for example a DB browser) and try again |
| "Blocked: ask the customer with confirm_payment first" | Working as designed: the guard stopped a booking without payment confirmation |
| Payment card never appears | The browser must send `confirm_payment` with each run (`web/assistant.js`), and the agent needs `AGUIToolset` (`app/agent.py`) |
| `ModuleNotFoundError: app` | Run commands from the project folder, with the virtual environment active |

## Notebooks and the weather app

| What you see | Likely cause and fix |
|---|---|
| `AssertionError: Set up Vertex AI in .env first` | The notebooks call Gemini on Vertex AI. Set `GOOGLE_GENAI_USE_ENTERPRISE=TRUE` and `GOOGLE_CLOUD_PROJECT` in the project's `.env` (`commands.md`, section 0), then restart the kernel |
| `DefaultCredentialsError` in a notebook | Your Google login for code has expired: `gcloud auth application-default login`, then restart the kernel |
| `ModuleNotFoundError: helpers` or `weather_app` | Start Jupyter from the `notebooks` folder (`cd notebooks && jupyter lab`): the notebooks import files that sit next to them |
| The diagrams show as broken images | Same cause: open the notebook from the `notebooks` folder, so `diagrams/…svg` is found |
| Your replies differ from the saved outputs | Normal: Gemini words things a little differently each run. The event types and tool calls should match |
| `address already in use` (port 8000 or 8001) | The server is already running in another terminal. Stop it (Ctrl+C there), or use another port: `--port 8002` |
| The weather page says "Error: …" | Read the message; the rows above apply (login, quota, billing). The page's event log on the right shows where it stopped |

## Seeing what happens

- **In the page:** open *Under the hood · AG-UI events* at the bottom of the chat.
- **In the browser:** DevTools → Network → the `agent` request → Response, for the raw `data:` lines.
- **On the server:** set `LOG_LEVEL=DEBUG` in `.env`.
- **Without the page:**

  ```bash
  curl -N -X POST http://127.0.0.1:8000/agent \
    -H "Content-Type: application/json" -H "Accept: text/event-stream" \
    -d '{"threadId":"t1","runId":"r1","state":{},"messages":[{"id":"m1","role":"user","content":"2 tickets for Ramayana after 7 pm"}],"tools":[],"context":[],"forwardedProps":{}}'
  ```
