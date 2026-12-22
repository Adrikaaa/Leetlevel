// Connects the rules in engine.js to the page.
(() => {
  const $ = (id) => document.getElementById(id);
  const root = $('game');
  const last = {};
  let game = null;
  // Adding #week to the address plays all seven days in a row, for recording a demo.
  const QUICK = Profile.DEMO;
  let daily = false; // true while playing one game day per real day
  let calendar = 0; // the real day the daily run is on
  let paused = false;
  let toast = '';
  let openTopic = null; // the topic page that is open, if any
  let openId = null; // the question opened from the roadmap
  let redo = null; // the question being redone from memory: { id, code, step: write, checking, check or done, verdict, wait }
  let clock = 0;
  let prev = 0;
  let drawn = 0;

  // Only touch the DOM when something changed, so a click is never lost to a redraw.
  const set = (id, html) => { if (last[id] !== html) { last[id] = html; $(id).innerHTML = html; } };
  const tag = (p) => `<em class="tag ${p.level}">${p.level[0].toUpperCase() + p.level.slice(1)}</em>`;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  const today = () => Daily.dayNumber(new Date());
  function loadDaily() {
    try {
      const data = JSON.parse(localStorage.getItem('jop-daily'));
      return data ? { calendar: data.calendar, game: Game.load(PROBLEMS, data.game) } : null;
    } catch { return null; }
  }
  function saveDaily() {
    // In the middle of a lesson, only the stop after a spotted problem is safe to come back to.
    if (!daily || !game || (game.phase === 'play' && game.desk?.state !== 'spotted')) return;
    try { localStorage.setItem('jop-daily', JSON.stringify({ calendar, game: game.save() })); } catch { /* the run lasts until the tab closes */ }
  }
  const locked = () => daily && game.phase === 'night' && today() <= calendar;
  function roadmapStop() {
    const s = Coach.stats();
    return s.next ? `Next on your roadmap: ${plural(Math.min(s.pace, s.next.left), 'problem')} on ${s.next.name}. ${s.done} of ${s.total} done so far.` : 'Your roadmap is finished.';
  }

  const TOASTS = { chai: 'Chai. Better.' };

  // The run as the home screen sees it. "tonight" means today's lesson is already played.
  function currentRun() {
    const run = QUICK ? null : loadDaily();
    if (run && run.game.phase !== 'end') {
      // Show missed days straight away, not only once a lesson is opened.
      run.calendar = Daily.catchUp(run.game, run.calendar, today());
      run.justEnded = run.game.phase === 'end';
    }
    if (run) run.tonight = (run.game.phase === 'night' || run.game.phase === 'end') && today() <= run.calendar;
    return run;
  }
  function weekOf(run) {
    const g = run && run.game;
    // A finished week from earlier says nothing about this one.
    const old = !g || (g.phase === 'end' && !run.tonight);
    const now = QUICK ? 0 : Daily.weekday(today());
    return DAYS.map((d, i) => ({ name: d.name, now: i === now, mark: old ? null : i === now && g.outside && g.phase === 'brief' ? true : g.marks[i] }));
  }
  function home() {
    const run = currentRun();
    const g = run && run.game;
    let start = { action: 'daily', label: 'Start your first lesson' };
    if (QUICK) start = { action: 'new', label: 'Start the week' };
    else if (g && g.phase === 'end') start = run.tonight && g.ending === 'won' ? { action: 'coach', label: 'Done for today' } : { action: 'daily', label: run.justEnded ? 'See how the week ended' : 'Start a new week' };
    else if (g && run.tonight) start = { action: 'daily', label: g.marks.at(-1) === null ? 'Solve one for real' : "See today's problems" };
    else if (g) start = { action: 'daily', label: g.phase === 'play' ? 'Continue your lesson' : "Start today's lesson" };
    const week = weekOf(run);
    return Home.html({ run, profile: Profile, stats: Coach.stats(), demo: QUICK, start, week });
  }

  function brief(g) {
    const d = g.today;
    const revise = g.queue.filter((p) => p.revise).length;
    return `<h2>${g.today.name}: ${d.title}</h2><p>${d.note}</p>
      ${[false, 'frozen'].includes(g.marks.at(-1)) ? '<p><strong>You missed the last day. Solve at least one today, or the week ends.</strong></p>' : ''}
      ${daily ? `<p>${roadmapStop()}</p><p><button data-do="coach">Chat with Bit</button></p>` : ''}
      <p>${plural(g.queue.length, 'problem')} on your desk${revise ? `, including ${revise} to revise from last night` : ''}.</p>
      <button class="go" data-do="day">Start the lesson</button>`;
  }

  const NIGHT = {
    skipped: 'You did not play that day.',
    midnight: 'Midnight. That is all the evening you had.',
    burnout: 'You ran out of energy and fell asleep at the desk. Tomorrow starts tired.',
    cleared: 'The desk is clear.',
    sleep: 'You stopped on purpose and went to bed.',
  };
  function leetcode(g) {
    if (g.real.every((p) => p.done)) return '';
    const form = (label) => `<form id="lcForm"><label for="lcUser">${label}</label><div><input id="lcUser" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="LeetCode username"><button>Connect</button></div></form>`;
    if (!LeetCode.user) return form(LeetCode.state === 'missing' ? 'That is not a LeetCode username. Try again:' : 'Connect your public LeetCode profile to check these automatically');
    if (LeetCode.state === 'missing') return form(`No LeetCode profile is called ${LeetCode.user}. Try again:`);
    const text = {
      idle: `Connected to ${LeetCode.user}.`,
      checking: `Checking ${LeetCode.user} on LeetCode...`,
      ok: `Checked ${LeetCode.user}. LeetCode shows no accepted solution from today for the ones still open.`,
      down: 'LeetCode could not be checked right now, so mark your solves yourself.',
    }[LeetCode.state];
    return `<p>${text}</p><p><button data-do="check" ${LeetCode.state === 'checking' ? 'disabled' : ''}>Check LeetCode now</button> <button data-do="unlink">Change username</button></p>`;
  }
  // The honest button is only for when LeetCode can't be checked.
  const byHand = () => !LeetCode.user || LeetCode.state === 'down' || LeetCode.state === 'missing';

  function markSolved(id) {
    const p = game.solvedForReal(id);
    if (!p) return;
    Profile.addSolved(p.id);
  }
  // Ticks off a question solved from the roadmap, and lets it count for today's streak.
  function solveFromRoadmap(id) {
    const p = PROBLEMS.find((x) => x.id === id);
    if (!p || Profile.solved.includes(id)) return;
    let xp = LEVELS[p.level].points * 2;
    if (!QUICK) {
      ACTIONS.daily();
      const before = game.score;
      game.solvedOutside(p);
      if (game.phase !== 'end') xp = game.score - before;
      after();
      saveDaily();
      game = null;
    }
    Profile.addSolved(id);
    Profile.addXp(xp);
  }
  async function checkOpen() {
    const p = PROBLEMS.find((x) => x.id === openId);
    if (!p || !LeetCode.user || Profile.solved.includes(p.id)) return;
    const pending = LeetCode.check([{ ...p, done: false }]);
    render();
    const found = await pending;
    if (!game) found.forEach((x) => solveFromRoadmap(x.id));
    render();
  }
  async function checkLeetCode() {
    if (!game) return checkOpen();
    const g = game;
    if (!(g.phase === 'night' || g.desk?.state === 'spotted') || !LeetCode.user || g.real.every((p) => p.done)) return;
    const pending = LeetCode.check(g.real);
    render();
    const found = await pending;
    if (game === g && ['night', 'play'].includes(g.phase)) {
      const xp = game.score;
      found.forEach((p) => markSolved(p.id));
      Profile.addXp(game.score - xp);
      after();
      saveDaily();
    }
    render();
  }

  function night(g) {
    const n = g.night;
    const mark = g.marks.at(-1);
    const last = g.marks.length === DAYS.length;
    const list = g.real.length ? `<h3>Now solve them for real</h3>
      <p>${mark === true ? 'Your streak is safe. Any you leave come back tomorrow.' : `Solve at least one on LeetCode ${daily ? 'before midnight' : 'before the next day'} to keep your streak. Any you leave come back tomorrow.`}</p>
      <ul class="real">${g.real.map((p) => `<li>${tag(p)}<a href="${p.url}" target="_blank" rel="noopener">${p.title}</a>${p.done ? '<b>Solved</b>' : byHand() ? `<button data-do="real" data-i="${p.id}">I solved it</button>` : '<i>Not solved yet</i>'}</li>`).join('')}</ul>${leetcode(g)}` : '';
    const wait = Daily.untilMidnight(new Date());
    const go = locked() && !(last && mark !== null)
      ? `<p><strong>${last ? 'The week ends' : `${DAYS[g.day + 1].name}'s lesson opens`} at midnight, in ${wait}.</strong></p><button data-do="coach">Chat with Bit</button> <button data-do="home">Back to your roadmap</button>`
      : `<button class="go" data-do="${daily && !last ? 'daily' : 'next'}">${last ? 'Finish the week' : 'Next day'}</button>`;
    const safe = mark === true;
    const face = safe ? 'flame' : mark === 'frozen' ? 'freeze' : 'flameOff';
    const title = safe ? `${plural(g.streak, 'day')} in a row` : mark === null ? 'Streak not safe yet' : mark === 'frozen' ? 'Streak frozen' : 'Streak broken';
    return `<div class="result ${safe ? 'safe' : ''}">${Sprites.img(face, 96)}<div><h2>${title}</h2><p>+${g.xpToday} XP today</p></div></div>
      <p>${NIGHT[n.reason]} ${n.solved ? `You cracked ${n.solved} tonight.` : mark === true ? 'You solved one from your roadmap, so today counts.' : `Nothing solved today. ${mark === 'frozen' ? 'A streak freeze covered it. ' : ''}Do not miss tomorrow, even if it is just one easy problem.`}</p>
      ${list}<p>Energy tomorrow: ${n.energy}${n.early ? `, with ${n.early} from going to bed early` : ''}.</p>${go}`;
  }

  const ENDINGS = {
    won: ['You finished the week', 'Not every evening was good. You showed up anyway.'],
    twice: ['Two days missed in a row', 'One missed day is an accident. The second one is how streaks end. Next time, save a bad day with one easy problem.'],
    backlog: ['The pile won', 'You looked at the desk and closed the laptop. Next time, clear small ones first so the pile never gets this tall.'],
  };
  function end(g) {
    const [head, text] = ENDINGS[g.ending];
    const missed = [...g.missed.values()].slice(0, 6);
    return `<h2>${head}</h2><p>${text}</p>
      <div class="stats"><div><b>${g.best}</b>day best streak</div><div><b>${g.solved}</b>patterns spotted</div><div><b>${g.realSolved}</b>solved on LeetCode</div><div><b>${g.score}</b>XP</div></div>
      <button class="go" data-do="home">Back to your roadmap</button>
      <p><button data-do="coach">Plan your real practice with Bit</button></p>
      ${missed.length ? `<h3>Patterns to revise for real</h3><ul>${missed.map((p) => `<li><strong>${p.title}: ${p.answer}.</strong> ${p.why}</li>`).join('')}</ul>` : ''}`;
  }

  function queue(g) {
    return `<h2>${g.queue.length ? 'On the pile' : 'Nothing left on the pile'}</h2><div class="cards">${g.queue.map((p, i) =>
      `<button class="card" data-do="pick" data-i="${i}" ${g.desk ? 'disabled' : ''}><span>${p.title}</span>${p.revise ? '<em class="tag revise">Revise</em>' : ''}${tag(p)}</button>`).join('')}</div>`;
  }

  // Every question has the same four steps, so it is always clear what comes next.
  const STEP_NAMES = ['Spot the pattern', 'Make a plan', 'Solve it on LeetCode', 'Come back'];
  const stepper = (now, names = STEP_NAMES) => `<ol class="steps">${names.map((name, i) => `<li class="${i < now ? 'past' : i === now ? 'now' : ''}"><b>${i + 1}</b>${name}</li>`).join('')}</ol>`;
  const link = (p, cls = '') => `<a class="lc ${cls}" href="${p.url}" target="_blank" rel="noopener">Open on LeetCode</a>`;

  function spotted(g) {
    const { p } = g.desk;
    const done = g.real.find((x) => x.id === p.id)?.done;
    const topic = Coach.stats().topics.find((t) => t.name === p.topic);
    return `${stepper(done ? 4 : 2)}${tag(p)}<h2>${p.title}</h2>
      <p><strong>${p.answer}.</strong> ${p.why}</p>
      <details><summary>Read the question again</summary>${question(p)}</details>
      <h3>Your plan</h3>${plan(p)}
      ${done ? `<p class="cleared">Solved for real. ${p.topic} is now ${topic.done} of ${topic.goal} on your roadmap.</p>`
        : `<div class="row">${link(p, 'big')}${byHand() ? `<button data-do="real" data-i="${p.id}">I solved it</button>` : ''}</div><p>The clock is stopped. Take as long as you need, then come back here.</p>${leetcode(g)}`}
      <div class="row"><button class="${done ? 'go' : ''}" data-do="proceed">${done ? 'Continue' : 'Solve it later'}</button></div>`;
  }

  const plan = (p) => `<ol class="plan">${PATTERNS[p.answer].steps.map((x) => `<li>${x}</li>`).join('')}</ol>`;

  function question(p) {
    const q = QUESTIONS[p.id];
    return `<p class="ask">${q.ask}</p><div class="${q.pic ? 'show' : ''}">${q.pic ? Pictures.draw(q.pic) : ''}<div>
      ${q.ex.map(([input, output, why], i) => `<div class="example"><b>Example ${i + 1}</b><p><span>Input</span><code>${input}</code></p><p><span>Output</span><code>${output}</code></p>${why ? `<p><span>Why</span>${why}</p>` : ''}</div>`).join('')}</div></div>`;
  }

  // One question opened from the roadmap: read it, solve it on LeetCode, come back.
  function page(id) {
    const p = PROBLEMS.find((x) => x.id === id);
    const done = Profile.solved.includes(id);
    const topic = Coach.stats().topics.find((t) => t.name === p.topic);
    const next = done && Home.nextAfter(p, Profile.solved);
    return `<button class="crumb" data-do="topic" data-i="${p.topic}">See all of ${p.topic}</button><article class="sheet">
      ${stepper(done ? 3 : 1, ['Read the question', 'Solve it on LeetCode', 'Come back'])}${tag(p)}<h2>${p.title}</h2>
      ${question(p)}
      <details><summary>Show me a plan</summary><p><strong>${p.answer}.</strong> ${p.why}</p>${plan(p)}</details>
      ${done ? `<p class="cleared">Solved for real. ${p.topic} is now ${topic.done} of ${topic.goal} on your roadmap.</p>
        <div class="row">${next ? `<button class="go" data-do="node" data-i="${next.id}">Next question</button>` : ''}${link(p)}</div>`
        : `<div class="row">${link(p, 'big')}${byHand() ? `<button data-do="real" data-i="${p.id}">I solved it</button>` : ''}</div>
        <p>LeetCode opens in a new tab. Solve it there, then come back here to tick it off.</p>${leetcode({ real: [{ ...p, done }] })}`}</article>`;
  }

  // A solved question, written again from memory. There is no LeetCode link here, because the old solution is on LeetCode.
  const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function redoPage({ id, code, step, wait, verdict }) {
    const p = PROBLEMS.find((x) => x.id === id);
    const names = ['Write it from memory', 'Check it', 'Done'];
    const head = `<article class="sheet">${stepper(step === 'write' ? 0 : step === 'done' ? 2 : 1, names)}<em class="tag revise">Revise</em> ${tag(p)}<h2>${p.title}</h2>`;
    if (step === 'done') {
      return `${head}<p class="cleared">${wait === null ? 'You have learned this one. It will not come back.' : `Saved. It comes back ${wait === 1 ? 'tomorrow' : `in ${wait} days`}.`}</p>
        <div class="row"><button class="go" data-do="home">Home</button></div></article>`;
    }
    const yes = (label, kind = 'go') => `<button class="${kind}" data-do="redoEnd" data-i="yes">${label}</button>`;
    const no = '<button data-do="redoEnd" data-i="no">Ask me again tomorrow</button>';
    const fix = (kind) => `<button class="${kind}" data-do="redoWrite">Fix my code</button>`;
    const says = (text) => `<div class="says">${Sprites.img(verdict && !verdict.correct ? 'catSad' : 'cat', 64)}<p aria-live="polite">${text}</p></div>`;
    const below = {
      write: () => `<div class="row"><button class="go" data-do="redoCheck">Check my code</button></div>
        <details><summary>I forgot. Show me a plan</summary><p><strong>${p.answer}.</strong> ${p.why}</p>${plan(p)}</details>`,
      checking: () => says('Reading your code. This can take up to a minute.'),
      check: () => (verdict
        ? `${says(`<strong>${verdict.correct ? 'This looks right.' : 'Not quite yet.'}</strong> ${escape(verdict.feedback)}`)}
          <div class="row">${verdict.correct ? `${yes('Finish')}${fix('')}` : `${fix('go')}${no}${yes('I think it is right', 'plain')}`}</div>`
        : `<h3>Check it yourself</h3><p>Bit can't read your code right now, so follow it line by line with the example. Do you get the output shown above?</p>
          <p><strong>${p.answer}.</strong> ${p.why}</p>${plan(p)}<div class="row">${yes('Yes, I got it right')}${fix('')}${no}</div>`),
    }[step]();
    return `${head}${question(p)}
      <label class="codeLabel" for="code">Your solution, in any language</label>
      <textarea id="code" maxlength="6000" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Start from a blank page. No peeking." ${step === 'write' ? '' : 'readonly'}>${escape(code)}</textarea>
      ${below}</article>`;
  }
  // Bit reads the code when the server has an AI key. Otherwise the page asks the player to check it.
  async function checkRedo() {
    const code = $('code').value;
    if (!code.trim()) { $('code').focus(); return; }
    const mine = redo = { ...redo, code, step: 'checking', verdict: null };
    let verdict = null;
    if (location.protocol.startsWith('http')) {
      render();
      try {
        const res = await fetch('/api/check', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: redo.id, code }),
          signal: AbortSignal.timeout(58000),
        });
        if (res.ok) verdict = await res.json();
      } catch { /* the player checks it instead */ }
    }
    if (redo !== mine) return;
    redo = { ...redo, step: 'check', verdict };
    render();
  }

  function desk(g) {
    const d = g.desk;
    if (d && d.state === 'spotted') return spotted(g);
    if (!d) {
      const tip = g.solvedToday === 0
        ? 'Nothing solved yet today. An easy one first makes the rest cheaper.'
        : g.warm ? `You are warmed up. The next ${g.warm === 1 ? 'problem costs' : '2 problems cost'} half the energy.` : 'Do another, or stop here and wake up rested.';
      return `<h2>${g.solvedToday ? 'What next?' : 'Pick a problem'}</h2><p class="clue">${tip}</p>${toast ? `<p>${toast}</p>` : ''}
        ${g.solvedToday ? '<div class="row"><button class="go" data-do="sleep"><kbd>S</kbd>Call it a night</button></div>' : ''}`;
    }
    const head = `${stepper(d.state === 'read' ? 0 : 1)}${tag(d.p)}${d.p.revise ? ' <em class="tag revise">Revise</em>' : ''}<h2>${d.p.title}</h2>`;
    if (d.state === 'code') {
      return `${head}<p><strong>${d.p.answer}.</strong> ${d.p.why}</p><div class="bar"><i id="work"></i></div>
        <p>${d.cold ? 'Writing it up slowly. You started cold on a big one.' : 'Writing it up.'}</p>`;
    }
    if (d.state === 'why') {
      return `${head}<p>${d.options[d.chosen]} does not fit here. <strong>${d.p.answer}.</strong> ${d.p.why}</p>
        <p>It comes back tomorrow as revision. The clock is stopped while you read.</p>
        <div class="row"><button class="go" data-do="got"><kbd>Enter</kbd>Got it</button></div>`;
    }
    return `${head}${question(d.p)}<h3>Which pattern fits?</h3><div class="options">${d.options.map((o, i) =>
      `<button data-do="answer" data-i="${i}" ${d.out.includes(i) ? 'disabled class="out"' : ''}><kbd>${i + 1}</kbd>${o}</button>`).join('')}</div>
      <div class="row">${link(d.p)}<button class="plain" data-do="back">Put it back</button>${toast ? `<span>${toast}</span>` : ''}</div>`;
  }

  function tools(g) {
    const t = g.tools;
    const busy = g.desk && g.desk.state !== 'read';
    const read = g.desk && g.desk.state === 'read';
    const b = (key, name, label, note, off) => `<button data-do="tool" data-i="${name}" ${!t[name] || busy || off ? 'disabled' : ''}><kbd>${key}</kbd>${label}<small>${t[name] ? note : 'Used up for today'}</small></button>`;
    return b('C', 'chai', 'Chai break', '+24 energy, costs 20 seconds')
      + b('H', 'hint', 'Read a hint', `Rules out wrong patterns, costs 10 seconds, ${t.hint} left`, !read);
  }

  const time = (g) => { const s = Math.ceil(g.time); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const stopped = (g) => !!g.desk && ['why', 'spotted'].includes(g.desk.state);

  // The bar at the top. On the home screen it shows the saved run, or a fresh start.
  const WEEK_CLASS = { true: 'kept', false: 'missed', frozen: 'frozen', before: 'before' };
  function hud(g) {
    const run = g ? null : currentRun();
    const shown = g || (run && run.game.phase !== 'end' ? run.game : null);
    const week = g ? DAYS.map((d, i) => ({ name: d.name, now: i === g.day, mark: g.marks[i] })) : weekOf(run);
    const day = week.find((d) => d.now);
    const lit = shown ? shown.streak + (shown.outside && !['night', 'end'].includes(shown.phase) ? 1 : 0) : run && run.game.ending === 'won' ? run.game.streak : 0;
    set('dayName', day.name);
    set('clock', !g ? (day.mark === true ? 'Done for today' : 'Today') : g.phase === 'play' ? (stopped(g) ? 'Clock stopped' : `${time(g)} left`) : g.phase === 'brief' ? 'Evening' : 'Night');
    $('streak').className = lit ? 'lit' : '';
    set('streak', `${Sprites.img(lit ? 'flame' : 'flameOff', 52)}<b>${lit}</b><span>day<br>streak</span>`);
    set('week', week.map((d) => `<li class="${WEEK_CLASS[d.mark] || ''} ${d.now ? 'now' : ''}" title="${d.name}">${d.name[0]}</li>`).join(''));
    const energy = shown ? Math.max(0, Math.ceil(shown.energy)) : 100;
    const backlog = shown ? shown.backlog : DAYS[0].add;
    $('energy').value = energy;
    set('energyNum', String(energy));
    $('backlog').max = BACKLOG_LIMIT;
    $('backlog').value = backlog;
    set('backlogNum', String(backlog));
  }

  function render() {
    const g = game;
    const playing = !!g && g.phase === 'play';
    $('play').hidden = !playing;
    root.classList.toggle('title', !g);
    $('bit').hidden = playing || $('coach').open;
    root.classList.toggle('busy', !!(g && g.desk));
    $('pause').hidden = !playing;
    $('homeBtn').hidden = !g && !openId && !openTopic && !redo;
    $('panel').classList.toggle('over', paused);
    // Do not redraw the panel under someone typing their username.
    if (document.activeElement?.id !== 'lcUser') set('panel', paused ? '<h2>Paused</h2><p>The streak will wait.</p><button class="go" data-do="pause">Keep going</button>'
      : !g ? (redo ? redoPage(redo) : openId ? page(openId) : openTopic ? Home.topic(openTopic, Profile.solved) : home()) : { brief, night, end }[g.phase]?.(g) ?? '');
    hud(g);
    if (!playing) return;
    set('queue', queue(g));
    set('desk', desk(g));
    set('tools', tools(g));
    if (g.desk && g.desk.state === 'code') $('work').style.width = `${100 * (1 - g.desk.left / g.desk.total)}%`;
  }

  function sceneState() {
    const g = game;
    if (!g) return { late: 0.55, energy: 80, typing: true, books: ['hard', 'medium', 'medium', 'easy', 'easy'], marks: [true, true] };
    const waiting = [...g.later, ...g.queue];
    return {
      late: g.phase === 'brief' ? 0 : g.phase === 'play' ? 1 - g.time / g.today.len : 1,
      energy: g.energy, typing: !!(g.desk && g.desk.state === 'code'),
      books: waiting.map((p) => p.level).sort((a, b) => 'hme'.indexOf(a[0]) - 'hme'.indexOf(b[0])), marks: g.marks,
    };
  }

  const ACTIONS = {
    new: () => { daily = false; game = newWeek(0, 1); toast = ''; },
    home: () => { game = null; openId = null; openTopic = null; redo = null; paused = false; },
    node: (i) => { openId = i; },
    redo: (i) => { redo = { id: i, code: '', step: 'write' }; },
    redoWrite: () => { redo = { ...redo, step: 'write', verdict: null }; },
    redoCheck: () => { checkRedo(); },
    redoEnd: (i) => {
      const wait = Profile.redone(redo.id, i === 'yes');
      if (i === 'yes') Profile.addXp(10);
      redo = { ...redo, step: 'done', wait };
    },
    topic: (i) => { openTopic = i; openId = null; },
    proceed: () => game.proceed(),
    daily: () => {
      const run = loadDaily();
      daily = true;
      toast = '';
      if (run && run.game.phase !== 'end') {
        game = run.game;
        calendar = Daily.catchUp(game, run.calendar, today());
      } else {
        // A finished week hands its streak to the next one, unless days were missed in between.
        const keep = run && run.game.ending === 'won' && today() - run.calendar <= 1;
        game = newWeek(keep ? run.game.streak : 0, keep ? run.game.freezes : 1, Daily.weekday(today()));
        calendar = today();
      }
    },
    day: () => game.startDay(),
    next: () => game.nextDay(),
    pick: (i) => { toast = ''; game.pick(Number(i)); },
    answer: (i) => { toast = ''; game.answer(Number(i)); },
    back: () => game.putBack(),
    got: () => game.gotIt(),
    sleep: () => game.sleepNow(),
    real: (i) => (game ? markSolved(i) : solveFromRoadmap(i)),
    check: () => { checkLeetCode(); },
    unlink: () => LeetCode.setUser(''),
    tool: (i) => game.useTool(i),
    coach: () => {
      if (game && game.phase === 'play') paused = true;
      Coach.open();
    },
    pause: () => { if (paused || (game && game.phase === 'play')) paused = !paused; },
  };
  const newWeek = (streak, freezes, firstDay = 0) => new Game(PROBLEMS, { firstDay, solved: Profile.solved, streak, freezes });

  function act(name, i) {
    const from = game;
    const where = () => `${openTopic}/${openId}/${redo?.id}/${redo?.step === 'done'}`;
    const was = where();
    const xp = game ? game.score : 0;
    Sound.unlock();
    ACTIONS[name](i);
    if (game && game === from) Profile.addXp(game.score - xp);
    after();
    saveDaily();
    render();
    if (['new', 'daily', 'home', 'day', 'next'].includes(name) || where() !== was || !game !== !from) scrollTo(0, 0);
  }

  function after() {
    if (!game) return;
    for (const e of game.events.splice(0)) {
      Sound.play(e.type);
      if (TOASTS[e.type]) toast = TOASTS[e.type];
      if (e.type === 'solved') toast = '';
      if (e.type === 'won' || e.type === 'lost') {
        if (!QUICK) try { localStorage.setItem('jop-weak', JSON.stringify([...new Set([...game.missed.values()].map((p) => p.answer))])); } catch { /* the coach works without it */ }
      }
    }
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (b && !b.disabled) act(b.dataset.do, b.dataset.i);
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'lcForm') return;
    e.preventDefault();
    LeetCode.setUser($('lcUser').value);
    $('lcUser').blur();
    render();
    checkLeetCode();
  });
  // Coming back from the LeetCode tab checks again.
  window.addEventListener('focus', checkLeetCode);
  $('pause').addEventListener('click', () => act('pause'));
  $('coachBtn').addEventListener('click', () => act('coach'));
  $('mute').addEventListener('click', () => { $('mute').textContent = Sound.toggle() ? 'Sound on' : 'Sound off'; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && game && game.phase === 'play' && game.desk?.state !== 'spotted') { paused = true; render(); } });

  document.addEventListener('keydown', (e) => {
    if ($('coach').open || ['lcUser', 'code'].includes(e.target.id)) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') return act(game ? 'pause' : 'home');
    if (!game || game.phase !== 'play' || paused) return;
    const d = game.desk;
    if (k >= '1' && k <= '9') act(d ? 'answer' : 'pick', Number(k) - 1);
    else if (k === 'c') act('tool', 'chai');
    else if (k === 'h') act('tool', 'hint');
    else if (k === 's') act('sleep');
    else if (k === 'enter' && d && d.state === 'why') { e.preventDefault(); act('got'); }
  });

  function frame(now) {
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    clock += dt;
    if (game && !paused) {
      const before = game.phase;
      const xp = game.score;
      game.tick(dt);
      Profile.addXp(game.score - xp);
      after();
      if (game.phase !== before) { saveDaily(); checkLeetCode(); }
    }
    // Between days nothing moves but the countdown, so once a second is enough.
    if ((game && game.phase === 'play' && !paused) || now - drawn > 1000) { drawn = now; render(); }
    Scene.draw(sceneState(), clock);
    requestAnimationFrame(frame);
  }
  render();
  requestAnimationFrame(frame);
})();
