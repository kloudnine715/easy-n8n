from __future__ import annotations

import json
import logging
import os
from typing import Any, Generator

import httpx

from auto_n8n.config import Settings

logger = logging.getLogger(__name__)


def _build_request(
    messages: list[dict],
    settings: Settings,
    model: str | None = None,
    temperature: float = 0.2,
    json_mode: bool = False,
    stream: bool = False,
) -> tuple[str, dict[str, str], dict[str, Any], float]:
    """Build (url, headers, payload, timeout) for an OpenAI-compatible chat completion."""
    settings.inject_provider_keys()
    resolved_model = model or settings.llm_model

    if resolved_model.startswith("openai/"):
        resolved_model = resolved_model[len("openai/"):]

    api_base = os.getenv("OPENAI_API_BASE", "").rstrip("/")
    api_key = os.getenv("OPENAI_API_KEY", "")
    has_vision = any(isinstance(m.get("content"), list) for m in messages)

    url = f"{api_base}/chat/completions"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
    }

    payload: dict[str, Any] = {
        "model": resolved_model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": 32768,
        "stream": stream,
    }

    if json_mode:
        payload["response_format"] = {"type": "json_object"}

    timeout = 150.0 if has_vision else 120.0
    return url, headers, payload, timeout


def chat(
    *,
    messages: list[dict[str, str]],
    settings: Settings,
    model: str | None = None,
    temperature: float = 0.2,
    json_mode: bool = False,
) -> str:
    """Non-streaming: send request and return full text."""
    url, headers, payload, timeout = _build_request(
        messages, settings, model, temperature, json_mode, stream=False,
    )
    resp = httpx.post(url, json=payload, headers=headers, timeout=timeout)
    resp.raise_for_status()
    return resp.json()["choices"][0]["message"]["content"] or ""


def chat_stream(
    *,
    messages: list[dict],
    settings: Settings,
    model: str | None = None,
    temperature: float = 0.2,
    json_mode: bool = False,
) -> Generator[str, None, None]:
    """Streaming: yield text chunks as they arrive from the LLM."""
    url, headers, payload, timeout = _build_request(
        messages, settings, model, temperature, json_mode, stream=True,
    )
    with httpx.stream("POST", url, json=payload, headers=headers, timeout=timeout) as resp:
        resp.raise_for_status()
        for line in resp.iter_lines():
            if not line.startswith("data: "):
                continue
            data = line[6:]
            if data.strip() == "[DONE]":
                break
            try:
                chunk = json.loads(data)
                delta = chunk["choices"][0]["delta"].get("content")
                if delta:
                    yield delta
            except (json.JSONDecodeError, KeyError, IndexError):
                continue
