// Bit the cat as a chatbot: a chat window in the corner, with the roadmap one press away.
const Coach = (() => {
  const $ = (id) => document.getElementById(id);
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { if (Profile.DEMO) return; try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* works without storage */ } };

  const saved = Profile.DEMO ? null : read('jop-coach');
  // The game stores the patterns you got wrong under jop-weak.
  const progress = Plan.clean({ ...saved, weak: read('jop-weak') });
  // The roadmap has one source of truth: the problems marked solved in the profile.
  const sync = () => { for (const t of Plan.TOPICS) progress.done[t.name] = Profile.countBy(t.name); };
  const messages = [];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const said = [];
  let busy = false;

  function road() {
    sync();
    const s = Plan.stats(progress);
    $('sum').textContent = `${s.done} of ${s.total} problems done, ${s.left} left`;
    $('totalBar').style.width = `${s.percent}%`;
    const finish = new Date();
    finish.setDate(finish.getDate() + s.days);
    $('eta').textContent = s.left ? `At this pace you finish around ${finish.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'You finished the roadmap.';
    $('pace').value = String(Math.min(5, s.pace));
    $('topics').innerHTML = s.topics.map((t) => `<li class="${s.next && s.next.name === t.name ? 'next' : ''}">
      <strong>${t.name}${s.next && s.next.name === t.name ? '<em>Study this next</em>' : s.weak.includes(t.name) ? '<em>Missed in the game</em>' : ''}</strong><span>${t.done} / ${t.goal}</span>
      <div><i style="width:${Math.min(100, (100 * t.done) / t.goal)}%"></i></div>
      <button type="button" data-t="${t.name}" data-d="-1" aria-label="One fewer ${t.name}">−</button><button type="button" data-t="${t.name}" data-d="1" aria-label="One more ${t.name}">+</button></li>`).join('');
  }

  function say(text, who) {
    const p = document.createElement('p');
    p.textContent = text;
    p.className = who;
    $('log').append(p);
    $('log').scrollTop = $('log').scrollHeight;
    return p;
  }
  // Replies appear a few letters at a time, like dialogue in a game.
  async function type(p, text) {
    p.setAttribute('aria-label', text);
    for (let i = 3; i < text.length && !still.matches && $('coach').open; i += 3) {
      p.textContent = text.slice(0, i);
      $('log').scrollTop = $('log').scrollHeight;
      await new Promise((r) => setTimeout(r, 14));
    }
    p.textContent = text;
    $('log').scrollTop = $('log').scrollHeight;
  }

  async function askServer() {
    if (!location.protocol.startsWith('http')) return null;
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: messages.slice(-12), progress }),
        signal: AbortSignal.timeout(30000),
      });
      return res.ok ? (await res.json()).reply || null : null;
    } catch { return null; }
  }

  async function send(text) {
    if (busy || !text.trim()) return;
    busy = true;
    say(text, 'me');
    const logged = Plan.readLog(text, progress);
    if (logged) {
      logged.count = Profile.solveNext(logged.topic, logged.count);
      road();
    }
    messages.push({ role: 'user', content: text });
    const p = say('...', 'bit');
    const answer = (await askServer()) || Plan.reply(text, progress, said, logged);
    said.push(text);
    messages.push({ role: 'assistant', content: answer });
    await type(p, answer);
    busy = false;
  }

  $('form').addEventListener('submit', (e) => { e.preventDefault(); if (busy) return; const text = $('msg').value; $('msg').value = ''; send(text); });
  $('asks').addEventListener('click', (e) => { if (e.target.tagName === 'BUTTON') send(e.target.textContent); });
  $('topics').addEventListener('click', (e) => {
    const { t, d } = e.target.dataset;
    if (!t) return;
    if (Number(d) > 0) Profile.solveNext(t, 1); else Profile.undoLast(t);
    road();
    [...document.querySelectorAll('#topics button')].find((b) => b.dataset.t === t && b.dataset.d === d).focus();
  });
  $('pace').addEventListener('change', () => { progress.pace = Number($('pace').value); write('jop-coach', progress); road(); });

  function open() {
    progress.weak = Plan.clean({ weak: read('jop-weak') }).weak;
    road();
    if (!messages.length && !$('log').children.length) say(`Hi, it's Bit. ${Plan.reply('what should I study today', progress)}\nStuck on a problem? Describe it and I'll give you a hint, never the solution.`, 'bit');
    if (!$('coach').open) { $('coach').show(); $('bit').hidden = true; }
    if (matchMedia('(hover: hover)').matches) $('msg').focus();
  }
  $('shut').addEventListener('click', () => $('coach').close());
  $('coach').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); $('coach').close(); } });
  $('coach').addEventListener('close', () => { $('bit').hidden = false; });
  $('tab').addEventListener('click', () => { $('tab').textContent = $('coach').classList.toggle('map') ? 'Chat' : 'Roadmap'; });

  for (const id of ['face', 'bitFace', 'coachFace']) $(id).src = Sprites.url('cat');
  road();
  return { open, stats: () => { sync(); return Plan.stats(progress); } };
})();
