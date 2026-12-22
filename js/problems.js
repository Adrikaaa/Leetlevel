// The flat list of problems the game works with, in sheet order.
(function (root) {
  const node = typeof module !== 'undefined';
  const SHEET = node ? require('./sheet.js') : root.SHEET;
  const PATTERNS = node ? require('./patterns.js') : root.PATTERNS;
  const PROBLEMS = SHEET.flatMap(({ name, list }) => list.map(({ id, title, level, pattern, premium = false, why, wrong }) => ({
    id, title, level, premium, topic: name, answer: pattern,
    why: why || PATTERNS[pattern].why, wrong: wrong || PATTERNS[pattern].wrong, url: `https://leetcode.com/problems/${id}/`,
  })));
  // Summary, examples and picture, looked up by problem id.
  const QUESTIONS = Object.fromEntries(SHEET.flatMap((s) => s.list.map(({ id, ask, ex, pic }) => [id, { ask, ex, pic }])));
  if (node) module.exports = Object.assign(PROBLEMS, { QUESTIONS });
  else Object.assign(root, { PROBLEMS, QUESTIONS });
})(typeof window !== 'undefined' ? window : globalThis);
