import { BUTTON, CARD, topicStyle } from "../theme.js";

function Switcher({ questions, current, onSelect, disabled }) {
  const concepts = [...new Set(questions.map((q) => q.concept))];
  const inConcept = questions.filter((q) => q.concept === current.concept);
  const pill = (active) =>
    `rounded-full border px-3 py-1 text-sm font-medium disabled:opacity-50 ${
      active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white hover:bg-slate-100"
    }`;
  return (
    <nav aria-label="Choose a topic and question" className="mb-4 space-y-2 border-b border-slate-200 pb-4">
      <div className="flex flex-wrap gap-2">
        {concepts.map((name) => (
          <button
            key={name}
            type="button"
            disabled={disabled}
            aria-pressed={name === current.concept}
            className={pill(name === current.concept)}
            onClick={() => {
              if (name !== current.concept) onSelect(questions.find((q) => q.concept === name).question_id);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {inConcept.map((q, i) => (
          <button
            key={q.question_id}
            type="button"
            disabled={disabled}
            aria-pressed={q.question_id === current.question_id}
            className={pill(q.question_id === current.question_id)}
            onClick={() => onSelect(q.question_id)}
          >
            Q{i + 1}
          </button>
        ))}
      </div>
    </nav>
  );
}

export default function QuestionCard({ questions, current, onSelect, switchDisabled, answer, onChange, onSubmit, loading, locked }) {
  const { concept, question } = current;
  return (
    <form
      className={`${CARD} p-6`}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Switcher questions={questions} current={current} onSelect={onSelect} disabled={switchDisabled} />
      <p className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${topicStyle(concept).badge}`}>
        {concept}
      </p>
      <h2 className="mt-3 text-xl font-bold">{question}</h2>
      <textarea
        className="mt-4 w-full rounded-xl border border-slate-300 p-3 focus:outline-2 focus:outline-indigo-500 disabled:bg-slate-100"
        rows={5}
        maxLength={10000}
        aria-label="Your answer"
        placeholder="Explain in your own words..."
        value={answer}
        onChange={(e) => onChange(e.target.value)}
        disabled={loading || locked}
      />
      {!locked && <SubmitButton loading={loading} disabled={!answer.trim()} label="Submit answer" />}
    </form>
  );
}

export function SubmitButton({ loading, disabled, label }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className={`mt-3 inline-flex items-center gap-2 px-5 py-2.5 ${BUTTON}`}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
      )}
      {loading ? "Grading & diagnosing with LearnIQ AI..." : label}
    </button>
  );
}
