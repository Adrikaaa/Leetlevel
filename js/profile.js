// What stays with the player from week to week: XP and the problems really solved.
const Profile = (() => {
  // While recording a demo (#week) nothing is read or saved, so the real progress stays untouched.
  const DEMO = location.hash === '#week';
  let data = { xp: 0, solved: [] };
  if (!DEMO) {
    try {
      const saved = JSON.parse(localStorage.getItem('leet-profile'));
      if (saved) data = { xp: Number(saved.xp) || 0, solved: Array.isArray(saved.solved) ? saved.solved : [] };
    } catch { /* start fresh */ }
  }
  function save() {
    if (DEMO) return;
    try { localStorage.setItem('leet-profile', JSON.stringify(data)); } catch { /* kept until the tab closes */ }
  }
  const LEVEL = 150;
  return {
    DEMO,
    get xp() { return data.xp; },
    get solved() { return data.solved; },
    get level() { return 1 + Math.floor(data.xp / LEVEL); },
    get toNext() { return LEVEL - (data.xp % LEVEL); },
    addXp(n) { if (n > 0) { data.xp += n; save(); } },
    // For problems solved outside a lesson: ticks off the next ones in that topic.
    solveNext(topic, count) {
      const next = PROBLEMS.filter((p) => p.answer === topic && !data.solved.includes(p.id)).slice(0, count);
      data.solved.push(...next.map((p) => p.id));
      save();
      return next.length;
    },
    undoLast(topic) {
      const id = data.solved.findLast((x) => PROBLEMS.some((p) => p.id === x && p.answer === topic));
      data.solved = data.solved.filter((x) => x !== id);
      save();
    },
    countBy(topic) { return PROBLEMS.filter((p) => p.answer === topic && data.solved.includes(p.id)).length; },
    addSolved(id) { if (!data.solved.includes(id)) { data.solved.push(id); save(); } },
  };
})();
