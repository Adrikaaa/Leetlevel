// Checks tonight's problems against the player's public LeetCode profile.
const LeetCode = (() => {
  let user = '';
  try { user = localStorage.getItem('jop-lc') || ''; } catch { /* ask again next time */ }
  if (!/^[\w.-]{1,40}$/.test(user)) user = '';
  let state = 'idle'; // idle, checking, ok, missing (no such profile) or down
  let last = 0;

  function setUser(name) {
    user = /^[\w.-]{1,40}$/.test(name.trim()) ? name.trim() : '';
    state = name.trim() && !user ? 'missing' : 'idle';
    last = 0;
    try { localStorage.setItem('jop-lc', user); } catch { /* kept until the tab closes */ }
  }

  // Which of these problems have an accepted submission since local midnight?
  function matches(problems, solved, now = new Date()) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 1000;
    const today = new Set(solved.filter((s) => s.at >= midnight).map((s) => s.slug));
    return problems.filter((p) => !p.done && today.has(p.url.split('/')[4]));
  }

  async function check(problems) {
    if (!user || state === 'checking' || Date.now() - last < 5000) return [];
    const asked = user;
    last = Date.now();
    state = 'checking';
    try {
      const res = await fetch(`/api/leetcode?user=${encodeURIComponent(asked)}`, { signal: AbortSignal.timeout(12000) });
      const body = await res.json();
      if (asked !== user) return [];
      state = res.ok ? 'ok' : res.status === 404 && body.error ? 'missing' : 'down';
      return res.ok ? matches(problems, body.solved) : [];
    } catch {
      if (asked === user) state = 'down';
      return [];
    }
  }
  return { check, setUser, matches, get user() { return user; }, get state() { return state; } };
})();
if (typeof module !== 'undefined') module.exports = LeetCode;
