// All backend communication lives here. Shapes follow the backend's schemas.py.
//
//   GET  /session  -> { concepts: [{ concept_id, concept, mastery_score,
//                        questions: [{ question_id, question }] }] }
//   POST /evaluate <- { concept_id, question_id, student_answer, is_reassessment }
//                     follow-ups also send parent_attempt_id, reassessment_question
//   GET  /progress -> { concepts, recent_attempts, top_misconception_tags }

const env = import.meta.env ?? {};
export const USE_MOCK = env.VITE_USE_MOCK !== "false";
const BASE_URL = env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const TIMEOUT_MS = 180_000; // local LLM calls can be slow

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === "TimeoutError") {
      throw new Error("The server took too long to respond. Check Ollama and try again.");
    }
    throw new Error(
      `Could not reach the backend at ${BASE_URL}. Check that FastAPI is running and CORS allows this page.`
    );
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = Array.isArray(body?.detail)
      ? body.detail.map((d) => d.msg).join("; ")
      : toText(body?.detail);
    const hints = {
      422: "The backend rejected the request format.",
      502: "AI evaluation failed. Check that Ollama is running.",
      503: "Check that PostgreSQL is running.",
    };
    throw new Error(`Error ${res.status} on ${path}. ${hints[res.status] ?? ""} ${detail.slice(0, 300)}`);
  }
  try {
    return await res.json();
  } catch {
    throw new Error(`Backend sent invalid JSON on ${path}.`);
  }
}

// Defensive cleanup, so odd data cannot crash the screen.
const toNumber = (v, min = 0) =>
  v === null || v === undefined || v === "" || !Number.isFinite(Number(v))
    ? null
    : Math.min(1, Math.max(min, Number(v)));
const toList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
const toText = (v) => (typeof v === "string" ? v.trim() : "");

function requireConcepts(data, path) {
  if (!Array.isArray(data?.concepts)) {
    throw new Error(`Unexpected reply from ${path}: "concepts" list is missing.`);
  }
  return data.concepts;
}

const masteryMap = (concepts) =>
  Object.fromEntries(concepts.map((c) => [c.concept, toNumber(c.mastery_score) ?? 0]));

export async function fetchSession() {
  const data = USE_MOCK ? await mockSession() : await request("/session");
  const concepts = requireConcepts(data, "/session");
  const questions = concepts.flatMap((c) =>
    (c.questions ?? []).map((q) => ({
      question_id: q.question_id,
      question: q.question,
      concept_id: c.concept_id,
      concept: c.concept,
    }))
  );
  return { questions, mastery: masteryMap(concepts) };
}

export async function fetchProgress() {
  const data = USE_MOCK ? await mockProgress() : await request("/progress");
  const recent = Array.isArray(data?.recent_attempts) ? data.recent_attempts : [];
  return {
    mastery: masteryMap(requireConcepts(data, "/progress")),
    recentAttempts: [...recent]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5),
    topTags: Array.isArray(data?.top_misconception_tags) ? data.top_misconception_tags : [],
  };
}

// Pass parent ({ attempt_id, reassessment_question }) only for a follow-up.
export async function evaluateAnswer({ question, answer, parent }) {
  const payload = {
    concept_id: question.concept_id,
    question_id: question.question_id,
    student_answer: answer.trim(),
    is_reassessment: Boolean(parent),
    ...(parent && {
      parent_attempt_id: parent.attempt_id,
      reassessment_question: parent.reassessment_question,
    }),
  };
  const data = USE_MOCK
    ? await mockEvaluate(payload)
    : await request("/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
  const score = toNumber(data?.score);
  if (score === null) throw new Error("The backend reply has no valid score. Please try again.");
  return {
    attempt_id: data.attempt_id,
    concept: toText(data.concept),
    score,
    similarity_score: toNumber(data.similarity_score, -1),
    rubric_hits: toList(data.rubric_hits),
    missing_points: toList(data.missing_points),
    misconception_tags: toList(data.misconception_tags),
    explanation: toText(data.explanation),
    // not trimmed: the backend compares this text exactly on the follow-up
    reassessment_question:
      typeof data.reassessment_question === "string" ? data.reassessment_question : "",
    updated_mastery: toNumber(data.updated_mastery),
  };
}

/* ---------- Mock backend: fake results for building and testing the UI ---------- */

const MOCK_QUESTIONS = [
  [1, "Congestion Control", "What is TCP congestion control and why is it needed?"],
  [2, "Congestion Control", "How does slow start grow the congestion window?"],
  [3, "Flow Control", "What problem does TCP flow control solve?"],
  [4, "Flow Control", "How does the receive window limit the sender?"],
  [5, "Networking Basics", "How do TCP and UDP differ?"],
  [6, "Networking Basics", "What is the role of an IP address compared with a port number?"],
].map(([question_id, concept, question]) => ({ question_id, concept, question }));

const CONCEPT_NAMES = ["Congestion Control", "Flow Control", "Networking Basics"];
const mockMastery = Object.fromEntries(CONCEPT_NAMES.map((name) => [name, 0]));
const mockAttempts = []; // newest first
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const mockConcepts = () =>
  CONCEPT_NAMES.map((concept, i) => ({
    concept_id: i + 1,
    concept,
    mastery_score: mockMastery[concept],
  }));

async function mockSession() {
  await wait(300);
  return {
    concepts: mockConcepts().map((c) => ({
      ...c,
      questions: MOCK_QUESTIONS.filter((q) => q.concept === c.concept),
    })),
  };
}

async function mockProgress() {
  const counts = {};
  mockAttempts.forEach((a) =>
    a.misconception_tags.forEach((tag) => (counts[tag] = (counts[tag] ?? 0) + 1))
  );
  return {
    concepts: mockConcepts(),
    recent_attempts: mockAttempts,
    top_misconception_tags: Object.entries(counts).map(([tag, count]) => ({ tag, count })),
  };
}

// NOT real grading: answers of 20+ words "pass", shorter ones are "weak".
async function mockEvaluate({ question_id, student_answer, is_reassessment }) {
  await wait(1200);
  const { concept } = MOCK_QUESTIONS.find((q) => q.question_id === question_id);
  const passed = student_answer.split(/\s+/).length >= 20;
  const score = passed ? 0.85 : 0.45;
  mockMastery[concept] = 0.4 * mockMastery[concept] + 0.6 * score;
  const points = ["Sample rubric point A", "Sample rubric point B"];
  const result = {
    attempt_id: mockAttempts.length + 1,
    concept,
    score,
    similarity_score: passed ? 0.88 : 0.62,
    rubric_hits: passed ? points : [],
    missing_points: passed ? [] : points,
    misconception_tags: passed ? [] : ["flow_vs_congestion_confusion"],
    explanation: passed
      ? "Sample feedback: your answer covers the key points."
      : "Sample feedback: flow control protects a slow receiver; congestion control protects the network.",
    reassessment_question: "How does TCP adjust cwnd when packet loss signals congestion?",
    updated_mastery: mockMastery[concept],
  };
  mockAttempts.unshift({
    ...result,
    question_id,
    is_reassessment,
    created_at: new Date().toISOString(),
  });
  return result;
}
