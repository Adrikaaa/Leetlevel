// What stays with the player from week to week: XP, the problems really solved, and when each comes back.
const Profile = (() => {
  // While recording a demo (#week) nothing is read or saved, so the real progress stays untouched.
  const DEMO = location.hash === '#week';
  const today = () => Daily.dayNumber(new Date());
  let data = { xp: 0, solved: [], redo: {} };
  if (!DEMO) {
    try {
      const saved = JSON.parse(localStorage.getItem('leet-profile'));
      if (saved) data = { xp: Number(saved.xp) || 0, solved: Array.isArray(saved.solved) ? saved.solved : [], redo: saved.redo || {} };
    } catch { /* start fresh */ }
  }
  function save() {
    if (DEMO) return;
    try { localStorage.setItem('leet-profile', JSON.stringify(data)); } catch { /* kept until the tab closes */ }
  }
  // In a demo a solved question comes back at once, so it can be shown.
  const plan = (id) => { data.redo[id] = DEMO ? { due: today(), step: 0 } : Revise.first(today()); };
  function add(id) {
    if (data.solved.includes(id)) return;
    data.solved.push(id);
    plan(id);
    save();
  }
  // Progress from before revision existed, or from an older question list.
  data.solved = data.solved.filter((id) => PROBLEMS.some((p) => p.id === id));
  data.solved.filter((id) => !data.redo[id]).forEach(plan);
  for (const id of Object.keys(data.redo)) if (!data.solved.includes(id)) delete data.redo[id];

  const LEVEL = 150;
  const counted = (topic) => PROBLEMS.filter((p) => p.topic === topic && !p.premium);
  return {
    DEMO,
    get xp() { return data.xp; },
    get solved() { return data.solved; },
    get level() { return 1 + Math.floor(data.xp / LEVEL); },
    get toNext() { return LEVEL - (data.xp % LEVEL); },
    get revise() { return Revise.today(data.redo, today()); },
    addXp(n) { if (n > 0) { data.xp += n; save(); } },
    addSolved: add,
    // Records how redoing a question went. Returns the days until it comes back, or null if it is learned.
    redone(id, good) {
      data.redo[id] = Revise.after(data.redo[id], good, today());
      save();
      return data.redo[id].due === null ? null : data.redo[id].due - today();
    },
    // For problems solved outside a lesson: ticks off the next ones in that topic.
    solveNext(topic, count) {
      const next = counted(topic).filter((p) => !data.solved.includes(p.id)).slice(0, count);
      next.forEach((p) => add(p.id));
      return next.length;
    },
    undoLast(topic) {
      const id = data.solved.findLast((x) => counted(topic).some((p) => p.id === x));
      data.solved = data.solved.filter((x) => x !== id);
      delete data.redo[id];
      save();
    },
    countBy(topic) { return counted(topic).filter((p) => data.solved.includes(p.id)).length; },
  };
})();
