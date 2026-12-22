const test = require('node:test');
const assert = require('node:assert');
const Plan = require('../js/plan.js');
const PROBLEMS = require('../js/problems.js');
const PATTERNS = require('../js/patterns.js');

test('the roadmap is the sheet, and every pattern has a plan', () => {
  assert.equal(Plan.TOPICS.length, 17);
  assert.equal(PROBLEMS.length, 249);
  assert.equal(Plan.TOPICS.reduce((n, t) => n + t.goal, 0), PROBLEMS.filter((p) => !p.premium).length);
  for (const p of PROBLEMS) {
    assert.equal(PATTERNS[p.answer].steps.length, 3, p.title);
    assert.ok(p.wrong.every((w) => PATTERNS[w]), p.title);
  }
});

test('progress adds up and ignores bad input', () => {
  const s = Plan.stats({ done: { Arrays: 2, Heaps: -3, junk: 9 }, pace: 2, weak: ['Heap', '<b>'] });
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
  const key = process.env.COHERE_API_KEY;
  const real = globalThis.fetch;
  try {
    delete process.env.COHERE_API_KEY;
    assert.equal((await ask({})).status, 503);
    process.env.COHERE_API_KEY = 'test-key';
    let sent;
    globalThis.fetch = async (url, init) => {
      sent = JSON.parse(init.body);
      return Response.json({ finish_reason: 'COMPLETE', message: { role: 'assistant', content: [{ type: 'thinking', thinking: 'hm' }, { type: 'text', text: 'Hello' }] } });
    };
    assert.equal((await ask({ messages: [{ role: 'system', content: 'x' }] })).status, 400);
    const res = await ask({ messages: [{ role: 'user', content: 'hi' }], progress: { done: { Arrays: 3 } } });
    assert.deepEqual(await res.json(), { reply: 'Hello' });
    assert.match(sent.messages[0].content, /Never give the solution/);
    assert.match(sent.messages[0].content, /Arrays 3\/27/);
  } finally {
    globalThis.fetch = real;
    if (key === undefined) delete process.env.COHERE_API_KEY; else process.env.COHERE_API_KEY = key;
  }
});

test('the coach records solved problems from chat, but not questions or wishes', () => {
  assert.deepEqual(Plan.readLog('I solved 3 stack problems', {}), { topic: 'Stacks and queues', count: 3 });
  assert.deepEqual(Plan.readLog('did two dp questions today', {}), { topic: 'Dynamic programming', count: 2 });
  assert.deepEqual(Plan.readLog('finished an easy one', {}), { topic: 'Learn the basics', count: 1 });
  for (const t of ['how many have I solved?', "I haven't solved 2 problems", 'I did 2 hours of study', 'I want to have done 5 problems']) assert.equal(Plan.readLog(t, {}), null, t);
});

test('hints get deeper when the student is still stuck', () => {
  const ask = 'Find the longest substring without repeating characters';
  assert.match(Plan.reply(ask, {}), /Think about this first/);
  assert.match(Plan.reply('another hint', {}, [ask]), /Sliding window/);
  assert.match(Plan.reply('still stuck', {}, [ask, 'another hint']), /by hand/);
});
