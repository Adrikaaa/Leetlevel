const test = require('node:test');
const assert = require('node:assert');
const LeetCode = require('../js/leetcode.js');

test('only accepted solutions from today count', () => {
  const now = new Date(2026, 11, 22, 21, 0);
  const at = (d, h) => new Date(2026, 11, d, h).getTime() / 1000;
  const problem = (id, slug, done = false) => ({ id, done, url: `https://leetcode.com/problems/${slug}/` });
  const list = [problem(1, 'two-sum'), problem(2, 'subsets'), problem(3, 'n-queens'), problem(4, 'coin-change', true)];
  const solved = [{ slug: 'two-sum', at: at(22, 20) }, { slug: 'subsets', at: at(21, 23) }, { slug: 'coin-change', at: at(22, 20) }];
  assert.deepEqual(LeetCode.matches(list, solved, now).map((p) => p.id), [1]);
});

test('the profile endpoint handles good, unknown and broken answers', async () => {
  const { GET } = await import('../api/leetcode.mjs');
  const ask = (user) => GET(new Request(`http://x/api/leetcode?user=${encodeURIComponent(user)}`));
  const real = globalThis.fetch;
  const error = console.error;
  console.error = () => {};
  try {
    assert.equal((await ask('bad name!')).status, 400);
    globalThis.fetch = async () => Response.json({ data: { matchedUser: { username: 'a' }, recentAcSubmissionList: [{ titleSlug: 'subsets', timestamp: '1766400000' }] } });
    assert.deepEqual(await (await ask('a')).json(), { solved: [{ slug: 'subsets', at: 1766400000 }] });
    globalThis.fetch = async () => Response.json({ data: { matchedUser: null, recentAcSubmissionList: null } });
    assert.equal((await ask('nobody')).status, 404);
    globalThis.fetch = async () => new Response('blocked', { status: 403 });
    assert.equal((await ask('a')).status, 502);
  } finally { globalThis.fetch = real; console.error = error; }
});
