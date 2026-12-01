import logging
import os
import psycopg
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from . import db
from .schemas import EvaluateRequest, EvaluateResponse, PipelineResult, SessionResponse, ProgressResponse
from .ai import run_evaluation_pipeline as ai_run_evaluation_pipeline

app = FastAPI(title='LearnIQ API')
app.add_middleware(CORSMiddleware, allow_origins=[
    'http://localhost:5173','http://localhost:3000',
    'http://127.0.0.1:5173','http://127.0.0.1:3000'],
    allow_methods=['GET','POST'], allow_headers=['*'])
log = logging.getLogger(__name__)

@app.exception_handler(psycopg.Error)
async def database_error(request: Request, exc: psycopg.Error):
    log.error('Database error: %s', type(exc).__name__)
    return JSONResponse(status_code=503, content={'detail':'Database operation failed'})

@app.get('/session', response_model=SessionResponse)
def session():
    return db.get_session()

@app.get('/progress', response_model=ProgressResponse)
def progress():
    return db.get_progress()

def evaluate_pipeline(
    concept_name: str,
    question: str,
    student_answer: str,
    reference_answer: str,
    rubric_points: list[str],
):
    if os.getenv("MOCK_AI", "false").lower() == "true":
        hits = [p for p in rubric_points if p.lower() in student_answer.lower()]
        missing = [p for p in rubric_points if p not in hits]
        score = len(hits) / max(1, len(rubric_points))
        return {
            "score": score,
            "similarity_score": score,
            "rubric_hits": hits,
            "missing_points": missing,
            "misconception_tags": [],
            "explanation": "MOCK: exact phrase matching only; not an AI assessment.",
            "reassessment_question": question,
            "reassessment_reference": reference_answer,
            "reassessment_rubric": rubric_points,
        }

    raw = ai_run_evaluation_pipeline(
        concept_name=concept_name,
        question_text=question,
        reference_answer=reference_answer,
        rubric_points=rubric_points,
        student_answer=student_answer,
    )
    return {
        **raw,
        "reassessment_reference": raw.get("reassessment_reference") or reference_answer,
        "reassessment_rubric": raw.get("reassessment_rubric") or rubric_points,
    }
@app.post('/evaluate', response_model=EvaluateResponse)
def evaluate(request: EvaluateRequest):
    q = db.get_question(request.question_id)
    if not q:
        raise HTTPException(404,'Question not found')
    if q['concept_id'] != request.concept_id:
        raise HTTPException(400,'Question does not belong to concept')
    question, reference, rubric = q['question_text'], q['reference_answer'], q['rubric_points']
    parent_id = None
    if request.is_reassessment:
        parent = db.get_parent_attempt(
            request.question_id, request.parent_attempt_id, request.reassessment_question
        )
        if not parent:
            raise HTTPException(404, "Reassessment not found")
        if request.reassessment_question and request.reassessment_question != parent["reassessment_question"]:
            raise HTTPException(400, "Reassessment question mismatch")
        question = parent["reassessment_question"]
        reference = parent["reassessment_reference"] or reference
        rubric = parent["reassessment_rubric"] or rubric
        parent_id = parent["id"]

    try:
        result = PipelineResult.model_validate(
            evaluate_pipeline(q["concept"], question, request.student_answer, reference, rubric)
        )
    except Exception as exc:
        log.error('Evaluation pipeline failed: %s',type(exc).__name__)
        raise HTTPException(502,'Evaluation pipeline unavailable or returned invalid data') from exc
    attempt_id, mastery = db.save_attempt(request,result,parent_id)
    return EvaluateResponse(attempt_id=attempt_id,concept=q['concept'],updated_mastery=mastery,
        **result.model_dump(exclude={'reassessment_reference','reassessment_rubric'}))
