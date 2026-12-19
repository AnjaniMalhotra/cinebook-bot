"""Plumbing for the notebooks, so each cell can focus on one idea. Not part of any app.
(The model, Gemini or an offline stand-in, is in offline_model.py.)

    serve(agent)               put an ADK agent behind an AG-UI endpoint, inside the notebook
    run(client, text)          one AG-UI run: send a RunAgentInput, return the streamed events
    show(events)               print the events as a readable table
    state_from(events)         rebuild the shared state from STATE_SNAPSHOT / STATE_DELTA events
    preview(messages)          draw A2UI messages as HTML in the notebook
"""

from __future__ import annotations

import html
import json
import uuid
import warnings

warnings.filterwarnings("ignore", message=".*httpx.*")  # before the imports: TestClient warns as it loads

from ag_ui_adk import ADKAgent, add_adk_fastapi_endpoint  # noqa: E402
from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from IPython.display import HTML  # noqa: E402


def serve(agent) -> TestClient:
    """The same three lines a real server uses, but the 'server' lives in this notebook."""
    app = FastAPI()
    add_adk_fastapi_endpoint(app, ADKAgent(adk_agent=agent, app_name="notebook", user_id="student",
                                           use_in_memory_services=True, use_thread_id_as_session_id=True), path="/agent")
    return TestClient(app)


def run(client: TestClient, text: str, thread_id: str = "thread-1") -> list[dict]:
    """POST one RunAgentInput to /agent and read the Server-Sent Events that come back."""
    body = {"threadId": thread_id, "runId": str(uuid.uuid4()), "state": {}, "tools": [], "context": [],
            "forwardedProps": {}, "messages": [{"id": str(uuid.uuid4()), "role": "user", "content": text}]}
    response = client.post("/agent", json=body, headers={"Accept": "text/event-stream"})
    response.raise_for_status()
    return [json.loads(line[5:]) for line in response.text.splitlines() if line.startswith("data:")]


def show(events: list[dict], width: int = 80) -> None:
    """One line per event: number, type, then its interesting fields."""
    for n, event in enumerate(events, 1):
        rest = {k: v for k, v in event.items() if k not in ("type", "threadId", "runId", "timestamp")}
        text = json.dumps(rest, ensure_ascii=False)
        print(f"{n:>2}  {event['type']:<22} {text[:width] + ('…' if len(text) > width else '')}")


def _set(data: dict, path: str, value) -> dict:
    """Put a value at a path like "/week/2" (the path "/" replaces everything)."""
    *parents, last = [p for p in path.split("/") if p] or [None]
    if last is None:
        return value
    node = data
    for key in parents:
        node = node.setdefault(key, {})
    node[last] = value
    return data


def state_from(events: list[dict]) -> dict:
    """What a client does: start from the snapshot, then apply each JSON Patch in order."""
    state: dict = {}
    for event in events:
        if event["type"] == "STATE_SNAPSHOT":
            state = event["snapshot"]
        for op in event.get("delta", []) if event["type"] == "STATE_DELTA" else []:
            state = _set(state, op["path"], op.get("value"))
    return state


def preview(messages: list[dict]) -> HTML:
    """A tiny A2UI renderer: apply the messages in order, then draw the tree from "root"."""
    components, data = {}, {}
    for msg in messages:
        for c in msg.get("updateComponents", {}).get("components", []):
            components[c["id"]] = c                     # add or replace by id
        if "updateDataModel" in msg:
            update = msg["updateDataModel"]
            data = _set(data, update.get("path", "/"), update["value"])

    def read(value):                                    # {"@path": "/temp"} -> the value in the data model
        if isinstance(value, dict) and "@path" in value:
            node = data
            for key in value["@path"].strip("/").split("/"):
                node = node[int(key)] if isinstance(node, list) else (node or {}).get(key)
            return node
        return value

    def say(value) -> str:                              # a bound value with no data yet shows as nothing
        return "" if read(value) is None else html.escape(str(read(value)))

    def draw(cid: str) -> str:
        c = components.get(cid)
        if c is None:
            return '<i style="color:#888">(waiting for components)</i>'
        kind = c["component"]
        if kind in ("Column", "Row"):
            flow = "column" if kind == "Column" else "row"
            return f'<div style="display:flex;flex-direction:{flow};gap:6px">{"".join(draw(k) for k in c["children"])}</div>'
        if kind == "Card":
            return f'<div style="border:1px solid #a68bff;border-radius:12px;padding:12px 16px;max-width:340px">{draw(c["child"])}</div>'
        if kind == "Button":
            return f'<button style="background:#7656ee;color:#fff;border:0;border-radius:8px;padding:6px 12px">{draw(c["child"])}</button>'
        if kind == "CheckBox":
            ticked = "checked" if read(c["value"]) else ""
            return f'<label><input type="checkbox" disabled {ticked}> {say(c["label"])}</label>'
        if kind == "Text":
            size = "font-size:12px;opacity:.7" if c.get("variant") == "caption" else ""
            return f'<span style="{size}">{say(c["text"])}</span>'
        return f'<b style="color:#e5484d">Refused unknown component "{html.escape(kind)}"</b>'

    return HTML(draw("root"))
