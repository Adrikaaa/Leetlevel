// When a solved question comes back: after 2 days, then 7, then 21. Then it counts as learned.
(function (root) {
  const GAPS = [2, 7, 21];
  const PER_DAY = 2;
  // "redo" maps a problem id to { due: day number or null once learned, step: how many times it went well }.
  const first = (day) => ({ due: day + GAPS[0], step: 0 });
  // A good try moves it further away. A bad one brings it back tomorrow and starts over.
  function after(item, good, day) {
    if (!good) return { due: day + 1, step: 0 };
    const step = item.step + 1;
    return { due: step < GAPS.length ? day + GAPS[step] : null, step };
  }
  // The questions to redo today, longest waiting first.
  const today = (redo, day) => Object.keys(redo).filter((id) => redo[id].due !== null && redo[id].due <= day).sort((a, b) => redo[a].due - redo[b].due).slice(0, PER_DAY);
  const api = { GAPS, first, after, today };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Revise = api;
})(typeof window !== 'undefined' ? window : globalThis);
