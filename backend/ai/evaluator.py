# Computes cosine similarity using embeddinggemma against the reference answer and checks rubric points via embedding similarity + token overlap so you get deterministic similarity_score, score, rubric_hits, and missing_points.
import math
import re
from typing import Any
from .ollama_client import embed_text


def cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    sim = dot / (norm_a * norm_b)
    return max(0.0, min(1.0, round(sim, 4)))


def _tokenize(text: str) -> set[str]:
    stop = {
        "the", "and", "for", "with", "that", "this", "from", "into", "when",
        "what", "does", "how", "are", "is", "in", "of", "to", "a", "an", "by"
    }
    tokens = {w.lower() for w in re.findall(r"[a-zA-Z0-9_-]{2,}", text or "")}
    return tokens - stop


CONTRAST_MARKERS = {
    "distinct", "differ", "differs", "difference", "different",
    "unlike", "whereas", "while", "separate", "separately",
    "instead", "versus", "vs", "not", "rather"
}

CONTRADICTION_PATTERNS = [
    r"\budp\b.*\b(guarantees?|reliable|ordered)\b",
    r"\budp\b.*\bconnection[- ]?oriented\b",
    r"\btcp\b.*\bconnectionless\b",
    r"\bboth\b.*\bestablish a connection\b",
]


def _has_contradiction(text: str) -> bool:
    low = (text or "").lower()
    return any(re.search(pat, low) for pat in CONTRADICTION_PATTERNS)


def _split_sentences(text: str) -> list[str]:
    parts = [s.strip() for s in re.split(r"[.!?;]+", text or "") if s.strip()]
    return parts if parts else [text.strip()]


def evaluate_answer(
    student_answer: str,
    reference_answer: str,
    rubric_points: list[str],
) -> dict[str, Any]:
    clean_answer = (student_answer or "").strip()
    if not clean_answer:
        return {
            "score": 0.0,
            "similarity_score": 0.0,
            "rubric_hits": [],
            "missing_points": list(rubric_points),
        }

    ans_vec = embed_text(clean_answer)
    ref_vec = embed_text(reference_answer)
    similarity_score = cosine_similarity(ans_vec, ref_vec)

    sentences = _split_sentences(clean_answer)
    sent_vecs = [embed_text(s) for s in sentences] if ans_vec else []

    ans_tokens = _tokenize(clean_answer)
    has_contrast = bool(ans_tokens & CONTRAST_MARKERS)

    hits: list[str] = []
    missing: list[str] = []

    for point in rubric_points:
        pt_tokens = _tokenize(point)
        overlap_ratio = (len(ans_tokens & pt_tokens) / len(pt_tokens)) if pt_tokens else 0.0

        pt_vec = embed_text(point) if ans_vec else []
        full_sim = cosine_similarity(ans_vec, pt_vec) if pt_vec else 0.0
        best_sent_sim = max(
            (cosine_similarity(sv, pt_vec) for sv in sent_vecs if sv),
            default=0.0,
        )
        pt_sim = max(full_sim, best_sent_sim)

        requires_contrast = bool(pt_tokens & {"distinct", "differ", "distinguishes", "separate", "versus", "vs"})
        if requires_contrast and not has_contrast:
            missing.append(point)
            continue

        is_short_rubric = len(pt_tokens) <= 4
        sim_floor = 0.42 if is_short_rubric else 0.48
        overlap_floor = 0.40 if is_short_rubric else 0.45

        if pt_sim >= sim_floor or (pt_sim >= 0.35 and overlap_ratio >= overlap_floor):
            hits.append(point)
        else:
            missing.append(point)

    rubric_ratio = (len(hits) / len(rubric_points)) if rubric_points else similarity_score
    combined = (0.45 * similarity_score) + (0.55 * rubric_ratio)
    score = round(max(0.0, min(1.0, combined)), 2)

    if _has_contradiction(clean_answer):
        score = min(score, 0.55)

    return {
        "score": score,
        "similarity_score": round(similarity_score, 2),
        "rubric_hits": hits,
        "missing_points": missing,
    }