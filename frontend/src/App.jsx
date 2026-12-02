import { useEffect, useRef, useState } from "react";
import { USE_MOCK, evaluateAnswer, fetchProgress, fetchSession } from "./api.js";
import QuestionCard from "./components/QuestionCard.jsx";
import FeedbackPanel, { PASS_SCORE, needsFollowUp } from "./components/FeedbackPanel.jsx";
import ReassessmentBox from "./components/ReassessmentBox.jsx";
import MasteryBar from "./components/MasteryBar.jsx";
import WelcomeScreen from "./components/WelcomeScreen.jsx";
import ResultsScreen from "./components/ResultsScreen.jsx";

// State kept for each question, so switching questions does not lose work.
const EMPTY = { answer: "", result: null, retryAnswer: "", retryResult: null };
const NO_PROGRESS = { topTags: [], recentAttempts: [] };

export default function App() {
  const [screen, setScreen] = useState("welcome"); // "welcome" | "quiz" | "results"
  const [questions, setQuestions] = useState(null);
  const [mastery, setMastery] = useState({});
  const [progress, setProgress] = useState(NO_PROGRESS);
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState({}); // by question_id, for this round
  const [trails, setTrails] = useState({}); // mastery history by topic
  const [jump, setJump] = useState(null); // topic to highlight after a passed follow-up
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false); // allows only one evaluation request at a time

  // Reads saved progress from the backend.
  async function refreshProgress() {
    const saved = await fetchProgress();
    setMastery((prev) => ({ ...prev, ...saved.mastery }));
    setProgress(saved);
  }

  async function loadSession() {
    setError("");
    try {
      const session = await fetchSession();
      setQuestions(session.questions);
      setMastery(session.mastery);
    } catch (err) {
      setError(err.message);
      return;
    }
    try {
      await refreshProgress();
    } catch (err) {
      setError(`Questions loaded, but progress did not. ${err.message}`);
    }
  }

  useEffect(() => {
    loadSession();
  }, []);

  const question = questions?.[index];
  const attempt = attempts[question?.question_id] ?? EMPTY;
  const update = (changes, id = question.question_id) =>
    setAttempts((prev) => ({ ...prev, [id]: { ...(prev[id] ?? EMPTY), ...changes } }));

  async function submit(isRetry) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError("");
    setJump(null);
    try {
      const result = await evaluateAnswer({
        question,
        answer: isRetry ? attempt.retryAnswer : attempt.answer,
        parent: isRetry ? attempt.result : null,
      });
      update(isRetry ? { retryResult: result } : { result });

      const concept = result.concept || question.concept;
      const before = mastery[concept] ?? 0;
      const after = result.updated_mastery;
      if (after !== null) {
        setMastery((prev) => ({ ...prev, [concept]: after }));
        setTrails((prev) => ({ ...prev, [concept]: [...(prev[concept] ?? [before]), after] }));
        if (isRetry && result.score >= PASS_SCORE && after > before) setJump(concept);
      }
      // If this fails, the feedback stays on screen.
      try {
        await refreshProgress();
      } catch {
        setError("Your answer was evaluated, but saved progress could not be refreshed.");
      }
    } catch (err) {
      setError(err.message); // the typed answer is kept, so the student can resubmit
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  function goTo(nextIndex) {
    setIndex(nextIndex);
    setJump(null);
    setError("");
  }

  function start() {
    goTo(0);
    setAttempts({});
    setTrails({});
    setScreen("quiz");
  }

  const attempted = (questions ?? [])
    .filter((q) => attempts[q.question_id]?.result)
    .map((q) => q.concept);
  const topics = [...new Set([...(questions ?? []).map((q) => q.concept), ...Object.keys(mastery)])];

  const { result, retryResult } = attempt;
  const followUp = result && needsFollowUp(result) ? result.reassessment_question : "";
  const cycleDone = result && (!followUp || retryResult);
  const isLast = questions && index === questions.length - 1;

  return (
    <div className="min-h-screen text-slate-900">
      <header className="bg-gradient-to-r from-slate-900 via-indigo-900 to-violet-800 text-white shadow-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold tracking-tight">LearnIQ · Computer Networks</h1>
          {USE_MOCK && (
            <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-800">
              Mock data
            </span>
          )}
        </div>
      </header>

      <main
        className={`mx-auto max-w-5xl gap-4 px-4 py-6 ${
          screen === "quiz" ? "grid md:grid-cols-[1fr_18rem]" : ""
        }`}
      >
        <div className="space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">
              {error}
              {!questions && (
                <button onClick={loadSession} className="ml-3 font-semibold underline">
                  Retry
                </button>
              )}
            </div>
          )}

          {screen === "welcome" && (
            <WelcomeScreen
              topics={topics}
              questionCount={questions?.length ?? 0}
              ready={Boolean(questions)}
              onStart={start}
            />
          )}
          {screen === "results" && (
            <ResultsScreen
              topics={topics}
              mastery={mastery}
              attempted={attempted}
              questions={questions ?? []}
              attempts={attempts}
              onRestart={() => setScreen("welcome")}
            />
          )}

          {!questions && !error && <p>Loading questions...</p>}
          {questions?.length === 0 && <p>No questions found. Check that the database is seeded.</p>}

          {screen === "quiz" && question && (
            <>
              <div>
                <p className="text-sm font-medium text-slate-600">
                  Question {index + 1} of {questions.length}
                </p>
                <div aria-hidden="true" className="mt-2 flex gap-1.5">
                  {questions.map((q, i) => (
                    <span
                      key={q.question_id}
                      className={`h-2 flex-1 rounded-full ${i <= index ? "bg-indigo-600" : "bg-slate-200"}`}
                    />
                  ))}
                </div>
              </div>
              <QuestionCard
                key={`q-${question.question_id}`}
                questions={questions}
                current={question}
                onSelect={(id) => goTo(questions.findIndex((q) => q.question_id === id))}
                switchDisabled={loading}
                answer={attempt.answer}
                onChange={(answer) => update({ answer })}
                onSubmit={() => submit(false)}
                loading={loading && !result}
                locked={Boolean(result)}
              />
              {result && <FeedbackPanel result={result} title="First attempt" />}
              {followUp && (
                <ReassessmentBox
                  key={`r-${question.question_id}`}
                  question={followUp}
                  answer={attempt.retryAnswer}
                  onChange={(retryAnswer) => update({ retryAnswer })}
                  onSubmit={() => submit(true)}
                  loading={loading}
                  locked={Boolean(retryResult)}
                />
              )}
              {retryResult && <FeedbackPanel result={retryResult} title="Follow-up attempt" />}

              <div className="flex items-center gap-3">
                <button
                  onClick={() => (isLast ? setScreen("results") : goTo(index + 1))}
                  disabled={loading}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50"
                >
                  {cycleDone
                    ? isLast ? "See results" : "Next question"
                    : isLast ? "Skip and see results" : "Skip question"}
                </button>
                {cycleDone && <span className="text-sm text-green-700">Cycle complete</span>}
              </div>
            </>
          )}
        </div>

        {screen === "quiz" && (
          <div>
            <MasteryBar
              mastery={mastery}
              trails={trails}
              jump={jump}
              topTags={progress.topTags}
              recent={progress.recentAttempts}
            />
          </div>
        )}
      </main>
    </div>
  );
}
