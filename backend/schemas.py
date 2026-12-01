from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict, model_validator

class EvaluateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    concept_id: int = Field(gt=0)
    question_id: int = Field(gt=0)
    student_answer: str = Field(min_length=1, max_length=10000)
    is_reassessment: bool = False
    reassessment_question: str | None = None
    parent_attempt_id: int | None = Field(default=None, gt=0)

    @model_validator(mode='after')
    def validate_reassessment(self):
        if not self.is_reassessment and (self.parent_attempt_id or self.reassessment_question):
            raise ValueError('Follow-up fields require is_reassessment=true')
        if self.is_reassessment and not (self.parent_attempt_id or self.reassessment_question):
            raise ValueError('Provide parent_attempt_id or reassessment_question')
        return self

class EvaluateResponse(BaseModel):
    attempt_id: int
    concept: str
    score: float = Field(ge=0, le=1)
    similarity_score: float = Field(ge=-1, le=1)
    rubric_hits: list[str]
    missing_points: list[str]
    misconception_tags: list[str]
    explanation: str
    reassessment_question: str
    updated_mastery: float = Field(ge=0, le=1)

class PipelineResult(BaseModel):
    score: float = Field(ge=0, le=1)
    similarity_score: float = Field(ge=-1, le=1)
    rubric_hits: list[str]
    missing_points: list[str]
    misconception_tags: list[str]
    explanation: str
    reassessment_question: str = Field(min_length=1)
    reassessment_reference: str | None = None
    reassessment_rubric: list[str] | None = None

class Question(BaseModel):
    question_id: int
    question: str

class Concept(BaseModel):
    concept_id: int
    concept: str
    mastery_score: float

class SessionConcept(Concept):
    questions: list[Question]

class SessionResponse(BaseModel):
    concepts: list[SessionConcept]

class RecentAttempt(EvaluateResponse):
    question_id: int
    is_reassessment: bool
    created_at: datetime

class TagCount(BaseModel):
    tag: str
    count: int

class ProgressResponse(BaseModel):
    concepts: list[Concept]
    recent_attempts: list[RecentAttempt]
    top_misconception_tags: list[TagCount]
