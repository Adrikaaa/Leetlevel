const test = require('node:test');
const assert = require('node:assert');

test('the code check sends the question, returns a verdict and rejects bad input', async () => {
  const { POST } = await import('../api/check.mjs');
  const ask = (body) => POST(new Request('http://x/api/check', { method: 'POST', body: JSON.stringify(body) }));
  const key = process.env.ANTHROPIC_API_KEY;
  const real = globalThis.fetch;
  const reply = (text, stop = 'end_turn') => Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: stop, content: [{ type: 'text', text }], usage: {} });
  try {
    delete process.env.ANTHROPIC_API_KEY;
    assert.equal((await ask({})).status, 503);
    process.env.ANTHROPIC_API_KEY = 'test-key';
    let sent;
    let answer = () => reply('{"feedback":"Fails on [3, 3].","correct":false}');
    globalThis.fetch = async (url, init) => { sent = JSON.parse(init.body); return answer(); };
    for (const bad of [{ id: 'nope', code: 'x' }, { id: 'two-sum', code: ' ' }, { id: 'two-sum', code: 'x'.repeat(6001) }]) assert.equal((await ask(bad)).status, 400);
    const res = await ask({ id: 'two-sum', code: 'return [0, 1]' });
    assert.deepEqual(await res.json(), { correct: false, feedback: 'Fails on [3, 3].' });
    assert.match(sent.messages[0].content, /Two Sum[\s\S]*target = 13[\s\S]*return \[0, 1\]/);
    answer = () => reply('{"feed', 'schema_enforcement_failed');
    assert.equal((await ask({ id: 'two-sum', code: 'x' })).status, 502);
  } finally {
    globalThis.fetch = real;
    if (key === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = key;
  }
});
