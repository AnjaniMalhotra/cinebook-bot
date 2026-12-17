"""One FastAPI app: the AG-UI endpoint, the booking API and the website.

    POST /agent        AG-UI: takes a RunAgentInput, streams events (SSE)
    /api/...           the booking pages' JSON API (booking_api.py): same seats as the assistant
    GET  /healthz      health check (Cloud Run)
    GET  /             the website in ../web

Run from the project folder:
    uvicorn app.server:app --reload
"""

from __future__ import annotations

import logging
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()  # read the Gemini settings from .env before the agent and its model are created

from ag_ui_adk import ADKAgent, add_adk_fastapi_endpoint  # noqa: E402
from fastapi import FastAPI  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402

from app.agent import root_agent  # noqa: E402
from app.booking_api import router as booking_api  # noqa: E402

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
WEB_DIR = Path(__file__).resolve().parent.parent / "web"


def create_app() -> FastAPI:
    agui_agent = ADKAgent(
        adk_agent=root_agent,
        app_name="cinebook",
        user_id="guest",                   # production: the signed-in user's id
        use_in_memory_services=True,       # production: a database-backed session service
        use_thread_id_as_session_id=True,  # one browser chat = one ADK session
    )

    app = FastAPI(title="CineBook")
    add_adk_fastapi_endpoint(app, agui_agent, path="/agent")  # the assistant
    app.include_router(booking_api)                            # the booking pages

    @app.get("/healthz")
    def healthz() -> dict:
        return {"status": "ok"}

    @app.middleware("http")
    async def always_fresh(request, call_next):
        """Browsers re-check the site's files on each load, so code edits show up without a hard refresh."""
        response = await call_next(request)
        response.headers.setdefault("Cache-Control", "no-cache")
        return response

    # Mounted last so the routes above take priority.
    app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="web")
    return app


app = create_app()

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.server:app", host="127.0.0.1", port=int(os.getenv("PORT", "8000")))
