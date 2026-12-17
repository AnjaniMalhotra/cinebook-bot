"""A tiny weather agent: one tool that fetches a forecast and builds an A2UI card.

    get_weather   the tool the model calls. It saves the forecast in shared state
                  and puts the A2UI card in state["a2ui"], so it reaches the browser
                  as an AG-UI STATE_DELTA event.
    weather_card  builds the A2UI messages (a blueprint, not code) and validates them.
    root_agent    the ADK agent: instruction + tool. Gemini when .env sets it up (Vertex AI or a key),
                  otherwise the offline stand-in from standin.py.
"""

from __future__ import annotations

import os

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.utils import validate_payload
from google.adk.agents import LlmAgent
from google.adk.tools import ToolContext

from weather_app.standin import StandInModel

CATALOG = BasicCatalog("1.0")  # the components the browser agrees to draw
SKIES = ["Sunny", "Partly cloudy", "Light rain", "Cloudy", "Thunderstorms"]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"]


def forecast(city: str, days: int = 1) -> dict:
    """Made-up but stable weather, so the course needs no weather API key.
    In a real app, call a weather service here."""
    seed = sum(ord(ch) for ch in city.lower())
    high = 31 if city.lower() == "pune" else 18 + seed % 17
    sky = "Sunny" if city.lower() == "pune" else SKIES[seed % len(SKIES)]
    week = [f"{DAYS[i]} {high - 2 + (seed >> i) % 5}°" for i in range(5)] if days > 1 else []
    return {"city": city.title(), "high_c": high, "sky": sky, "wind_kmh": 6 + seed % 15, "week": week}


def weather_card(data: dict) -> list[dict]:
    """The three A2UI messages that draw one weather card."""
    body = ["place", "temp", "sky"] + (["week"] if data["week"] else []) + ["actions"]
    components = [
        {"id": "root", "component": "Card", "child": "body"},
        {"id": "body", "component": "Column", "children": body},
        {"id": "place", "component": "Text", "text": {"@path": "/place"}},
        {"id": "temp", "component": "Text", "text": {"@path": "/temp"}},
        {"id": "sky", "component": "Text", "variant": "caption", "text": {"@path": "/sky"}},
        {"id": "actions", "component": "Row", "children": ["week_btn"]},
        {"id": "week_btn", "component": "Button", "child": "week_label", "variant": "primary",
         "action": {"event": {"name": "show_week", "context": {"city": {"@path": "/city"}}}}},
        {"id": "week_label", "component": "Text", "text": "Next 5 days"},
    ]
    if data["week"]:
        components.append({"id": "week", "component": "Row", "children": [f"day_{i}" for i in range(5)]})
        components += [{"id": f"day_{i}", "component": "Text", "variant": "caption",
                        "text": {"@path": f"/week/{i}"}} for i in range(5)]
    values = {"city": data["city"], "place": f"{data['city']} · tomorrow", "temp": f"{data['high_c']}°C",
              "sky": f"{data['sky']} · wind {data['wind_kmh']} km/h", "week": data["week"]}
    messages = [
        {"version": "1.0", "createSurface": {"surfaceId": "weather", "catalogId": CATALOG.catalog_id}},
        {"version": "1.0", "updateComponents": {"surfaceId": "weather", "components": components}},
        {"version": "1.0", "updateDataModel": {"surfaceId": "weather", "path": "/", "value": values}},
    ]
    validate_payload([CATALOG], messages)  # raises if anything is not in the catalog
    return messages


def get_weather(city: str, tool_context: ToolContext, days: int = 1) -> dict:
    """Get the weather forecast for a city. Use days=5 for the week ahead."""
    data = forecast(city, days)
    tool_context.state["weather"] = data                # shared state  -> STATE_DELTA
    tool_context.state["a2ui"] = weather_card(data)     # the UI travels in state too
    return {"city": data["city"], "high_c": data["high_c"], "sky": data["sky"], "week": data["week"]}


INSTRUCTION = """You answer questions about the weather.
Always call get_weather with the city the user names. Then reply in one short sentence.
A message starting with "A2UI action:" is a button click. For the action show_week,
call get_weather with the city from its context and days=5."""


def gemini_ready() -> bool:
    """Is Gemini set up? Vertex AI needs a Cloud project; the Gemini API needs a key."""
    if os.getenv("GOOGLE_GENAI_USE_ENTERPRISE", "").lower() in ("true", "1"):
        return bool(os.getenv("GOOGLE_CLOUD_PROJECT"))
    return bool(os.getenv("GOOGLE_API_KEY"))


def pick_model():
    """Gemini when it's set up, otherwise the offline stand-in."""
    if gemini_ready():
        return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    return StandInModel()


root_agent = LlmAgent(name="weather_agent", model=pick_model(), instruction=INSTRUCTION, tools=[get_weather])
