// The home screen: the mascot, today's lesson and the roadmap of topics.
const Home = (() => {
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  const NEW_A_DAY = 3;

  // Every topic with its questions. The first unsolved one in each topic is the next step.
  // Questions behind LeetCode Premium are listed too, but never asked for or counted.
  function units(solved) {
    return Plan.TOPICS.map((t) => {
      const list = PROBLEMS.filter((p) => p.topic === t.name);
      const next = list.find((p) => !p.premium && !solved.includes(p.id));
      return { ...t, next, done: list.filter((p) => !p.premium && solved.includes(p.id)).length, nodes: list.map((p) => ({ p, state: solved.includes(p.id) ? 'done' : p === next ? 'next' : 'later' })) };
    });
  }
  // The next question in the same topic, or the first unsolved one anywhere.
  function nextAfter(p, solved) {
    const all = units(solved);
    return all.find((u) => u.name === p.topic).next || all.find((u) => u.next)?.next;
  }
  const level = (p) => `<em class="tag ${p.level}">${p.level[0].toUpperCase() + p.level.slice(1)}</em>`;

  // One topic, step by step: every question in order, with its LeetCode link.
  function topic(name, solved) {
    const u = units(solved).find((x) => x.name === name);
    const note = ({ p, state }) => (state === 'done' ? 'Solved' : p.premium ? 'Extra: needs LeetCode Premium' : state === 'next' ? 'Do this next' : 'Read the question');
    return `<div class="topic"><header><div><h2>${u.name}</h2><p>Start at 1 and work down.</p></div><b>${u.done} of ${u.goal} solved</b></header>
      <div class="total"><i style="width:${(100 * u.done) / u.goal}%"></i></div>
      <ol>${u.nodes.map((n, i) => `<li class="${n.state}"><button data-do="node" data-i="${n.p.id}"><b>${n.state === 'done' ? '✓' : i + 1}</b><span>${n.p.title}<small>${note(n)}</small></span>${level(n.p)}</button><a href="${n.p.url}" target="_blank" rel="noopener">LeetCode</a></li>`).join('')}</ol></div>`;
  }

  // The whole roadmap in one look: every topic in order, with what is done and what is next.
  function overview(solved, stats) {
    const all = units(solved);
    const now = all.find((u) => u.next);
    const finish = new Date();
    finish.setDate(finish.getDate() + stats.days);
    return `<section class="map"><h2>Your roadmap: Striver's A2Z sheet</h2>
      <p><strong>${stats.done} of ${stats.total} solved, ${stats.left} left.</strong> ${stats.left ? `At ${stats.pace} a day you finish around ${finish.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}.` : 'You finished it.'}</p>
      <div class="total"><i style="width:${stats.percent}%"></i></div>
      <ol>${all.map((u, i) => `<li><button class="stop ${!u.next ? 'done' : u.done || u === now ? 'open' : ''} ${u === now ? 'now' : ''}" data-do="topic" data-i="${u.name}"><b>${i + 1}</b><span>${u.name}<small>${u === now ? 'You are here, ' : ''}${u.done} of ${u.goal}</small></span></button></li>`).join('')}</ol></section>`;
  }

  // What the cat says depends on how the day is going.
  function mood(run) {
    if (!run) return ['cat', "I'm Bit. Solve one problem with me every day and I'll look after your streak."];
    const g = run.game;
    const mark = g.marks.at(-1);
    if (g.phase === 'end') return g.ending === 'won' ? ['cat', 'A whole week! Rest a little, then we start the next one.'] : ['catSad', "The streak is gone, but everything you solved is still on your roadmap. Let's start again."];
    if (g.phase === 'night' && run.tonight) {
      if (mark === null) return ['catSad', `You spotted ${plural(g.night.solved, 'pattern')}, but your streak isn't safe yet. Solve one on LeetCode before midnight.`];
      if (mark === true) return ['cat', 'Streak safe. Good work today. See you after midnight.'];
      return ['catSad', "Today didn't happen. Come back tomorrow, even for one easy problem."];
    }
    if (mark === 'frozen') return ['catSad', 'You missed a day, so I used a streak freeze. Two in a row and I can\'t help.'];
    if (g.outside) return ['cat', 'You solved one today, so your streak is safe. The lesson is here if you want more.'];
    if (mark === false) return ['catSad', 'You missed a day. One easy problem today and we are back.'];
    return ['cat', g.streak ? `${plural(g.streak, 'day')} in a row. Let's not stop now.` : 'Your lesson is ready. One easy problem is enough.'];
  }

  // What to do today: the next questions on the sheet, with old ones to redo mixed in between.
  function todayList(profile, week) {
    const day = week.find((d) => d.now);
    const list = PROBLEMS.filter((p) => !p.premium && !profile.solved.includes(p.id)).slice(0, NEW_A_DAY).map((p) => ({ p, action: 'node', note: p.topic }));
    profile.revise.forEach((id, i) => list.splice(1 + 2 * i, 0, { p: PROBLEMS.find((p) => p.id === id), action: 'redo', note: 'Write it again here, from memory' }));
    if (!list.length) return '';
    return `<section class="today"><h2>${day.name}: ${day.mark === true ? 'done for today' : 'do this today'}</h2>
      <p>${day.mark === true ? 'Your streak is safe. Do more if you like.' : 'Press one, solve it on LeetCode, come back. One new question is enough.'}</p>
      <ol>${list.map(({ p, action, note }, i) => `<li><button data-do="${action}" data-i="${p.id}"><b>${i + 1}</b><span>${p.title}<small>${note}</small></span>${action === 'redo' ? '<em class="tag redo">Revise</em>' : level(p)}</button></li>`).join('')}</ol></section>`;
  }

  function html({ run, profile, stats, demo, start, week }) {
    const [face, text] = mood(run);
    return `<div class="home"><aside>
      <h1>LeetLevel</h1>
      <button class="mascot" data-do="coach">${Sprites.img(face, 112, 'Bit the cat')}<p>${text}<u>Press me to chat</u></p></button>
      <button class="go wide" data-do="${start.action}">${start.label}</button>
      ${demo ? '<p class="soft">Recording mode. Seven days play in a row and nothing is saved.</p>' : ''}
    </aside><div class="path">${todayList(profile, week)}${overview(profile.solved, stats)}</div></div>`;
  }
  return { html, topic, nextAfter };
})();
