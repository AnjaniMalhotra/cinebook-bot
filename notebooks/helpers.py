"""Stand-ins for the notebooks. The weather app (weather_app/) does not use this file.

A real AG-UI app has three parts: a server, the agent, and a browser. A notebook only runs Python
cells: no server is running and no browser is listening. These helpers play those two missing parts
(serve = the server; run, show, state_from, preview = the browser), so students read only the agent.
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


# serve: stands in for the server (server.py). Wraps the agent in the AG-UI endpoint, in memory, no uvicorn.
def serve(agent) -> TestClient:
    """Give it an agent, get back a client to send messages to. Like weather_app/server.py, no port."""
    app = FastAPI()                                     # an empty web app
    add_adk_fastapi_endpoint(app, ADKAgent(adk_agent=agent, app_name="notebook", user_id="student",
                                           use_in_memory_services=True, use_thread_id_as_session_id=True), path="/agent")
    return TestClient(app)                              # talks to the app in memory, no uvicorn needed


# run: stands in for the browser sending a message. POSTs to /agent and collects the event stream.
def run(client: TestClient, text: str, thread_id: str = "thread-1") -> list[dict]:
    """Give it the client and your text, get back every streamed event: RUN_STARTED ... RUN_FINISHED."""
    body = {"threadId": thread_id, "runId": str(uuid.uuid4()), "state": {}, "tools": [], "context": [],
            "forwardedProps": {}, "messages": [{"id": str(uuid.uuid4()), "role": "user", "content": text}]}
    response = client.post("/agent", json=body, headers={"Accept": "text/event-stream"})
    response.raise_for_status()                         # stop here if the server answered with an error
    return [json.loads(line[5:]) for line in response.text.splitlines() if line.startswith("data:")]  # SSE


# show: stands in for the browser's event log. Prints each event on one readable line.
def show(events: list[dict], width: int = 80) -> None:
    """One line per event: number, type, useful fields (ids hidden), cut to `width` characters."""
    for n, event in enumerate(events, 1):
        rest = {k: v for k, v in event.items() if k not in ("type", "threadId", "runId", "timestamp")}
        text = json.dumps(rest, ensure_ascii=False)
        print(f"{n:>2}  {event['type']:<22} {text[:width] + ('…' if len(text) > width else '')}")


# _set: a small tool for state_from and preview. Puts one value at a path inside a dict.
def _set(data: dict, path: str, value) -> dict:
    """The path looks like "/week/2"; the path "/" means "replace everything"."""
    *parents, last = [p for p in path.split("/") if p] or [None]
    if last is None:
        return value
    node = data
    for key in parents:
        node = node.setdefault(key, {})
    node[last] = value
    return data


# state_from: stands in for the browser's STATE_SNAPSHOT/STATE_DELTA handling. Rebuilds the shared state.
def state_from(events: list[dict]) -> dict:
    """A STATE_SNAPSHOT gives the whole state, a STATE_DELTA changes one part; returns the final state."""
    state: dict = {}
    for event in events:
        if event["type"] == "STATE_SNAPSHOT":
            state = event["snapshot"]
        for op in event.get("delta", []) if event["type"] == "STATE_DELTA" else []:
            state = _set(state, op["path"], op.get("value"))
    return state


# preview: stands in for the browser's A2UI renderer. Draws the A2UI JSON as a small HTML card.
def preview(messages: list[dict]) -> HTML:
    """Keeps the components (by id) and the data model, then draws HTML starting from id "root"."""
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
