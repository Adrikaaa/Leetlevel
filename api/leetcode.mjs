// Looks up the latest accepted submissions on a public LeetCode profile (a Vercel function).
// Browsers can't ask LeetCode directly. LeetCode has no official API for this, so it may stop
// working at any time. When it does, the game goes back to the "I solved it" button.
const QUERY = `query recentAccepted($username: String!, $limit: Int!) {
  matchedUser(username: $username) { username }
  recentAcSubmissionList(username: $username, limit: $limit) { titleSlug timestamp }
}`;

const json = (status, body, headers) => Response.json(body, { status, headers });

export async function GET(request) {
  const username = new URL(request.url).searchParams.get('user') || '';
  if (!/^[\w.-]{1,40}$/.test(username)) return json(400, { error: 'That is not a LeetCode username.' });
  try {
    const res = await fetch('https://leetcode.com/graphql/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', referer: 'https://leetcode.com/' },
      body: JSON.stringify({ query: QUERY, variables: { username, limit: 20 } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`LeetCode answered ${res.status}`);
    const { data } = await res.json();
    if (data && data.matchedUser === null) return json(404, { error: 'No LeetCode profile has that username.' });
    if (!Array.isArray(data?.recentAcSubmissionList)) throw new Error('Unexpected answer from LeetCode');
    const solved = data.recentAcSubmissionList.map((s) => ({ slug: String(s.titleSlug), at: Number(s.timestamp) }));
    return json(200, { solved }, { 'cache-control': 'public, s-maxage=10' });
  } catch (error) {
    console.error('LeetCode check failed', error.message);
    return json(502, { error: 'LeetCode could not be reached.' });
  }
}
