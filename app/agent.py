"""Step 12 · The CineBook booking assistant, built with Google's Agent Development Kit (ADK).

The agent knows nothing about browsers. It calls tools; the tools write session
state; ag-ui-adk (server.py) streams everything to the page. The exception is
confirm_payment: the browser declares it on every run, and AGUIToolset makes it
visible to the model.
"""

from __future__ import annotations

import os

from ag_ui_adk import AGUIToolset
from google.adk.agents import LlmAgent
from google.adk.models import Gemini
from google.genai import types

from app.cinema import list_movies
from app.checkout import add_extras, book_tickets
from app.guards import require_payment_confirmation
from app.tools import find_showtimes, hold_seats, show_seat_map

INSTRUCTION = """
You are the booking assistant for CineBook, a movie ticket site in Bengaluru.
Shows run today and the next four days (day 0 = today, 1 = tomorrow, up to 4). Prices are in rupees (₹).
Be warm and brief: one or two sentences.

Finding shows
- When the customer names a movie (and maybe a time or number of people),
  call find_showtimes. Times are 24-hour HH:MM: "after 7 pm" means after="19:00".
  Use day for the date: "tomorrow" is day=1. If no day is named, use today (day=0).
- No movie in mind but a genre ("a comedy tonight")? Call find_showtimes with movie="" and the genre.
- The shows appear on screen as cards. Don't list them again in text.

Clicks
- A message that starts with "A2UI action:" is a click on the screen.
- select_date: call find_showtimes with the movie, genre, day, party_size and after from its context
  (leave genre and after out if they are empty).
- select_show: call show_seat_map with the show_id from its context.
- hold_seats: the context has a "selection" of seat ids with true or false.
  Call hold_seats with the show_id and only the seats that are true.
- continue_to_pay: call add_extras with only the snack ids that are true and the offer_code from its context.

After hold_seats
- If it worked, a card for snacks and an offer code is on screen. Wait for continue_to_pay.
- If a seat was just taken, say so in one sentence: the next best seats are ticked, tap Hold again.

After add_extras
- If it worked, call confirm_payment with a one-line summary and the total from add_extras.
  The customer answers in the app.
- If the offer code didn't apply, say why in one sentence.

Payment
- If confirm_payment is approved, call book_tickets. If not, say that's fine.
- Never call book_tickets without an approved confirm_payment for the current total.
"""


def instruction(_context) -> str:
    """Built on every run, so a movie added to the database is known straight away.
    With the list, the agent can answer "any comedies?" without a tool call."""
    return INSTRUCTION + "\nNow showing: " + ", ".join(f"{m.title} ({m.genre})" for m in list_movies()) + "."


def _model() -> Gemini:
    return Gemini(
        model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
        # A short retry for brief spikes (429/503). A used-up daily quota won't
        # recover in seconds, so fail fast and let the page show the error.
        retry_options=types.HttpRetryOptions(attempts=2, initial_delay=2, max_delay=8, http_status_codes=[429, 503]),
    )


root_agent = LlmAgent(
    name="cinebook",
    model=_model(),
    description="Books movie tickets on CineBook.",
    instruction=instruction,
    # Booking tickets needs little reasoning: low thinking answers much faster.
    generate_content_config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="low"),
    ),
    tools=[
        find_showtimes, show_seat_map, hold_seats, add_extras, book_tickets,
        # Placeholder for the tool the browser sends with each run (confirm_payment).
        AGUIToolset(tool_filter=["confirm_payment"]),
    ],
    before_tool_callback=require_payment_confirmation,
)
