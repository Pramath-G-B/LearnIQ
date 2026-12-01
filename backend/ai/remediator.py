#Calls qwen3.5:9b to classify misconceptions from a controlled list, write a short targeted explanation of why points were missed, and generate one reassessment question targeting the weak sub-concept.
import re
from typing import Any
from .ollama_client import chat_json

MISCONCEPTION_DESCRIPTIONS = {
    "flow_vs_congestion_confusion": "Confuses receiver protection with network congestion prevention.",
    "cwnd_vs_rwnd_confusion": "Confuses the congestion window with the receiver advertised window.",
    "packet_loss_assumed_only_corruption": "Incorrectly assumes packet loss occurs only because of data corruption.",
    "window_sizing_formula_error": "Uses an incorrect window sizing formula.",
    "layer_or_protocol_role_confusion": "Confuses the responsibilities of network layers or protocols.",
    "incomplete_mechanism_explanation": "Fails to explain essential steps of the requested mechanism.",
}

ALLOWED_MISCONCEPTIONS = [
    "flow_vs_congestion_confusion",
    "cwnd_vs_rwnd_confusion",
    "packet_loss_assumed_only_corruption",
    "window_sizing_formula_error",
    "layer_or_protocol_role_confusion",
    "incomplete_mechanism_explanation",
]

SYSTEM_PROMPT = """You are a concise Computer Networks tutor grading a student's answer.
Return ONLY valid JSON with these exact keys:
- "misconception_tags": array of 0 to 2 strings chosen ONLY from ALLOWED_MISCONCEPTIONS
- "explanation": 1-2 short sentences explaining what was missing or misunderstood and why it matters
- "reassessment_question": one natural, standalone question testing the missing concept without copying rubric wording verbatim
Do not include markdown or extra keys."""


def _clean_point(point: str) -> str:
    cleaned = re.sub(
        r"^(identifies?|explains?|distinguishes?|describes?|states?|lists?|mentions?)\s+",
        "",
        (point or "").strip(),
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"\s+as\s+", " ", cleaned, count=1, flags=re.IGNORECASE)
    return cleaned.strip(" .")


def generate_remediation(
    concept_name: str,
    question_text: str,
    student_answer: str,
    missing_points: list[str],
    score: float,
) -> dict[str, Any]:
    if score >= 0.8 and not missing_points:
        return {
            "misconception_tags": [],
            "explanation": f"Strong answer covering key mechanics of {concept_name}.",
            "reassessment_question": f"What trade-off does {concept_name} make, and how does TCP handle an edge case?",
        }

    cleaned_points = [_clean_point(p) for p in missing_points if _clean_point(p)]
    lead_gap = cleaned_points[0] if cleaned_points else f"core mechanics of {concept_name}"

    fallback = {
        "misconception_tags": ["incomplete_mechanism_explanation"] if score < 0.75 else [],
        "explanation": (
            f"You missed key details around {', '.join(cleaned_points[:2])}. "
            f"In {concept_name}, connect sender behavior directly to network or receiver state."
            if cleaned_points
            else f"Clarify how {concept_name} works in practice and what triggers state changes."
        ),
        "reassessment_question": (
            f"In {concept_name}, how does {lead_gap} work and why is it important?"
        ),
    }

    user_prompt = (
        f"Sub-concept: {concept_name}\n"
        f"Question: {question_text}\n"
        f"Student answer: {student_answer}\n"
        f"Score (0-1): {score}\n"
        f"Key gaps to address: {cleaned_points}\n"
        f"ALLOWED_MISCONCEPTIONS: {ALLOWED_MISCONCEPTIONS}"
    )

    result = chat_json(SYSTEM_PROMPT, user_prompt, fallback=fallback)

    raw_tags = result.get("misconception_tags")
    tags = (
        [t for t in raw_tags if isinstance(t, str) and t in ALLOWED_MISCONCEPTIONS][:2]
        if isinstance(raw_tags, list)
        else fallback["misconception_tags"]
    )
    explanation = (
        result.get("explanation").strip()
        if isinstance(result.get("explanation"), str) and result.get("explanation").strip()
        else fallback["explanation"]
    )
    reassessment_q = (
        result.get("reassessment_question").strip()
        if isinstance(result.get("reassessment_question"), str)
        and result.get("reassessment_question").strip()
        else fallback["reassessment_question"]
    )

    return {
        "misconception_tags": tags,
        "explanation": explanation,
        "reassessment_question": reassessment_q,
    }