// Connects the rules in engine.js to the page.
(() => {
  const $ = (id) => document.getElementById(id);
  const root = $('game');
  const last = {};
  let game = null;
  // Adding #week to the address plays all seven days in a row, for recording a demo.
  const QUICK = location.hash === '#week';
  let daily = false; // true while playing one game day per real day
  let calendar = 0; // the real day the daily run is on
  let paused = false;
  let toast = '';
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
    if (!daily || !game || game.phase === 'play') return;
    try { localStorage.setItem('jop-daily', JSON.stringify({ calendar, game: game.save() })); } catch { /* the run lasts until the tab closes */ }
  }
  const locked = () => daily && game.phase === 'night' && today() <= calendar;
  // In a daily run the names follow the real calendar.
  const dayName = (i) => (daily ? new Date((calendar - game.day + i) * 86400000).toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' }) : DAYS[i].name);
  function roadmapStop() {
    const s = Coach.stats();
    return s.next ? `Today on your real roadmap: ${plural(Math.min(s.pace, s.next.left), 'problem')} on ${s.next.name}. ${s.done} of ${s.total} done so far.` : 'Your real roadmap is finished.';
  }

  const TOASTS = {
    scroll: 'That was not five minutes.',
    ignored: 'You feel bad about ignoring that.',
    call: 'That helped more than you expected.',
    chai: 'Chai. Better.',
    phone: 'The phone is in the other room. Quiet for a while.',
  };

  function dailyLabel() {
    const run = loadDaily();
    if (!run || run.game.phase === 'end') return 'Start day 1';
    if (run.game.phase === 'night' && today() <= run.calendar) return `See tonight's problems`;
    return `Continue day ${run.game.phase === 'night' ? run.game.day + 2 : run.game.day + 1}`;
  }

  function title() {
    let best = '';
    try { best = localStorage.getItem('jop-best') || ''; } catch { /* storage may be blocked */ }
    return `<h1>LeetLevel</h1>
      <p>You want to practise DSA every day. So does everyone, until about Wednesday. Keep your streak alive for one week of tired evenings, buzzing phones and a pile of problems that keeps growing.</p>
      <button class="go" data-do="${QUICK ? 'new' : 'daily'}">${QUICK ? 'Start the quick week' : dailyLabel()}</button>
      <p>${QUICK ? 'Recording mode: all seven evenings, one after another.' : 'One evening per real day. The next one opens at midnight, and a day you skip counts as missed.'}</p>
      <p><button data-do="coach">Open the study coach</button></p>
      ${best ? `<p>Your best score: ${Number(best) || 0}</p>` : ''}
      <h3>How to play</h3>
      <ul>
        <li>Pick a problem from the pile and spot the pattern that solves it.</li>
        <li>Each night, solve what you cracked on LeetCode. One real solve keeps the streak. Miss two days in a row and the run ends.</li>
        <li>An easy first problem warms you up, so the next two cost half the energy.</li>
        <li>Unsolved problems stay on the pile. At ${BACKLOG_LIMIT}, you give up.</li>
      </ul>`;
  }

  function brief(g) {
    const d = g.today;
    const revise = g.queue.filter((p) => p.revise).length;
    return `<h2>${dayName(g.day)}: ${d.title}</h2><p>${d.note}</p>
      ${g.marks.at(-1) === false ? '<p><strong>You missed the last day. Solve at least one tonight, or the run ends.</strong></p>' : ''}
      ${daily ? `<p>${roadmapStop()}</p><p><button data-do="coach">Open the study coach</button></p>` : ''}
      <p>${plural(g.queue.length, 'problem')} on the desk${revise ? `, including ${revise} to revise from last night` : ''}.</p>
      <button class="go" data-do="day">Sit down to study</button>`;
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
    if (p) Coach.add(p.answer);
  }
  async function checkLeetCode() {
    const g = game;
    if (!g || g.phase !== 'night' || !LeetCode.user || g.real.every((p) => p.done)) return;
    const pending = LeetCode.check(g.real);
    render();
    const found = await pending;
    if (game === g && g.phase === 'night') {
      found.forEach((p) => markSolved(p.id));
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
      <p>${mark ? 'Your streak is safe. Any you leave come back tomorrow.' : `Solve at least one on LeetCode ${daily ? 'before midnight' : 'before the next day'} to keep your streak. Any you leave come back tomorrow.`}</p>
      <ul class="real">${g.real.map((p) => `<li>${tag(p)}<a href="${p.url}" target="_blank" rel="noopener">${p.title}</a>${p.done ? '<b>Solved</b>' : byHand() ? `<button data-do="real" data-i="${p.id}">I solved it</button>` : '<i>Not solved yet</i>'}</li>`).join('')}</ul>${leetcode(g)}` : '';
    const wait = Daily.untilMidnight(new Date());
    const go = locked() && !(last && mark !== null)
      ? `<p><strong>${last ? 'The week ends' : `Day ${g.day + 2} opens`} at midnight, in ${wait}.</strong></p><button data-do="coach">Open the study coach</button> <button data-do="home">Back to the start</button>`
      : `<button class="go" data-do="${daily && !last ? 'daily' : 'next'}">${last ? 'Finish the week' : 'Next day'}</button>`;
    return `<h2>${mark ? `Streak: ${plural(g.streak, 'day')}` : mark === null ? 'Streak not safe yet' : 'Streak broken'}</h2>
      <p>${NIGHT[n.reason]} ${n.solved ? `You cracked ${n.solved} tonight.` : 'Nothing solved today. One bad day is fine. Do not miss tomorrow, even if it is just one easy problem.'}</p>
      ${list}<p>Energy tomorrow: ${n.energy}${n.early ? `, with ${n.early} from going to bed early` : ''}.</p>${go}`;
  }

  const ENDINGS = {
    won: ['You made it to Sunday night', 'Not every evening was good. You showed up anyway.'],
    twice: ['Two days missed in a row', 'One missed day is an accident. The second one is how streaks end. Next time, save a bad day with one easy problem.'],
    backlog: ['The pile won', 'You looked at the desk and closed the laptop. Next time, clear small ones first so the pile never gets this tall.'],
  };
  function end(g) {
    const [head, text] = ENDINGS[g.ending];
    const missed = [...g.missed.values()].slice(0, 6);
    return `<h2>${head}</h2><p>${text}</p>
      <div class="stats"><div><b>${g.best}</b>day best streak</div><div><b>${g.solved}</b>patterns spotted</div><div><b>${g.realSolved}</b>solved on LeetCode</div><div><b>${g.score}</b>points</div></div>
      <button class="go" data-do="home">Play again</button>
      <p><button data-do="coach">Plan your real practice with the coach</button></p>
      ${missed.length ? `<h3>Patterns to revise for real</h3><ul>${missed.map((p) => `<li><strong>${p.title}: ${p.answer}.</strong> ${p.why}</li>`).join('')}</ul>` : ''}`;
  }

  function queue(g) {
    return `<h2>${g.queue.length ? 'On the pile' : 'Nothing left on the pile'}</h2><div class="cards">${g.queue.map((p, i) =>
      `<button class="card" data-do="pick" data-i="${i}" ${g.desk ? 'disabled' : ''}><span>${p.title}</span>${p.revise ? '<em class="tag revise">Revise</em>' : ''}${tag(p)}</button>`).join('')}</div>`;
  }

  function desk(g) {
    const d = g.desk;
    if (!d) {
      const tip = g.solvedToday === 0
        ? 'Nothing solved yet today. An easy one first makes the rest cheaper.'
        : g.warm ? `You are warmed up. The next ${g.warm === 1 ? 'problem costs' : '2 problems cost'} half the energy.` : 'You have one to solve for real tonight. Do more, or stop here and wake up rested.';
      return `<h2>${g.solvedToday ? 'What next?' : 'Pick a problem'}</h2><p class="clue">${tip}</p>${toast ? `<p>${toast}</p>` : ''}
        ${g.solvedToday ? '<div class="row"><button class="go" data-do="sleep"><kbd>S</kbd>Call it a night</button></div>' : ''}`;
    }
    const head = `${tag(d.p)}${d.p.revise ? ' <em class="tag revise">Revise</em>' : ''}<h2>${d.p.title}</h2><p class="clue">${d.p.clue}</p>`;
    if (d.state === 'code') {
      return `${head}<p><strong>${d.p.answer}.</strong> ${d.p.why}</p><div class="bar"><i id="work"></i></div>
        <p>${d.cold ? 'Writing it up slowly. You started cold on a big one.' : 'Writing it up.'}</p>`;
    }
    if (d.state === 'why') {
      return `${head}<p>${d.options[d.chosen]} does not fit here. <strong>${d.p.answer}.</strong> ${d.p.why}</p>
        <p>It comes back tomorrow as revision. The clock is stopped while you read.</p>
        <div class="row"><button class="go" data-do="got"><kbd>Enter</kbd>Got it</button></div>`;
    }
    return `${head}<div class="options">${d.options.map((o, i) =>
      `<button data-do="answer" data-i="${i}" ${d.out.includes(i) ? 'disabled class="out"' : ''}><kbd>${i + 1}</kbd>${o}</button>`).join('')}</div>
      <div class="row"><button class="plain" data-do="back">Put it back</button>${toast ? `<span>${toast}</span>` : ''}</div>`;
  }

  function tools(g) {
    const t = g.tools;
    const stopped = g.desk && g.desk.state === 'why';
    const read = g.desk && g.desk.state === 'read';
    const b = (key, name, label, note, off) => `<button data-do="tool" data-i="${name}" ${!t[name] || stopped || off ? 'disabled' : ''}><kbd>${key}</kbd>${label}<small>${t[name] ? note : 'Used up for today'}</small></button>`;
    return b('C', 'chai', 'Chai break', '+24 energy, costs some time')
      + b('P', 'phone', g.quiet > 0 ? 'Phone is away' : 'Put the phone away', 'Blocks distractions for a while')
      + b('H', 'hint', 'Read a hint', `Rules out wrong patterns, ${t.hint} left`, !read);
  }

  const pings = (g) => (g.desk && g.desk.state === 'why' ? '' : g.pings.map((p) =>
    `<div class="ping ${p.real ? 'real' : ''}" role="alert" style="left:calc((100% - 286px) * ${(0.35 + p.x * 0.65).toFixed(3)} + 8px);top:${(8 + p.y * 38).toFixed(1)}%"><strong>${p.from}</strong><p>${p.text}</p><div>
      <button data-do="no" data-i="${p.id}">Not now</button><button data-do="yes" data-i="${p.id}">${p.yes}</button></div></div>`).join(''));

  const time = (g) => {
    const m = Math.floor((1 - g.time / g.today.len) * 240 * (g.today.len < 30 ? 0.5 : 1)) + (g.today.len < 30 ? 120 : 0);
    if (g.time <= 0) return '12:00 AM';
    return `${8 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} PM`;
  };

  function render() {
    const g = game;
    const playing = !!g && g.phase === 'play';
    $('hud').hidden = !g;
    $('play').hidden = !playing;
    root.classList.toggle('title', !g);
    root.classList.toggle('busy', !!(g && g.desk));
    $('pause').hidden = !playing;
    $('panel').classList.toggle('over', paused);
    // Do not redraw the panel under someone typing their username.
    if (document.activeElement?.id !== 'lcUser') set('panel', paused ? '<h2>Paused</h2><p>The streak will wait.</p><button class="go" data-do="pause">Keep going</button>'
      : !g ? title() : { brief, night, end }[g.phase]?.(g) ?? '');
    if (!g) return;
    set('dayName', dayName(g.day));
    set('clock', playing ? time(g) : g.phase === 'brief' ? 'Evening' : 'Night');
    set('week', DAYS.map((d, i) => `<li class="${g.marks[i] === true ? 'kept' : g.marks[i] === false ? 'missed' : ''} ${i === g.day ? 'now' : ''}" title="${dayName(i)}">${dayName(i)[0]}</li>`).join(''));
    $('energy').value = Math.max(0, g.energy);
    set('energyNum', String(Math.max(0, Math.ceil(g.energy))));
    $('backlog').max = BACKLOG_LIMIT;
    $('backlog').value = g.backlog;
    set('backlogNum', String(g.backlog));
    if (!playing) return;
    set('queue', queue(g));
    set('desk', desk(g));
    set('tools', tools(g));
    set('pings', pings(g));
    if (g.desk && g.desk.state === 'code') $('work').style.width = `${100 * (1 - g.desk.left / g.desk.total)}%`;
  }

  function sceneState() {
    const g = game;
    if (!g) return { late: 0.55, energy: 80, pings: 0, typing: true, books: ['hard', 'medium', 'medium', 'easy', 'easy'], marks: [true, true] };
    const waiting = [...g.later, ...g.queue];
    return {
      late: g.phase === 'brief' ? 0 : g.phase === 'play' ? 1 - g.time / g.today.len : 1,
      energy: g.energy, pings: g.pings.length, typing: !!(g.desk && g.desk.state === 'code'),
      books: waiting.map((p) => p.level).sort((a, b) => 'hme'.indexOf(a[0]) - 'hme'.indexOf(b[0])), marks: g.marks,
    };
  }

  const ACTIONS = {
    new: () => { daily = false; game = new Game(PROBLEMS); toast = ''; },
    home: () => { game = null; },
    daily: () => {
      const run = loadDaily();
      daily = true;
      toast = '';
      if (run && run.game.phase !== 'end') {
        game = run.game;
        calendar = Daily.catchUp(game, run.calendar, today());
      } else {
        game = new Game(PROBLEMS);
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
    real: (i) => markSolved(Number(i)),
    check: () => { checkLeetCode(); },
    unlink: () => LeetCode.setUser(''),
    tool: (i) => game.useTool(i),
    yes: (i) => game.reply(Number(i), true),
    no: (i) => game.reply(Number(i), false),
    coach: () => {
      if (game && game.phase === 'play') paused = true;
      Coach.open();
    },
    pause: () => { if (paused || (game && game.phase === 'play')) paused = !paused; },
  };
  function act(name, i) {
    Sound.unlock();
    ACTIONS[name](i);
    after();
    saveDaily();
    render();
    if (['new', 'daily', 'home', 'day', 'next'].includes(name)) scrollTo(0, 0);
  }

  function after() {
    if (!game) return;
    for (const e of game.events.splice(0)) {
      Sound.play(e.type);
      if (TOASTS[e.type]) toast = TOASTS[e.type];
      if (e.type === 'solved') toast = '';
      if (e.type === 'won' || e.type === 'lost') {
        try { localStorage.setItem('jop-weak', JSON.stringify([...new Set([...game.missed.values()].map((p) => p.answer))])); } catch { /* the coach works without it */ }
        try { localStorage.setItem('jop-best', Math.max(game.score, Number(localStorage.getItem('jop-best')) || 0)); } catch { /* fine without it */ }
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
  document.addEventListener('visibilitychange', () => { if (document.hidden && game && game.phase === 'play') { paused = true; render(); } });

  document.addEventListener('keydown', (e) => {
    if ($('coach').open) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') return act('pause');
    if (!game || game.phase !== 'play' || paused) return;
    const d = game.desk;
    if (k >= '1' && k <= '9') act(d ? 'answer' : 'pick', Number(k) - 1);
    else if (k === 'c') act('tool', 'chai');
    else if (k === 'p') act('tool', 'phone');
    else if (k === 'h') act('tool', 'hint');
    else if (k === 's') act('sleep');
    else if (k === 'x' && game.pings.length) act('no', game.pings[game.pings.length - 1].id);
    else if (k === 'enter' && d && d.state === 'why') { e.preventDefault(); act('got'); }
  });

  function frame(now) {
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    clock += dt;
    if (game && !paused) {
      const before = game.phase;
      game.tick(dt);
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
