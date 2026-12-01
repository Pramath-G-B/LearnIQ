from typing import Any
from .evaluator import evaluate_answer
from .remediator import generate_remediation


def run_evaluation_pipeline(
    concept_name: str,
    question_text: str,
    reference_answer: str,
    rubric_points: list[str],
    student_answer: str,
) -> dict[str, Any]:
    if not (student_answer or "").strip():
        return {
            "score": 0.0,
            "similarity_score": 0.0,
            "rubric_hits": [],
            "missing_points": list(rubric_points),
            "misconception_tags": [],
            "explanation": f"No answer provided yet. Explain the core idea behind {concept_name}.",
            "reassessment_question": question_text,
        }

    eval_out = evaluate_answer(
        student_answer=student_answer,
        reference_answer=reference_answer,
        rubric_points=rubric_points,
    )
    rem_out = generate_remediation(
        concept_name=concept_name,
        question_text=question_text,
        student_answer=student_answer,
        missing_points=eval_out["missing_points"],
        score=eval_out["score"],
    )
    return {
        "score": eval_out["score"],
        "similarity_score": eval_out["similarity_score"],
        "rubric_hits": eval_out["rubric_hits"],
        "missing_points": eval_out["missing_points"],
        "misconception_tags": rem_out["misconception_tags"],
        "explanation": rem_out["explanation"],
        "reassessment_question": rem_out["reassessment_question"],
    }