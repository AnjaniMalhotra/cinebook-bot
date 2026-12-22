"""Step 1 · The data: a weather forecast for a city.

Made up but stable (the same city always gets the same weather), so the course needs no weather API key.
In a real app, call a weather service here. No AI, no AG-UI, no A2UI: just a plain function.
"""

from __future__ import annotations

SKIES = ["Sunny", "Partly cloudy", "Light rain", "Cloudy", "Thunderstorms"]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"]


def forecast(city: str, days: int = 1) -> dict:
    """Tomorrow's weather for a city; with days=5, also the next five days."""
    seed = sum(ord(ch) for ch in city.lower())  # a number from the city's name: same city, same weather
    high = 31 if city.lower() == "pune" else 18 + seed % 17  # Pune is fixed, so the course's examples match
    sky = "Sunny" if city.lower() == "pune" else SKIES[seed % len(SKIES)]
    week = [f"{DAYS[i]} {high - 2 + (seed >> i) % 5}°" for i in range(5)] if days > 1 else []
    return {"city": city.title(), "high_c": high, "sky": sky, "wind_kmh": 6 + seed % 15, "week": week}
