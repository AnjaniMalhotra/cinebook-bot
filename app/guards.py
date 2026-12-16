"""Rules enforced in code, not left to the model.

The instruction asks the model to get the customer's confirmation before
booking. This guard makes sure of it: book_tickets is blocked unless the
customer approved confirm_payment (a browser-side tool) for the current total.

It stops a model from skipping a step. It is not a payment check: a real
business would also verify the customer and the payment provider's result.
"""

from __future__ import annotations

import json
from typing import Any, Optional

from google.adk.tools.base_tool import BaseTool
from google.adk.tools.tool_context import ToolContext

CONFIRM_TOOL = "confirm_payment"  # declared by the browser, see web/assistant.js
PROTECTED_TOOLS = {"book_tickets"}


def _latest_answer(tool_context: ToolContext) -> Optional[dict]:
    """The most recent answer the browser gave to confirm_payment, if any."""
    for event in reversed(tool_context.session.events):
        parts = event.content.parts if event.content and event.content.parts else []
        for part in parts:
            response = part.function_response
            if response is None or response.name != CONFIRM_TOOL:
                continue
            result: Any = response.response or {}
            if isinstance(result.get("result"), str):  # the browser sent a JSON string
                try:
                    result = json.loads(result["result"])
                except json.JSONDecodeError:
                    return {}
            return result if isinstance(result, dict) else {}
    return None


def require_payment_confirmation(tool: BaseTool, args: dict, tool_context: ToolContext) -> Optional[dict]:
    """ADK before_tool_callback. Returning a dict skips the tool and becomes its result."""
    if tool.name not in PROTECTED_TOOLS:
        return None
    answer = _latest_answer(tool_context)
    if answer is None:
        return {"error": "Blocked: ask the customer with confirm_payment first."}
    if answer.get("approved") is not True:
        return {"error": "Blocked: the customer did not approve the payment."}
    if answer.get("total") != (tool_context.state.get("booking") or {}).get("total"):
        return {"error": "Blocked: the total changed after approval. Ask again with confirm_payment."}
    return None
