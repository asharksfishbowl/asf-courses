"""
ASF Courses — content processing stubs.

FastAPI service for markdown validation, outline extraction, and lesson
summarization. Endpoints return structured stub responses ready to wire
to real NLP / LLM processors later.
"""

from __future__ import annotations

import re
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="ASF Courses Content API",
    description="Content processing stubs for the ASF Courses LMS",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class MarkdownPayload(BaseModel):
    markdown: str = Field(..., min_length=1, description="Lesson body markdown")
    title: str | None = None


class ValidateResponse(BaseModel):
    valid: bool
    word_count: int
    heading_count: int
    issues: list[str]
    status: str = "stub"


class OutlineHeading(BaseModel):
    level: int
    text: str


class OutlineResponse(BaseModel):
    title: str | None
    headings: list[OutlineHeading]
    estimated_minutes: int
    status: str = "stub"


class SummarizeResponse(BaseModel):
    summary: str
    key_points: list[str]
    status: str = "stub"


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "asf-courses-content", "version": "0.1.0"}


@app.post("/process/validate", response_model=ValidateResponse)
def validate_markdown(payload: MarkdownPayload) -> ValidateResponse:
    text = payload.markdown.strip()
    words = re.findall(r"\b\w+\b", text)
    headings = re.findall(r"^#{1,6}\s+.+$", text, re.MULTILINE)
    issues: list[str] = []
    if len(words) < 40:
        issues.append("Lesson body is short; aim for at least ~40 words of instructional copy.")
    if not headings:
        issues.append("No markdown headings found; add at least one H1 or H2 for structure.")
    if "TODO" in text or "FIXME" in text:
        issues.append("Unresolved TODO/FIXME markers present.")
    return ValidateResponse(
        valid=len(issues) == 0,
        word_count=len(words),
        heading_count=len(headings),
        issues=issues,
    )


@app.post("/process/outline", response_model=OutlineResponse)
def extract_outline(payload: MarkdownPayload) -> OutlineResponse:
    headings: list[OutlineHeading] = []
    for match in re.finditer(r"^(#{1,6})\s+(.+)$", payload.markdown, re.MULTILINE):
        headings.append(OutlineHeading(level=len(match.group(1)), text=match.group(2).strip()))
    words = len(re.findall(r"\b\w+\b", payload.markdown))
    # Rough reading-time estimate (~200 wpm) with a floor for short stubs.
    estimated = max(3, round(words / 200 * 60 / 5) or 3)
    return OutlineResponse(
        title=payload.title,
        headings=headings,
        estimated_minutes=estimated,
    )


@app.post("/process/summarize", response_model=SummarizeResponse)
def summarize_lesson(payload: MarkdownPayload) -> SummarizeResponse:
    """Stub summarizer: first paragraph + extracted list/heading bullets."""
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", payload.markdown) if p.strip()]
    if not paragraphs:
        raise HTTPException(status_code=400, detail="Empty markdown")

    first = re.sub(r"^#+\s*", "", paragraphs[0]).strip()
    summary = first if len(first) <= 280 else first[:277] + "…"

    key_points: list[str] = []
    for line in payload.markdown.splitlines():
        stripped = line.strip()
        if stripped.startswith(("- ", "* ", "1. ", "2. ", "3. ")):
            point = re.sub(r"^(\d+\.\s+|[-*]\s+)", "", stripped)
            if point and point not in key_points:
                key_points.append(point)
        if len(key_points) >= 5:
            break

    if not key_points:
        for h in re.finditer(r"^#{2,3}\s+(.+)$", payload.markdown, re.MULTILINE):
            key_points.append(h.group(1).strip())
            if len(key_points) >= 3:
                break

    if not key_points:
        key_points = ["Review the lesson body and extract teaching points in a future processor."]

    return SummarizeResponse(
        summary=f"[stub] {summary}",
        key_points=key_points,
    )


@app.get("/")
def root() -> dict[str, Any]:
    return {
        "service": "asf-courses-content",
        "tagline": "Ship skills, not slides",
        "endpoints": [
            "GET /health",
            "POST /process/validate",
            "POST /process/outline",
            "POST /process/summarize",
        ],
    }
