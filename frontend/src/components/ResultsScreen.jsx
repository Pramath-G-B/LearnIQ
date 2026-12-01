import MasteryBar from "./MasteryBar.jsx";
import { PASS_SCORE } from "./FeedbackPanel.jsx";
import { BUTTON, CARD } from "../theme.js";

// A topic counts as attempted if it was answered now or has earlier progress.
export default function ResultsScreen({ topics, mastery, attempted, onRestart }) {
  const hasProgress = (topic) => attempted.includes(topic) || mastery[topic] > 0;
  const done = topics.filter(hasProgress);
  const skipped = topics.filter((topic) => !hasProgress(topic));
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

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <div className="rise rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-800 p-6 text-white shadow-xl">
        <h2 className="text-3xl font-extrabold">Your results</h2>
        <p className="mt-3 rounded-xl bg-white/15 p-4 font-semibold">{advice}</p>
      </div>
      {done.length > 0 && <MasteryBar mastery={shown} />}
      {skipped.length > 0 && (
        <p className={`${CARD} p-4 text-slate-600`}>
          Not attempted: {skipped.join(", ")}
        </p>
      )}
      <button
        onClick={onRestart}
        className={`px-5 py-2.5 ${BUTTON}`}
      >
        Back to start
      </button>
    </section>
  );
}
