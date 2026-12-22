// The study roadmap, the progress maths and the built-in coach replies.
// Used by the coach page and by the server, so both always agree on the numbers.
(function (root) {
  // In study order. "goal" is how many problems the roadmap has for that topic.
  const TOPICS = [
    { name: 'Hash map', goal: 3, tip: 'counting things and remembering what you have seen' },
    { name: 'Two pointers', goal: 3, tip: 'sorted arrays, pairs and palindromes' },
    { name: 'Sliding window', goal: 3, tip: 'the best stretch of an array or string' },
    { name: 'Prefix sum', goal: 3, tip: 'range totals and subarray sums' },
    { name: 'Stack', goal: 4, tip: 'matching pairs and "next greater" questions' },
    { name: 'Binary search', goal: 3, tip: 'sorted data, and searching for the answer itself' },
    { name: 'Fast and slow pointers', goal: 3, tip: 'linked list loops and midpoints' },
    { name: 'Breadth-first search', goal: 3, tip: 'trees level by level and fewest steps' },
    { name: 'Heap', goal: 3, tip: 'top K and "always the smallest"' },
    { name: 'Backtracking', goal: 3, tip: 'every subset, order or layout' },
    { name: 'Greedy', goal: 3, tip: 'intervals and choices you never regret' },
    { name: 'Dynamic programming', goal: 4, tip: 'answers built from smaller answers' },
    { name: 'Topological sort', goal: 3, tip: 'things that depend on other things' },
    { name: 'Union find', goal: 3, tip: 'joining groups' },
    { name: 'Trie', goal: 3, tip: 'words that share a beginning' },
  ];
  // How to get from "I know the pattern" to working code, without giving the solution away.
  const STEPS = {
    'Hash map': ['Write down what you need to remember about each item.', 'Go through once. Look up first, then store.', 'Try it with repeated values.'],
    'Two pointers': ['Put one pointer at each end.', 'Decide which comparison tells you which pointer moves.', 'Check when they meet, and with only one or two items.'],
    'Sliding window': ['Say in one line what makes a window valid.', 'Move the right edge to grow, and the left edge to fix it.', 'Update your best answer at the right moment: while valid, or just after fixing.'],
    'Prefix sum': ['Build the running total by hand for a small example.', 'Write one stretch as a difference of two totals.', 'Check a stretch that starts at the very first item.'],
    Stack: ['Decide what waits on the stack, and why.', 'Say what makes the top item leave.', 'Check what should happen to anything still left at the end.'],
    'Binary search': ['Write the yes or no question that flips once.', 'Pick your low and high limits, then halve.', 'Test with one item, two items and no match.'],
    'Fast and slow pointers': ['Move one pointer one step and the other two.', 'Decide what it means when they meet, or when the fast one runs out.', 'Test a very short chain.'],
    'Breadth-first search': ['Put the starting point in a queue and mark it visited.', 'Handle one full level before the next.', 'Mark things visited when they join the queue, not when they leave.'],
    Heap: ['Decide what the heap keeps, and which item sits on top.', 'After each new item, remove whatever no longer belongs.', 'Check what happens before the heap is full.'],
    Backtracking: ['Draw the first two levels of choices.', 'Write it as: choose, go deeper, undo.', 'Decide when a branch is finished and when to give up early.'],
    Greedy: ['Find the one choice that never hurts you later.', 'Go through once, keeping only what that choice needs.', 'Try to break it with a small awkward example.'],
    'Dynamic programming': ['Say in one sentence what one saved answer means.', 'Write how it comes from smaller answers.', 'Fill in the smallest cases by hand, then build up.'],
    'Topological sort': ['Count what each item is still waiting for.', 'Start with the ones waiting for nothing.', 'Each time you take one, update the ones that depended on it.'],
    'Union find': ['Give every item its own group.', 'For each link, find both groups and join them.', 'Decide what it means when both ends are already together.'],
    Trie: ['Give each node its next letters and an "end of word" mark.', 'Walk one letter at a time, adding nodes when you insert.', 'Check the difference between a whole word and just a beginning.'],
  };
  const whole = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));

  // Accepts anything (it may come from a browser) and returns only safe, known values.
  function clean(p) {
    const src = p && typeof p === 'object' ? p : {};
    const done = {};
    for (const t of TOPICS) done[t.name] = whole(src.done && src.done[t.name], 999);
    const weak = TOPICS.map((t) => t.name).filter((n) => Array.isArray(src.weak) && src.weak.includes(n));
    return { done, weak, pace: whole(src.pace, 10) || 1 };
  }

  function stats(progress) {
    const p = clean(progress);
    const topics = TOPICS.map((t) => ({ ...t, done: p.done[t.name], left: Math.max(0, t.goal - p.done[t.name]) }));
    const total = topics.reduce((n, t) => n + t.goal, 0);
    const left = topics.reduce((n, t) => n + t.left, 0);
    const next = topics.find((t) => t.left > 0) || null;
    return { topics, total, left, done: total - left, percent: Math.round((100 * (total - left)) / total), next, pace: p.pace, days: Math.ceil(left / p.pace), weak: p.weak };
  }

  const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  const ALIASES = {
    'Hash map': /hash ?(map|set|table)|hashing|dictionary/, 'Two pointers': /two[- ]pointers?/, 'Sliding window': /sliding|window/,
    'Prefix sum': /prefix sums?/, Stack: /\bstacks?\b/, 'Binary search': /binary search/, 'Fast and slow pointers': /fast and slow|slow and fast|linked lists?/,
    'Breadth-first search': /\bbfs\b|breadth|graphs?\b|\btrees?\b/, Heap: /\bheaps?\b|priority queue/, Backtracking: /backtrack|recursion/, Greedy: /greedy/,
    'Dynamic programming': /\bdp\b|dynamic/, 'Topological sort': /topolog|topo sort/, 'Union find': /union|disjoint|\bdsu\b/, Trie: /\btries?\b/,
  };
  const findTopic = (q) => (TOPICS.find((t) => ALIASES[t.name].test(q)) || {}).name || null;

  // Clues in how a problem is worded: [words, pattern, question to think about, next nudge].
  const CLUES = [
    [/prerequisite|depend|before (another|others)|course order|build order/, 'Topological sort', 'Which items have nothing they are waiting for? What changes once you take one of those?', 'Count how many things each item still waits for, and watch for counts that reach zero.'],
    [/autocomplete|starts? with|prefix of|dictionary of words/, 'Trie', 'If two words begin the same way, could they share that part of the storage?', 'Picture a tree where each step down is one letter.'],
    [/connected|groups?|same network|friend|provinces|merge accounts/, 'Union find', 'When a new link arrives, how would you know if both ends are already in the same group?', 'Give each group one leader and compare leaders.'],
    [/subarrays?.*(sum|equal)|range sum|sum (from|between)|sums? to k/, 'Prefix sum', 'If you knew the total up to every position, how would you get the total of just one part?', 'A stretch is the difference of two running totals. What would you need to have seen earlier?'],
    [/(longest|shortest|smallest|maximum|largest).*(substring|subarray|window|stretch)|consecutive|in a row|without repeat/, 'Sliding window', 'Once a stretch breaks the rule, do you have to start again, or can you fix it from one side?', 'Keep a left and a right edge. Decide what makes the right move and what makes the left move.'],
    [/shortest path|fewest (steps|moves)|minimum (steps|moves)|grid|maze|level by level|level order|nearest/, 'Breadth-first search', 'What can you reach in one step? And from those, in two?', 'Explore in rings, and remember what you have already visited.'],
    [/top ?k|k (largest|smallest|most|closest)|kth|median|merge k/, 'Heap', 'Do you need everything in order, or only the best few at any time?', 'Keep only K things. Which one of them would you throw out first?'],
    [/linked list|cycle|loop|middle (node|of the list)/, 'Fast and slow pointers', 'What happens if two people walk the list at different speeds?', 'Think about where each one is when the faster one stops, or when they meet.'],
    [/parenthes|bracket|next (greater|warmer|smaller)|undo|histogram/, 'Stack', 'Which earlier item do you need first: the oldest one or the most recent one?', 'Keep the items still waiting for an answer. When does a new item settle them?'],
    [/all (possible|subsets|permutations|combinations|ways to)|every (possible|subset|combination)|permutation|n.?queens|sudoku/, 'Backtracking', 'What is one choice you make at each step, and how do you undo it?', 'Draw the first two levels of choices on paper before writing anything.'],
    [/sorted.*(pair|two|sum)|palindrome|container|both ends|two sum ii/, 'Two pointers', 'Start with one finger at each end. When is it safe to move one of them?', 'Compare what the two ends give you with what you want, and work out which side must move.'],
    [/sorted|log ?n|rotated|minimum (speed|capacity)|search (in|for)/, 'Binary search', 'If you check the middle, can you be sure which half to throw away?', 'Find the yes or no question whose answer flips exactly once.'],
    [/how many ways|number of ways|coins?|knapsack|stairs|robber|subsequence|edit distance/, 'Dynamic programming', 'What would the answer be for a slightly smaller version? How does the last choice connect them?', 'Put the state into one sentence: "the best answer for the first i items". Then work out the smallest cases by hand.'],
    [/interval|meeting|overlap|schedule|jump game/, 'Greedy', 'If you sorted the items, which order would make the first choice obvious?', 'Try sorting by when things end, and test it on a small example.'],
    [/duplicate|two sum|anagram|count|frequency|appears|unique/, 'Hash map', 'What do you wish you could remember about the items you have already passed?', 'For each item, ask what partner or count you need, and look it up instead of searching again.'],
  ];
  const findClue = (text) => CLUES.find(([words]) => words.test(String(text).toLowerCase())) || null;

  const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  // "I solved 3 stack problems" is progress worth recording. Returns { topic, count } or null.
  function readLog(text, progress) {
    const q = String(text).toLowerCase();
    if (/\?|how (many|much)|n't|\bnot\b|never|could|want|need|should|will|going to|if i/.test(q)) return null;
    const m = q.match(/\b(?:solved|did|done|finished|completed)\b[^.\d]{0,20}?\b(\d{1,2}|an?|one|two|three|four|five|six|seven|eight|nine|ten)\b(?! *(?:hour|minute|day|week))/);
    if (!m) return null;
    const topic = findTopic(q);
    if (!topic && !/problem|question|easy|medium|hard/.test(q)) return null;
    const next = stats(progress).next;
    const count = Math.min(20, NUMBERS[m[1]] || Number(m[1]));
    return count && (topic || next) ? { topic: topic || next.name, count } : null;
  }

  // Answers for when no AI is connected. "before" is what the student said earlier, oldest first.
  function reply(text, progress, before = [], logged = null) {
    const s = stats(progress);
    const q = String(text).toLowerCase();
    if (logged && !logged.count) return `${logged.topic} is already finished on your roadmap. Extra practice still counts, so well done.`;
    if (logged) {
      const t = s.topics.find((x) => x.name === logged.topic);
      return `Nice work. I ticked off ${logged.count} in ${t.name} on your roadmap, so you are at ${t.done} of ${t.goal}. ${t.left ? `${many(t.left, 'more problem')} and that topic is done.` : s.next ? `That topic is finished. ${s.next.name} is next.` : 'That was the last topic on the roadmap.'}`;
    }
    const weak = s.weak.length ? ` The game also caught you out on ${s.weak.slice(0, 3).join(', ')}, so mix one of those in.` : '';

    if (/^(hi|hey|hello|yo|namaste)\b/.test(q) && q.length < 25) return s.next ? `Hey. You are on ${s.next.name}, ${s.next.done} of ${s.next.goal}. Ready for one now, or stuck on something?` : 'Hey. The whole roadmap is done, so today is for mixed revision.';
    if (/^(thanks|thank you|thx|ok|okay|cool|got it)\b/.test(q) && q.length < 25) return 'Good. Go solve it, then tell me how many you did and I will add them to your roadmap.';

    // "Still stuck" goes one step deeper into the last problem they described.
    if (/hint|stuck|clue|help|another|more|don'?t (get|know|understand)|no idea/.test(q) && !findClue(q) && !findTopic(q)) {
      let steps = 0;
      for (let i = before.length - 1; i >= 0; i--, steps++) {
        const old = findClue(before[i]);
        if (!old) continue;
        if (steps === 0) return `Next hint: the wording points to ${old[1]}. ${old[3]}`;
        return `You have the pattern, ${old[1]}, and the idea. Take an example with four or five items and do it by hand, writing down what you remember at each step. Where does it get confusing?`;
      }
      return 'Tell me the problem in one or two sentences: what you are given, and what you have to find. I will ask you a question that points the right way.';
    }
    if (/solution|answer|full code|solve (it|this)|code for|just tell/.test(q)) {
      const c = findClue(q) || findClue(before.at(-1) || '');
      return `I won't give you the solution, because working it out is the practice. ${c ? `Try this instead: ${c[2]}` : 'Tell me what you are given and what you have to find, and I will give you a hint.'}`;
    }
    if (/tired|busy|behind|missed|lazy|skip|motivat|streak|burn|give up|bored/.test(q)) return `Then make today small: one easy ${s.next ? s.next.name : 'revision'} problem, and stop there. One solved problem keeps the habit alive. Just try not to miss two days in a row.`;
    if (!s.next && /roadmap|plan|today|next|left|done|progress/.test(q)) return 'You have reached the goal for every topic on the roadmap. Keep one mixed problem a day so it stays fresh.';
    if (/how (much|many|far|long)|left|remain|progress|finish|complete/.test(q)) return `You have done ${s.done} of ${s.total} problems, which is ${s.percent}%. There are ${s.left} left. At ${s.pace} a day, that takes about ${many(s.days, 'day')}. You are on ${s.next.name}, with ${s.next.left} to go there.`;
    if (/roadmap|plan|order|path/.test(q)) {
      const ahead = s.topics.filter((t) => t.left > 0).slice(0, 4);
      return `Your next stops:\n${ahead.map((t, i) => `${i + 1}. ${t.name}: ${t.left} left, about ${many(Math.ceil(t.left / s.pace), 'day')}. Good for ${t.tip}.`).join('\n')}${weak ? `\n${weak.trim()}` : ''}`;
    }
    const clue = q.length > 24 ? findClue(q) : null;
    if (clue) return `Think about this first: ${clue[2]}\nIf that doesn't click, say "another hint".`;
    const topic = s.topics.find((t) => t.name === findTopic(q));
    if (topic) return `${topic.name} is for ${topic.tip}. You have done ${topic.done} of ${topic.goal}. Try an easy one first, and say out loud why the pattern fits before you write any code.`;
    if (s.next && /today|next|now|what should|study|start/.test(q)) return `Today: ${many(Math.min(s.pace, s.next.left), 'problem')} on ${s.next.name}. Start with an easy one to warm up. It is good for ${s.next.tip}.${weak}`;
    return 'I can plan today, show what is left, or help you get unstuck. For a hint, describe the problem: what you are given and what you have to find.';
  }

  const api = { TOPICS, STEPS, clean, stats, readLog, reply };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
