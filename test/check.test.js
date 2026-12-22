const test = require('node:test');
const assert = require('node:assert');

test('the code check sends the question, returns a verdict and rejects bad input', async () => {
  const { POST } = await import('../api/check.mjs');
  const ask = (body) => POST(new Request('http://x/api/check', { method: 'POST', body: JSON.stringify(body) }));
  const key = process.env.COHERE_API_KEY;
  const real = globalThis.fetch;
  const reply = (text, stop = 'COMPLETE') => Response.json({ finish_reason: stop, message: { role: 'assistant', content: [{ type: 'text', text }] } });
  try {
    delete process.env.COHERE_API_KEY;
    assert.equal((await ask({})).status, 503);
    process.env.COHERE_API_KEY = 'test-key';
    let sent;
    let answer = () => reply('WRONG\nFails on [3, 3].');
    globalThis.fetch = async (url, init) => { sent = JSON.parse(init.body); return answer(); };
    for (const bad of [{ id: 'nope', code: 'x' }, { id: 'two-sum', code: ' ' }, { id: 'two-sum', code: 'x'.repeat(6001) }]) assert.equal((await ask(bad)).status, 400);
    const res = await ask({ id: 'two-sum', code: 'return [0, 1]' });
    assert.deepEqual(await res.json(), { correct: false, feedback: 'Fails on [3, 3].' });
    assert.match(sent.messages[1].content, /Two Sum[\s\S]*target = 13[\s\S]*return \[0, 1\]/);
    answer = () => reply('**RIGHT**\n\nWell remembered.');
    assert.deepEqual(await (await ask({ id: 'two-sum', code: 'x' })).json(), { correct: true, feedback: 'Well remembered.' });
    const failures = [[() => reply('Maybe fine.'), 502], [() => reply('RIGHT\nCut', 'MAX_TOKENS'), 502], [() => new Response('{}', { status: 429 }), 429]];
    for (const [make, status] of failures) { answer = make; assert.equal((await ask({ id: 'two-sum', code: 'x' })).status, status); }
  } finally {
    globalThis.fetch = real;
    if (key === undefined) delete process.env.COHERE_API_KEY; else process.env.COHERE_API_KEY = key;
  }
});
