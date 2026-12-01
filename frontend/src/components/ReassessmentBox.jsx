import { SubmitButton } from "./QuestionCard.jsx";
import { CARD } from "../theme.js";

export default function ReassessmentBox({ question, answer, onChange, onSubmit, loading, locked }) {
  return (
    <form
      className={`${CARD} border-l-8 !border-l-indigo-500 p-6`}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <p className="text-sm font-medium text-indigo-700">Follow-up question</p>
      <h3 className="mt-1 text-lg font-semibold">{question}</h3>
      <textarea
        className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 focus:outline-2 focus:outline-indigo-500 disabled:bg-slate-100"
        rows={4}
        maxLength={10000}
        aria-label="Your follow-up answer"
        placeholder="Try again using the explanation above..."
        value={answer}
        onChange={(e) => onChange(e.target.value)}
        disabled={loading || locked}
      />
      {!locked && <SubmitButton loading={loading} disabled={!answer.trim()} label="Submit follow-up" />}
    </form>
  );
}
