import MasteryBar from "./MasteryBar.jsx";
import { PASS_SCORE, needsFollowUp } from "./FeedbackPanel.jsx";
import { BUTTON, CARD } from "../theme.js";

function pct(score) {
  return `${Math.round((score ?? 0) * 100)}%`;
}

// A topic counts as attempted if it was answered now or has earlier progress.
export default function ResultsScreen({
  topics,
  mastery,
  attempted,
  questions = [],
  attempts = {},
  onRestart,
}) {
  const hasProgress = (topic) => attempted.includes(topic) || mastery[topic] > 0;
  const done = topics.filter(hasProgress);
  const skippedTopics = topics.filter((topic) => !hasProgress(topic));
  const shown = Object.fromEntries(done.map((topic) => [topic, mastery[topic] ?? 0]));
  const lowest = Math.min(...Object.values(shown));
  const weakest = done.filter((topic) => shown[topic] === lowest);

  let advice = "You have not answered any questions yet.";
  if (done.length > 0) {
    advice =
      lowest < PASS_SCORE
        ? `Revise next: ${weakest.join(", ")} (${Math.round(lowest * 100)}% mastery)`
        : `Every attempted topic has at least ${Math.round(PASS_SCORE * 100)}% mastery.`;
  }

  // Per-question breakdown for this session
  const questionReports = questions.map((q, idx) => {
    const entry = attempts[q.question_id] || {};
    const { answer, result, retryAnswer, retryResult } = entry;
    const isAnswered = Boolean(result);
    const finalScore = retryResult ? retryResult.score : result?.score ?? null;
    const passed = isAnswered && finalScore >= PASS_SCORE;
    const recovered = Boolean(
      result && result.score < PASS_SCORE && retryResult && retryResult.score >= PASS_SCORE
    );
    const followUpTriggered = Boolean(result && needsFollowUp(result) && result.reassessment_question);

    const allMisconceptions = [
      ...new Set([
        ...(result?.misconception_tags ?? []),
        ...(retryResult?.misconception_tags ?? []),
      ]),
    ];

    return {
      ...q,
      number: idx + 1,
      answer,
      result,
      retryAnswer,
      retryResult,
      isAnswered,
      finalScore,
      passed,
      recovered,
      followUpTriggered,
      allMisconceptions,
    };
  });

  const answeredReports = questionReports.filter((r) => r.isAnswered);
  const skippedQuestions = questionReports.filter((r) => !r.isAnswered);
  const correctCount = answeredReports.filter((r) => r.passed).length;
  const needsWorkCount = answeredReports.filter((r) => !r.passed).length;
  const followUpDoneCount = answeredReports.filter((r) => Boolean(r.retryResult)).length;

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      {/* Header Banner */}
      <div className="rise rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-800 p-6 text-white shadow-xl">
        <h2 className="text-3xl font-extrabold">Your results</h2>
        <p className="mt-3 rounded-xl bg-white/15 p-4 font-semibold">{advice}</p>

        {/* 4-Card Session Scorecard */}
        {questions.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-xs uppercase tracking-wide text-indigo-200">Correct</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-300">
                {correctCount} <span className="text-sm font-normal text-white/70">/ {questions.length}</span>
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-xs uppercase tracking-wide text-indigo-200">Needs Review</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-300">{needsWorkCount}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-xs uppercase tracking-wide text-indigo-200">Skipped</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-200">{skippedQuestions.length}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-xs uppercase tracking-wide text-indigo-200">Follow-Ups Done</p>
              <p className="mt-1 text-2xl font-extrabold text-sky-300">{followUpDoneCount}</p>
            </div>
          </div>
        )}
      </div>

      {/* Topic Mastery Bars */}
      {done.length > 0 && <MasteryBar mastery={shown} />}

      {/* Preserved topic-level skipped banner for compatibility */}
      {skippedTopics.length > 0 && (
        <p className={`${CARD} p-4 text-slate-600`}>
          Not attempted: {skippedTopics.join(", ")}
        </p>
      )}

      {/* Detailed Question-by-Question Mistake & Follow-Up Report */}
      {questions.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-900">
            Session Attempt &amp; Mistake Breakdown
          </h3>

          {questionReports.map((item) => {
            let badgeText = "Skipped";
            let badgeStyle = "bg-slate-100 text-slate-600";
            if (item.isAnswered) {
              if (item.recovered) {
                badgeText = `Recovered · ${pct(item.finalScore)}`;
                badgeStyle = "bg-emerald-100 text-emerald-800";
              } else if (item.passed) {
                badgeText = `Correct · ${pct(item.finalScore)}`;
                badgeStyle = "bg-emerald-100 text-emerald-800";
              } else {
                badgeText = `Needs Review · ${pct(item.finalScore)}`;
                badgeStyle = "bg-amber-100 text-amber-800";
              }
            }

            return (
              <article key={item.question_id} className={`${CARD} space-y-3 p-5`}>
                {/* Question Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                      Q{item.number} · {item.concept}
                    </span>
                    <h4 className="mt-0.5 font-semibold text-slate-900">{item.question}</h4>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${badgeStyle}`}>
                    {badgeText}
                  </span>
                </div>

                {!item.isAnswered ? (
                  <p className="text-sm italic text-slate-500">
                    Question was skipped during this session.
                  </p>
                ) : (
                  <>
                    {/* Student's Initial Answer */}
                    <div className="rounded-xl bg-slate-50 p-3 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Your Answer (First Attempt · {pct(item.result.score)})
                      </p>
                      <p className="mt-1 text-slate-800">{item.answer}</p>
                    </div>

                    {/* Mistakes: Flagged Misconceptions */}
                    {item.allMisconceptions.length > 0 && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-sm">
                        <p className="text-xs font-bold uppercase tracking-wide text-rose-700">
                          Misconceptions Detected
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {item.allMisconceptions.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mistakes: Missed Rubric Criteria */}
                    {item.result.missing_points?.length > 0 && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm">
                        <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                          Missed Rubric Points
                        </p>
                        <ul className="mt-1 list-disc space-y-1 pl-5 text-amber-950">
                          {item.result.missing_points.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Covered Rubric Points */}
                    {item.result.rubric_hits?.length > 0 && (
                      <div className="text-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                          Covered Points
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
                          {item.result.rubric_hits.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* AI Diagnostic Feedback */}
                    {item.result.explanation && (
                      <p className="text-sm text-slate-700">
                        <span className="font-semibold text-slate-900">Feedback: </span>
                        {item.result.explanation}
                      </p>
                    )}

                    {/* Follow-Up Reassessment Report */}
                    {item.followUpTriggered && (
                      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wide text-indigo-800">
                            Follow-Up Reassessment Report
                          </p>
                          {item.retryResult ? (
                            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-900">
                              Score: {pct(item.result.score)} → {pct(item.retryResult.score)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              Follow-up not answered
                            </span>
                          )}
                        </div>

                        <p className="font-medium text-slate-900">
                          Prompt: {item.result.reassessment_question}
                        </p>

                        {item.retryResult && (
                          <>
                            <div className="rounded-lg bg-white p-2.5 text-slate-800">
                              <span className="text-xs font-semibold uppercase text-slate-500">
                                Your Follow-Up Answer:{" "}
                              </span>
                              {item.retryAnswer}
                            </div>

                            {item.retryResult.missing_points?.length > 0 && (
                              <p className="text-xs text-amber-900">
                                <span className="font-semibold">Still missed: </span>
                                {item.retryResult.missing_points.join("; ")}
                              </p>
                            )}

                            {item.retryResult.explanation && (
                              <p className="text-slate-700">
                                <span className="font-semibold text-slate-900">
                                  Follow-Up Feedback:{" "}
                                </span>
                                {item.retryResult.explanation}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}

      <button onClick={onRestart} className={`px-5 py-2.5 ${BUTTON}`}>
        Back to start
      </button>
    </section>
  );
}