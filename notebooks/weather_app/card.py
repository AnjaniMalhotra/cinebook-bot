"""Step 2 · The screen: the weather card, described as A2UI.

Three messages draw it: createSurface (a space), updateComponents (the parts, a flat list with ids) and
updateDataModel (the values the parts point at). Google's validator checks them before they are sent.
"""

from __future__ import annotations

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.utils import validate_payload

CATALOG = BasicCatalog("1.0")  # the components the browser agrees to draw


def weather_card(data: dict) -> list[dict]:
    """The A2UI messages for one weather card, built from forecast() data."""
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
