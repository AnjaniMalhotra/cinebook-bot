"""Step 5 · Serve the weather agent over AG-UI, plus the one-page app (Step 6: index.html).

Run it from the notebooks folder:
    cd notebooks
    uvicorn weather_app.server:app --port 8001
then open http://127.0.0.1:8001

    POST /agent   AG-UI: takes a RunAgentInput, streams events back (SSE)
    GET  /        weather_app/index.html
"""

from __future__ import annotations

from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")  # Gemini settings (Vertex AI or a key), if any

from ag_ui_adk import ADKAgent, add_adk_fastapi_endpoint  # noqa: E402
from fastapi import FastAPI  # noqa: E402
from fastapi.responses import FileResponse  # noqa: E402

from weather_app.agent import root_agent  # noqa: E402

app = FastAPI(title="Weather agent")

# ADKAgent is the translator: AG-UI requests in, ADK runs the agent, AG-UI events out.
translator = ADKAgent(adk_agent=root_agent, app_name="weather", user_id="student",
                      use_in_memory_services=True, use_thread_id_as_session_id=True)
add_adk_fastapi_endpoint(app, translator, path="/agent")


@app.get("/")
def page() -> FileResponse:
    return FileResponse(Path(__file__).with_name("index.html"))
