import { CARD, topicStyle } from "../theme.js";

const percent = (v) => `${Math.round(v * 100)}%`;

export default function MasteryBar({ mastery, trails = {}, jump, topTags = [], recent = [] }) {
  return (
    <aside className={`${CARD} p-6`}>
      <h2 className="text-lg font-bold">Mastery</h2>
      {Object.entries(mastery).map(([concept, value]) => {
        const pct = Math.round(value * 100);
        const trail = trails[concept];
        const jumped = jump === concept;
        return (
          <div key={concept} className={`mt-4 ${jumped ? "-m-2 rounded-xl bg-green-50 p-2 ring-2 ring-green-400" : ""}`}>
            <div className="flex justify-between gap-2 text-sm">
              <span className="font-medium">{concept}</span>
              <span className="font-medium">{pct}%</span>
            </div>
            <div
              className="mt-2 h-3 rounded-full bg-slate-200"
              role="progressbar"
              aria-label={`${concept} mastery`}
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-3 rounded-full bg-gradient-to-r transition-all duration-700 ${topicStyle(concept).bar}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {trail && <p className="mt-1 text-xs text-slate-600">{trail.map(percent).join(" → ")}</p>}
            {jumped && (
              <p role="status" className="text-sm font-bold text-green-700">
                ▲ Mastery up after your follow-up!
              </p>
            )}
          </div>
        );
      })}

      {topTags.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-bold">Recurring misconceptions</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {topTags.map(({ tag, count }) => (
              <span key={tag} className="rounded-full bg-red-100 px-3 py-1 text-xs text-red-800">
                {tag.replaceAll("_", " ")} × {count}
              </span>
            ))}
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-bold">Recent attempts</h3>
          <ul className="mt-2 space-y-1 text-xs text-slate-700">
            {recent.map((a) => (
              <li key={a.attempt_id} className="flex justify-between gap-2">
                <span>
                  {a.concept}
                  {a.is_reassessment && " (follow-up)"}
                </span>
                <span className="font-semibold">{percent(a.score)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
