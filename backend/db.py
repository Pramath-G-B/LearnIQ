import os
from pathlib import Path
import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / '.env')

def get_connection():
    return psycopg.connect(os.environ['DATABASE_URL'], row_factory=dict_row, connect_timeout=5)

def get_question(question_id):
    with get_connection() as conn:
        return conn.execute('''SELECT q.*, c.name AS concept FROM questions q
            JOIN concepts c ON c.id=q.concept_id WHERE q.id=%s''', (question_id,)).fetchone()

def get_parent_attempt(question_id, parent_attempt_id=None, reassessment_question=None):
    with get_connection() as conn:
        if parent_attempt_id is not None:
            return conn.execute('SELECT * FROM attempts WHERE id=%s AND question_id=%s', (parent_attempt_id, question_id)).fetchone()
        return conn.execute('''SELECT * FROM attempts WHERE question_id=%s AND reassessment_question=%s
            ORDER BY id DESC LIMIT 1''', (question_id, reassessment_question)).fetchone()

def get_session():
    with get_connection() as conn:
        concepts = conn.execute('SELECT id AS concept_id, name AS concept, mastery_score FROM concepts ORDER BY id').fetchall()
        for c in concepts:
            c['questions'] = conn.execute('SELECT id AS question_id, question_text AS question FROM questions WHERE concept_id=%s ORDER BY id', (c['concept_id'],)).fetchall()
        return {'concepts': concepts}

def calculate_mastery(old, score, is_reassessment=False):
    weight = 0.7 if is_reassessment else 0.6
    return round((1-weight)*old + weight*score, 2)

def save_attempt(request, result, parent_attempt_id=None):
    # Connection context commits both writes together; exceptions roll both back.
    with get_connection() as conn:
        concept = conn.execute('SELECT mastery_score FROM concepts WHERE id=%s FOR UPDATE', (request.concept_id,)).fetchone()
        new = calculate_mastery(concept['mastery_score'], result.score, request.is_reassessment)
        row = conn.execute('''INSERT INTO attempts(question_id,parent_attempt_id,student_answer,score,similarity_score,
            rubric_hits,missing_points,misconception_tags,explanation,reassessment_question,reassessment_reference,
            reassessment_rubric,is_reassessment,updated_mastery)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id''',
            (request.question_id,parent_attempt_id,request.student_answer,result.score,result.similarity_score,
            Jsonb(result.rubric_hits),Jsonb(result.missing_points),Jsonb(result.misconception_tags),result.explanation,
            result.reassessment_question,result.reassessment_reference,
            Jsonb(result.reassessment_rubric) if result.reassessment_rubric is not None else None,
            request.is_reassessment,new)).fetchone()
        conn.execute('UPDATE concepts SET mastery_score=%s WHERE id=%s', (new,request.concept_id))
        return row['id'], new

def get_progress():
    with get_connection() as conn:
        concepts = conn.execute('SELECT id AS concept_id,name AS concept,mastery_score FROM concepts ORDER BY id').fetchall()
        recent = conn.execute('''SELECT a.id AS attempt_id,c.name AS concept,a.question_id,a.score,a.similarity_score,
            a.rubric_hits,a.missing_points,a.misconception_tags,a.explanation,a.reassessment_question,
            a.updated_mastery,a.is_reassessment,a.created_at FROM attempts a JOIN questions q ON q.id=a.question_id
            JOIN concepts c ON c.id=q.concept_id ORDER BY a.id DESC LIMIT 10''').fetchall()
        tags = conn.execute('''SELECT t.tag,COUNT(*) AS count FROM attempts a
            CROSS JOIN LATERAL (SELECT DISTINCT value AS tag FROM jsonb_array_elements_text(a.misconception_tags)) t
            GROUP BY t.tag ORDER BY count DESC,t.tag LIMIT 5''').fetchall()
        return {'concepts':concepts,'recent_attempts':recent,'top_misconception_tags':tags}
