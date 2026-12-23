"""Step 7 · One FastAPI app: the booking API and the website.

    /api/...           the booking site's JSON API (booking_api.py)
    GET  /healthz      health check (Cloud Run)
    GET  /             the website in ../web

Run from the project folder:
    uvicorn app.server:app --reload
"""

from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.booking_api import router as booking_api

WEB_DIR = Path(__file__).resolve().parent.parent / "web"


def create_app() -> FastAPI:
    app = FastAPI(title="CineBook")
    app.include_router(booking_api)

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
