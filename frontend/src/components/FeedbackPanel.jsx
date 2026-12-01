export const PASS_SCORE = 0.8;

// Rule for showing a follow-up question
export const needsFollowUp = (result) =>
  (result.score < PASS_SCORE || result.missing_points.length > 0) &&
  Boolean(result.reassessment_question);

const percent = (v) => `${Math.round(v * 100)}%`;
const readable = (tag) => tag.replaceAll("_", " ");

export default function FeedbackPanel({ result, title }) {
  const passed = result.score >= PASS_SCORE;
  return (
    <section
      className={`rise rounded-2xl border-2 p-6 shadow-lg ${
        passed
          ? "border-green-300 bg-green-50 shadow-green-100"
          : "border-amber-300 bg-amber-50 shadow-amber-100"
      }`}
    >
      <div className="flex items-center gap-4">
        {/* score ring */}
        <div
          aria-hidden="true"
          className="grid h-20 w-20 shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(${passed ? "#16a34a" : "#d97706"} ${result.score * 360}deg, #e2e8f0 0deg)`,
          }}
        >
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-2xl">
            {passed ? "✓" : "!"}
          </span>
        </div>
        <div>
          <h3 className="text-sm font-medium text-slate-600">{title}</h3>
          <p className="text-2xl font-bold">
            {percent(result.score)} · {passed ? "Passed" : "Needs work"}
          </p>
          {result.similarity_score !== null && (
            <p className="text-sm text-slate-600">
              Similarity to reference answer: {percent(result.similarity_score)}
            </p>
          )}
        </div>
      </div>

      {result.rubric_hits.length > 0 && (
        <div className="mt-4">
          <h4 className="font-semibold">Points you covered</h4>
          <div className="mt-1 flex flex-wrap gap-2">
            {result.rubric_hits.map((point, i) => (
              <span key={i} className="rounded-lg bg-green-200 px-3 py-1 text-sm text-green-900">
                ✓ {point}
              </span>
            ))}
          </div>
        </div>
      )}

      {result.missing_points.length > 0 && (
        <div className="mt-4">
          <h4 className="font-semibold">Missing points</h4>
          <ul className="list-disc pl-5 text-amber-900">
            {result.missing_points.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
        </div>
      )}

      {result.misconception_tags.length > 0 && (
        <div className="mt-4">
          <h4 className="font-semibold">Misconceptions</h4>
          <div className="mt-1 flex flex-wrap gap-2">
            {result.misconception_tags.map((tag, i) => (
              <span key={i} className="rounded-full bg-red-100 px-3 py-1 text-sm text-red-800">
                {readable(tag)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 rounded-xl bg-white/80 p-4">
        <h4 className="font-semibold">Explanation</h4>
        <p className="whitespace-pre-wrap">
          {result.explanation || "No explanation was returned for this attempt."}
        </p>
      </div>
    </section>
  );
}
