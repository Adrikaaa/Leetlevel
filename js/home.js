// The home screen: the mascot, today's lesson and the path of topics.
const Home = (() => {
  const GOAL = 40; // XP a day. One easy problem, spotted and really solved, gets there.
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const ZIGZAG = [0, 1, 2, 1, 0, -1, -2, -1];
  let openNode = null;

  // Problems open up in order inside a topic, and three unfinished topics are open at a time.
  function units(solved) {
    let open = 0;
    return Plan.TOPICS.map((t) => {
      const list = PROBLEMS.filter((p) => p.answer === t.name);
      const done = list.filter((p) => solved.includes(p.id)).length;
      const unlocked = done === list.length || open < OPEN_TOPICS;
      if (done < list.length) open++;
      let current = unlocked;
      return { ...t, done, unlocked, nodes: list.map((p) => {
        const state = solved.includes(p.id) ? 'done' : current ? 'next' : 'locked';
        if (state === 'next') current = false;
        return { p, state };
      }) };
    });
  }

  const nodes = (solved) => units(solved).flatMap((u) => u.nodes);
  const isLocked = (id, solved) => nodes(solved).find((n) => n.p.id === id).state === 'locked';
  // The next question in the same topic, or the first open one anywhere.
  function nextAfter(p, solved) {
    const open = nodes(solved).filter((n) => n.state === 'next').map((n) => n.p);
    return open.find((x) => x.answer === p.answer) || open[0];
  }

  function path(solved) {
    let step = 0;
    return units(solved).map((u, i) => `<section id="unit-${i}" class="unit ${u.unlocked ? '' : 'shut'}">
      <header><div><h3>${u.name}</h3><p>For ${u.tip}</p></div><b>${u.done} / ${u.nodes.length}</b></header>
      <ol>${u.nodes.map(({ p, state }) => `<li style="--x:${ZIGZAG[step++ % ZIGZAG.length]}"><button class="node ${state}" data-do="node" data-i="${p.id}" aria-expanded="${openNode === p.id}" aria-label="${p.title}, ${{ done: 'solved', next: 'open', locked: 'locked' }[state]}">${Sprites.img({ done: 'check', next: 'star', locked: 'lock' }[state], 30)}</button><span class="node-name">${p.title}</span>${openNode === p.id && state === 'locked' ? '<div class="node-card">Solve the ones before it first.</div>' : ''}</li>`).join('')}</ol>
    </section>`).join('');
  }

  // The whole roadmap in one look: every topic in order, with what is done and what is next.
  function overview(solved, stats) {
    const all = units(solved);
    const now = all.find((u) => u.done < u.nodes.length);
    const finish = new Date();
    finish.setDate(finish.getDate() + stats.days);
    return `<section class="map"><h2>Your DSA roadmap</h2>
      <p><strong>${stats.done} of ${stats.total} solved, ${stats.left} left.</strong> ${stats.left ? `At ${stats.pace} a day you finish around ${finish.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}.` : 'You finished it.'}</p>
      <div class="total"><i style="width:${stats.percent}%"></i></div>
      <ol>${all.map((u, i) => `<li><button class="stop ${u.done === u.nodes.length ? 'done' : u.unlocked ? 'open' : ''} ${u === now ? 'now' : ''}" data-do="jump" data-i="unit-${i}"><b>${i + 1}</b><span>${u.name}<small>${u === now ? 'You are here, ' : ''}${u.done} of ${u.nodes.length}</small></span></button></li>`).join('')}</ol></section>`;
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

  // week: one entry per day, Monday first, with its letter, how it went and whether it is today.
  function streakCard(g, streak, week) {
    const safe = week.some((d) => d.now && d.mark === true);
    const line = safe ? 'Lit for today. See you tomorrow.' : streak ? 'Solve one today to keep it burning.' : 'Solve one today to light it.';
    return `<section class="streak ${streak ? '' : 'cold'}"><div>${Sprites.img(streak ? 'flame' : 'flameOff', 88).replace('class="px"', 'class="px big"')}<b>${streak}</b><strong>day streak</strong></div><p>${line}</p>
      <ol>${week.map((d) => `<li class="${d.now ? 'now' : ''}" title="${d.name}">${d.name[0]}${d.mark === true ? Sprites.img('flame', 24, 'kept') : d.mark === 'frozen' ? Sprites.img('freeze', 24, 'frozen') : d.mark === false ? Sprites.img('flameOff', 24, 'missed') : '<i></i>'}</li>`).join('')}</ol></section>`;
  }

  // What to do today: the next problem from each open topic. One is enough to keep the streak.
  function todayList(solved, week) {
    const day = week.find((d) => d.now);
    const list = nodes(solved).filter((n) => n.state === 'next').map((n) => n.p);
    if (!list.length) return '';
    return `<section class="today"><h2>${day.name}: ${day.mark === true ? 'done for today' : 'do this today'}</h2>
      <p>${day.mark === true ? 'Your streak is safe. Here is what comes next if you want more.' : 'Solve at least one of these on LeetCode. That keeps your streak.'}</p>
      <ol>${list.map((p, i) => `<li><button data-do="node" data-i="${p.id}"><b>${i + 1}</b><span>${p.title}<small>${p.answer}</small></span><em class="tag ${p.level}">${p.level[0].toUpperCase() + p.level.slice(1)}</em></button></li>`).join('')}</ol></section>`;
  }

  function html({ run, profile, stats, demo, start, countdown, week }) {
    const g = run && run.game;
    const [face, text] = mood(run);
    const streak = g ? g.streak + (g.outside && g.phase === 'brief' ? 1 : 0) : 0;
    const xp = g && (run.tonight || g.phase !== 'end') ? g.xpToday : 0;
    return `<div class="home"><aside>
      <h1>LeetLevel</h1>
      ${streakCard(g, streak, week)}
      <button class="mascot" data-do="coach">${Sprites.img(face, 112, 'Bit the cat')}<p>${text}<u>Press me to chat</u></p></button>
      <button class="go wide" data-do="${start.action}">${start.label}</button>
      ${countdown ? `<p class="soft">Next lesson opens at midnight, ${countdown} from now.</p>` : ''}
      ${demo ? '<p class="soft">Recording mode. Seven days play in a row and nothing is saved.</p>' : ''}
      <ul class="chips">
        <li>${Sprites.img('freeze', 40)}<div><b>${g ? g.freezes : 1}</b>${g && g.freezes !== 1 ? 'freezes' : 'freeze'}</div></li>
        <li><div><b>Level ${profile.level}</b>${profile.toNext} XP to next</div></li>
      </ul>
      <div class="goal"><p>Today's goal: ${Math.min(xp, GOAL)} of ${GOAL} XP${xp >= GOAL ? '. Done!' : ''}</p><div class="total"><i style="width:${Math.min(100, (100 * xp) / GOAL)}%"></i></div></div>
    </aside><div class="path">${todayList(profile.solved, week)}${overview(profile.solved, stats)}<h2>Problems, step by step</h2><p class="soft">Press a problem to read it and solve it on LeetCode.</p>${path(profile.solved)}
      <details><summary>How it works</summary><ul>
        <li>One lesson a day, about four minutes on the clock. It stops while you solve on LeetCode. Pick a problem and spot the pattern that solves it.</li>
        <li>Follow the steps for that problem, solve it on LeetCode and come back. One real solve before midnight keeps the streak.</li>
        <li>An easy first problem warms you up, so the next two cost half the energy.</li>
        <li>A freeze covers one missed day. Every 5-day streak earns another.</li>
        <li>Unsolved problems wait on your desk. At ${BACKLOG_LIMIT} the week ends.</li>
      </ul></details>
    </div></div>`;
  }
  return { html, isLocked, nextAfter, toggle: (id) => { openNode = openNode === id ? null : id; } };
})();
