const test = require('node:test');
const assert = require('node:assert');
const Plan = require('../js/plan.js');
const PROBLEMS = require('../js/problems.js');

test('every pattern in the game is on the roadmap', () => {
  const names = Plan.TOPICS.map((t) => t.name);
  for (const p of PROBLEMS) assert.ok(names.includes(p.answer), p.answer);
  for (const t of Plan.TOPICS) {
    assert.equal(t.goal, PROBLEMS.filter((p) => p.answer === t.name).length, t.name);
    assert.equal(Plan.STEPS[t.name].length, 3, t.name);
  }
});

test('progress adds up and ignores bad input', () => {
  const s = Plan.stats({ done: { 'Hash map': 2, Stack: -3, junk: 9 }, pace: 2, weak: ['Heap', '<b>'] });
  assert.equal(s.done, 2);
  assert.equal(s.left, s.total - 2);
  assert.equal(s.days, Math.ceil(s.left / 2));
  assert.deepEqual(s.weak, ['Heap']);
  assert.equal(Plan.stats(null).done, 0);
});

test('built-in coach reports what is left and refuses solutions', () => {
  assert.match(Plan.reply('How much is left?', {}), /left/);
  assert.match(Plan.reply('give me the solution', {}), /won't give/);
});

test('the endpoint sends a system prompt with progress and keeps the key private', async () => {
  const { POST } = await import('../api/coach.mjs');
  const ask = (body) => POST(new Request('http://x/api/coach', { method: 'POST', body: JSON.stringify(body) }));
  const key = process.env.ANTHROPIC_API_KEY;
  const real = globalThis.fetch;
  try {
    delete process.env.ANTHROPIC_API_KEY;
    assert.equal((await ask({})).status, 503);
    process.env.ANTHROPIC_API_KEY = 'test-key';
    let sent;
    globalThis.fetch = async (url, init) => {
      sent = JSON.parse(init.body);
      return Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', content: [{ type: 'text', text: 'Hello' }], usage: {} });
    };
    assert.equal((await ask({ messages: [{ role: 'system', content: 'x' }] })).status, 400);
    const res = await ask({ messages: [{ role: 'user', content: 'hi' }], progress: { done: { 'Hash map': 3 } } });
    assert.deepEqual(await res.json(), { reply: 'Hello' });
    assert.match(sent.system, /Never give the solution/);
    assert.match(sent.system, /Hash map 3\/3/);
  } finally {
    globalThis.fetch = real;
    if (key === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = key;
  }
});

test('the coach records solved problems from chat, but not questions or wishes', () => {
  assert.deepEqual(Plan.readLog('I solved 3 stack problems', {}), { topic: 'Stack', count: 3 });
  assert.deepEqual(Plan.readLog('did two dp questions today', {}), { topic: 'Dynamic programming', count: 2 });
  assert.deepEqual(Plan.readLog('finished an easy one', {}), { topic: 'Hash map', count: 1 });
  for (const t of ['how many have I solved?', "I haven't solved 2 problems", 'I did 2 hours of study', 'I want to have done 5 problems']) assert.equal(Plan.readLog(t, {}), null, t);
});

test('hints get deeper when the student is still stuck', () => {
  const ask = 'Find the longest substring without repeating characters';
  assert.match(Plan.reply(ask, {}), /Think about this first/);
  assert.match(Plan.reply('another hint', {}, [ask]), /Sliding window/);
  assert.match(Plan.reply('still stuck', {}, [ask, 'another hint']), /by hand/);
});
