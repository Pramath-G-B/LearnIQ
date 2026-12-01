#Handles calls to Ollama (embeddinggemma via /api/embed and qwen3.5:9b via /api/chat), 
#strips markdown fences if present, and returns safe fallbacks if the model times out or outputs invalid JSON.
import json
import os
import re
from typing import Any
import httpx

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
CHAT_MODEL = os.getenv("CHAT_MODEL", "qwen3.5:9b")
EMBED_MODEL = os.getenv("EMBED_MODEL", "embeddinggemma")


def embed_text(text: str, model: str = EMBED_MODEL, timeout: float = 30.0) -> list[float]:
    clean = (text or "").strip()
    if not clean:
        return []
    try:
        with httpx.Client(timeout=timeout) as client:
            resp = client.post(
                f"{OLLAMA_BASE_URL}/api/embed",
                json={"model": model, "input": clean},
            )
            resp.raise_for_status()
            data = resp.json()
            embeddings = data.get("embeddings") or []
            return embeddings[0] if embeddings else []
    except Exception:
        return []


def _extract_json_object(raw: str) -> dict[str, Any] | None:
    if not raw:
        return None
    cleaned = re.sub(r"```(?:json)?\s*", "", raw.strip(), flags=re.IGNORECASE)
    cleaned = re.sub(r"```", "", cleaned).strip()
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if not match:
            return None
        try:
            parsed = json.loads(match.group(0))
            return parsed if isinstance(parsed, dict) else None
        except json.JSONDecodeError:
            return None


def chat_json(
    system_prompt: str,
    user_prompt: str,
    fallback: dict[str, Any],
    model: str = CHAT_MODEL,
    timeout: float = 120.0,
) -> dict[str, Any]:
    payload = {
        "model": model,
        "stream": False,
        "think": False,
        "format": "json",
        "keep_alive": "15m",
        "options": {
            "temperature": 0.2,
            "num_predict": 450,
        },
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    try:
        with httpx.Client(timeout=timeout) as client:
            resp = client.post(f"{OLLAMA_BASE_URL}/api/chat", json=payload)
            resp.raise_for_status()
            content = ((resp.json().get("message") or {}).get("content")) or ""
            parsed = _extract_json_object(content)
            if parsed is None:
                print(f"[ollama_client] JSON parse failed. Raw content: {content[:300]}")
                return fallback
            return parsed
    except Exception as exc:
        print(f"[ollama_client] chat_json error ({type(exc).__name__}): {exc}")
        return fallback