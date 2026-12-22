// Shared by the two AI endpoints: the call to Cohere and a brake on repeated calls.
// The API key stays on the server, in the COHERE_API_KEY environment variable. A free trial key works.
const URL = 'https://api.cohere.com/v2/chat';
const MODEL = 'command-a-plus-05-2026';
const PER_MINUTE = 10;

export const json = (status, body) => Response.json(body, { status });

// Per server instance, so it slows one visitor down but does not replace the limits on the key.
const recent = new Map();
export function tooMany(request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < 60_000);
  times.push(now);
  if (recent.size > 5000) recent.clear();
  recent.set(ip, times);
  return times.length > PER_MINUTE;
}

// Returns { text } or { status, error }. "think" is how many tokens the model may reason for first.
export async function askCohere({ system, messages, think = 0, maxTokens = 600, timeout = 25_000 }) {
  try {
    const res = await fetch(URL, {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.COHERE_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        stream: false,
        messages: [{ role: 'system', content: system }, ...messages],
        thinking: think ? { type: 'enabled', token_budget: think } : { type: 'disabled' },
        max_tokens: think + maxTokens,
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (res.status === 429) return { status: 429, error: 'The free AI limit is used up for now. Try again later.' };
    if (!res.ok) {
      console.error('Cohere error', res.status, (await res.text()).slice(0, 300));
      return { status: 502, error: 'The AI could not be reached.' };
    }
    const body = await res.json();
    const text = (body.message?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (!text || !/^complete$/i.test(body.finish_reason)) return { status: 502, error: 'The AI gave no clear answer.' };
    return { text };
  } catch (error) {
    console.error(error);
    return { status: 502, error: 'The AI could not be reached.' };
  }
}
