"""An offline stand-in for Gemini, so everything runs without an API key.

It is a real ADK model (a BaseLlm subclass), so ADK, ag-ui-adk, the tool and the
event stream all run for real. Only the "thinking" is a simple rule:
    a city in the message      -> call get_weather(city)
    a show_week button click   -> call get_weather(city, days=5)
    a tool result came back    -> reply with one sentence
"""

from __future__ import annotations

import json
import re
import uuid

from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.genai import types

NO_TOKENS = types.GenerateContentResponseUsageMetadata(prompt_token_count=0, candidates_token_count=0,
                                                        total_token_count=0)


class StandInModel(BaseLlm):
    model: str = "offline-stand-in"

    async def generate_content_async(self, llm_request, stream=False):
        part = llm_request.contents[-1].parts[-1]
        if part.function_response:  # the tool answered: say one sentence about it
            result = part.function_response.response or {}
            if result.get("week"):
                yield reply(f"Here are the next 5 days in {result.get('city')}: {', '.join(result['week'])}.")
                return
            yield reply(f"Tomorrow in {result.get('city')}: {result.get('sky', '').lower()}, {result.get('high_c')}°C.")
            return
        text = part.text or ""
        if text.startswith("A2UI action:"):  # a button click from the A2UI card
            action = json.loads(text.split(":", 1)[1])["action"]
            yield call("get_weather", {"city": action["context"]["city"], "days": 5})
            return
        city = re.search(r"\b(?:in|for|at)\s+([A-Za-z][A-Za-z ]*?)(?:\s+(?:today|tomorrow|this|next)\b|[?.!,]|$)", text)
        yield call("get_weather", {"city": city.group(1)}) if city else reply("Which city should I check?")


def call(name: str, args: dict) -> LlmResponse:
    function_call = types.FunctionCall(id=f"call-{uuid.uuid4().hex[:6]}", name=name, args=args)
    return LlmResponse(content=types.Content(role="model", parts=[types.Part(function_call=function_call)]),
                       usage_metadata=NO_TOKENS)


def reply(text: str) -> LlmResponse:
    return LlmResponse(content=types.Content(role="model", parts=[types.Part(text=text)]), usage_metadata=NO_TOKENS)
