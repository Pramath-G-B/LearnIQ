// One colour and short label per topic, used on every screen.
const TOPICS = {
  "Congestion Control": { short: "CC", badge: "bg-violet-100 text-violet-800", bar: "from-violet-500 to-fuchsia-500" },
  "Flow Control": { short: "FC", badge: "bg-sky-100 text-sky-800", bar: "from-sky-500 to-cyan-400" },
  "Networking Basics": { short: "NB", badge: "bg-emerald-100 text-emerald-800", bar: "from-emerald-500 to-teal-400" },
};
const FALLBACK = { short: "?", badge: "bg-indigo-100 text-indigo-800", bar: "from-indigo-500 to-blue-500" };

export const topicStyle = (name) => TOPICS[name] ?? FALLBACK;
export const CARD = "rise rounded-2xl border border-white bg-white/90 shadow-lg shadow-indigo-100";
export const BUTTON =
  "rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 font-semibold text-white shadow-md shadow-indigo-200 transition hover:-translate-y-0.5 hover:shadow-lg disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";
