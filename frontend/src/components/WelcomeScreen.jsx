import { CARD, topicStyle } from "../theme.js";

const STEPS = ["Answer in your own words", "Read your feedback", "Track your mastery"];

export default function WelcomeScreen({ topics, questionCount, ready, onStart }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="rise overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-800 px-6 py-10 text-center text-white shadow-xl">
        {/* small network diagram */}
        <svg viewBox="0 0 240 70" className="mx-auto h-16" aria-hidden="true">
          <path d="M20 50 75 18 125 48 175 16 220 46M20 50H125M75 18H175M125 48H220" fill="none" stroke="#a5b4fc" strokeWidth="1.5" opacity="0.6" />
          {[[20, 50], [75, 18], [125, 48], [175, 16], [220, 46]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="7" fill="#67e8f9" stroke="#fff" strokeWidth="2" />
          ))}
        </svg>
        <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">Find your knowledge gaps</h2>
        <p className="mx-auto mt-3 max-w-xl text-indigo-100">
          Answer in your own words. LearnIQ gives you feedback, may ask a follow-up question, and
          tracks your mastery of each topic.
        </p>
        <button
          onClick={onStart}
          disabled={!ready || questionCount === 0}
          className="mt-6 rounded-xl bg-white px-8 py-3 font-bold text-indigo-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Start assessment
        </button>
        {ready && <p className="mt-3 text-sm text-indigo-200">{questionCount} questions</p>}
      </section>

      {ready && (
        <ul className="grid gap-3 sm:grid-cols-3">
          {topics.map((topic) => (
            <li key={topic} className={`${CARD} p-5 text-center`}>
              <span aria-hidden="true" className={`mx-auto grid h-12 w-12 place-items-center rounded-xl font-bold ${topicStyle(topic).badge}`}>
                {topicStyle(topic).short}
              </span>
              <p className="mt-3 font-semibold">{topic}</p>
            </li>
          ))}
        </ul>
      )}

      <ol className={`${CARD} grid gap-4 p-5 sm:grid-cols-3`}>
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-3 text-sm font-medium">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-indigo-600 text-white">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}
