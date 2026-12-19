"""Gemini if it's set up in .env, otherwise an offline stand-in, so every notebook runs without a key or cost.

    pick_model(decide, reply)   use as LlmAgent(model=pick_model(...))

The stand-in is a real ADK model class, so ADK, ag-ui-adk, the tools and every event run for real.
Only the decision is a simple rule you pass in:
    decide(text)   -> ("tool_name", {args}) to call a tool, or a string to just reply
    reply(result)  -> the sentence to say once the tool has answered
"""

from __future__ import annotations

import os
import uuid
from pathlib import Path
from typing import Callable

from dotenv import load_dotenv
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.genai import types

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def gemini_ready() -> bool:
    """Is Gemini set up in .env? Vertex AI needs a Cloud project; the Gemini API needs a key."""
    if os.getenv("GOOGLE_GENAI_USE_ENTERPRISE", "").lower() in ("true", "1"):
        return bool(os.getenv("GOOGLE_CLOUD_PROJECT"))
    return bool(os.getenv("GOOGLE_API_KEY"))


class StandIn(BaseLlm):
    """A pretend model: follows the decide/reply rules instead of thinking."""
    model: str = "offline-stand-in"
    decide: Callable
    reply: Callable

    async def generate_content_async(self, llm_request, stream=False):
        part = llm_request.contents[-1].parts[-1]
        if part.function_response:  # the tool answered: say one sentence about it
            yield _response(types.Part(text=self.reply(part.function_response.response or {})))
            return
        choice = self.decide(part.text or "")
        if isinstance(choice, str):
            yield _response(types.Part(text=choice))
            return
        name, args = choice
        call = types.FunctionCall(id=f"call-{uuid.uuid4().hex[:6]}", name=name, args=args)
        yield _response(types.Part(function_call=call))


def _response(part: types.Part) -> LlmResponse:
    usage = types.GenerateContentResponseUsageMetadata(prompt_token_count=0, candidates_token_count=0,
                                                       total_token_count=0)
    return LlmResponse(content=types.Content(role="model", parts=[part]), usage_metadata=usage)


def pick_model(decide: Callable, reply: Callable):
    """Gemini when it's set up; otherwise the stand-in."""
    if gemini_ready():
        return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    return StandIn(decide=decide, reply=reply)


print("Model:", "Gemini" if gemini_ready() else "offline stand-in (Gemini isn't set up in .env)")
