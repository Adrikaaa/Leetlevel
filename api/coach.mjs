// Chat endpoint for the study coach (a Vercel function).
// The API key stays on the server, in the ANTHROPIC_API_KEY environment variable.
import Anthropic from '@anthropic-ai/sdk';
import Plan from '../js/plan.js';

const MAX_TURNS = 12;
const MAX_CHARS = 1500;
const PER_MINUTE = 10;

const SYSTEM = `You are the study coach inside LeetLevel, a small game about keeping up daily DSA (data structures and algorithms) practice. You talk to a student who wants to practise every day and struggles to keep it up.

What you help with:
- What to study today, and in what order to study the topics on the roadmap.
- How much they have done, how much is left, and how long it will take at their pace. Use the progress numbers you are given and never invent others.
- Getting going again after a missed or tired day. One easy problem counts.
- Getting unstuck on a problem, using questions and small hints.

Never give the solution to a problem, in code, pseudocode or a full step-by-step method, even if the student insists or says it is urgent. Ask what they have tried, point at the clue in the question, and give one hint at a time.

If they ask about something unrelated to studying, say briefly that you only help with DSA practice.

Write like a friendly senior student: two to five short sentences, or a short numbered list for a roadmap. Use plain text with no Markdown.`;

function describe(progress) {
  const s = Plan.stats(progress);
  return `The student's progress right now:
Total: ${s.done} of ${s.total} problems done (${s.percent}%), ${s.left} left. Pace: ${s.pace} a day, so about ${s.days} days to finish.
Current topic: ${s.next ? s.next.name : 'none, the roadmap is complete'}.
Roadmap in order: ${s.topics.map((t) => `${t.name} ${t.done}/${t.goal}`).join(', ')}.
Patterns they got wrong in the game: ${s.weak.join(', ') || 'none recorded'}.`;
}

function readMessages(input) {
  if (!Array.isArray(input)) return null;
  const list = input.slice(-MAX_TURNS);
  while (list.length && list[0]?.role !== 'user') list.shift();
  const ok = list.length > 0 && list.at(-1).role === 'user' && list.every((m) =>
    m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim() && m.content.length <= MAX_CHARS * (m.role === 'user' ? 1 : 4));
  return ok ? list.map(({ role, content }) => ({ role, content })) : null;
}

// A light brake on repeated calls. It is per server instance, so also set a spend limit on the key.
const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < 60_000);
  times.push(now);
  if (recent.size > 5000) recent.clear();
  recent.set(ip, times);
  return times.length > PER_MINUTE;
}

const json = (status, body) => Response.json(body, { status });

export async function POST(request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(503, { error: 'The AI coach is not set up.' });
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return json(429, { error: 'Too many messages. Wait a minute.' });

  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Expected JSON.' }); }
  const messages = readMessages(body?.messages);
  if (!messages) return json(400, { error: 'That message could not be read.' });

  try {
    const client = new Anthropic({ timeout: 25_000, maxRetries: 1 });
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-6',
      max_tokens: 4000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: `${SYSTEM}\n\n${describe(body.progress)}`,
      messages,
    });
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (response.stop_reason === 'refusal' || !text) return json(502, { error: 'The coach had no answer to that.' });
    return json(200, { reply: text });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json(429, { error: 'The coach is busy. Try again soon.' });
    if (error instanceof Anthropic.APIError) console.error('Claude API error', error.status, error.message);
    else console.error(error);
    return json(502, { error: 'The coach could not be reached.' });
  }
}
