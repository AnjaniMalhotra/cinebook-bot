"""Steps 3 and 4 · The tool and the agent.

    get_weather   the tool the model calls: gets the forecast (forecast.py), saves it in shared state,
                  and puts the A2UI card (card.py) in state["a2ui"], so it reaches the browser as an
                  AG-UI STATE_DELTA event.
    root_agent    the ADK agent: instruction + tool. Gemini when .env sets it up (Vertex AI or a key),
                  otherwise the offline stand-in from standin.py.
"""

from __future__ import annotations

import os

from google.adk.agents import LlmAgent
from google.adk.tools import ToolContext

from weather_app.card import weather_card
from weather_app.forecast import forecast
from weather_app.standin import StandInModel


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
