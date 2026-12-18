import os
import re

import httpx
from fastapi import HTTPException


def generate(history, prompt):
    model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
    if not re.fullmatch(r"[A-Za-z0-9._-]+", model):
        raise HTTPException(503, "Check GEMINI_MODEL in Backend/.env.")
    contents = [
        {"role": "model" if role == "assistant" else "user", "parts": [{"text": text}]}
        for role, text in history + [("user", prompt)]
    ]
    try:
        response = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]},
            json={"contents": contents}, timeout=90,
        )
        if response.status_code == 429:
            raise HTTPException(429, "Gemini quota or rate limit reached. Please try later.")
        response.raise_for_status()
        parts = response.json()["candidates"][0]["content"]["parts"]
        answer = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
    except httpx.TimeoutException:
        raise HTTPException(504, "Gemini timed out. Please retry.") from None
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"Gemini returned HTTP {exc.response.status_code}. Check the API key and model.") from None
    except (httpx.HTTPError, KeyError, IndexError, ValueError, TypeError, AttributeError):
        raise HTTPException(502, "No usable response from Gemini. Please retry.") from None
    if not answer:
        raise HTTPException(502, "Gemini returned no text. Try another prompt.")
    return answer
