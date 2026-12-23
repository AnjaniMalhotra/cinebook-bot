"""Step 11 · Rules enforced in code, not left to the model.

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


def _as_dict(result: Any) -> dict:
    """The browser's answer as a dict. It usually arrives as {"result": "<a JSON string>"}."""
    if isinstance(result.get("result"), str):
        try:
            result = json.loads(result["result"])
        except json.JSONDecodeError:
            return {}
    return result if isinstance(result, dict) else {}


def _latest_answer(tool_context: ToolContext) -> Optional[dict]:
    """The most recent answer the browser gave to confirm_payment, or None if it was never asked."""
    for event in reversed(tool_context.session.events):  # newest first
        for part in (event.content.parts or []) if event.content else []:
            response = part.function_response
            if response and response.name == CONFIRM_TOOL:
                return _as_dict(response.response or {})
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
