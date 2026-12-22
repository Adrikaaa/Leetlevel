// Shared by the two endpoints that call Claude.
const PER_MINUTE = 10;

// A light brake on repeated calls. It is per server instance, so also set a spend limit on the key.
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

export const json = (status, body) => Response.json(body, { status });
