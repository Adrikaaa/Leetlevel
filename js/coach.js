// The coach pop-up: chat on one side, roadmap on the other.
const Coach = (() => {
  const $ = (id) => document.getElementById(id);
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* works without storage */ } };

  const saved = read('jop-coach');
  // The game stores the patterns you got wrong under jop-weak.
  const progress = Plan.clean({ ...saved, weak: read('jop-weak') });
  const messages = [];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const said = [];
  let busy = false;

  function road() {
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
      progress.done[logged.topic] += logged.count;
      write('jop-coach', progress);
      road();
    }
    messages.push({ role: 'user', content: text });
    const p = say('...', 'owl');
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
    progress.done[t] = Math.max(0, progress.done[t] + Number(d));
    write('jop-coach', progress);
    road();
    [...document.querySelectorAll('#topics button')].find((b) => b.dataset.t === t && b.dataset.d === d).focus();
  });
  $('pace').addEventListener('change', () => { progress.pace = Number($('pace').value); write('jop-coach', progress); road(); });

  function drawOwl() {
    const c = $('owl').getContext('2d');
    const COLORS = { p: '#c7577a', d: '#8a3a5c', w: '#fbf4ff', k: '#230b28', y: '#ffd84d', m: '#6fe0c0' };
    ['..pp........pp..', '..ppp......ppp..', '..pppppppppppp..', '.pppppppppppppp.', '.pwwwwppppwwwwp.', '.pwwwwwppwwwwwp.', '.pwkkwwyywwkkwp.', '.pwkkwwyywwkkwp.',
      '.ppwwwpyypwwwpp.', '.dppppppppppppd.'.replace(' ', 'p').slice(0, 16), '.ddpwpwpwpwppdd.', '.ddppwpwpwpppdd.', '.dmmmmmmmmmmmmd.', '..mwwwwmmwwwwm..', '..mmmmmmmmmmmm..', '....yy....yy....']
      .forEach((row, y) => [...row].forEach((k, x) => { if (COLORS[k]) { c.fillStyle = COLORS[k]; c.fillRect(x, y, 1, 1); } }));
  }

  function open() {
    progress.weak = Plan.clean({ weak: read('jop-weak') }).weak;
    road();
    if (!messages.length && !$('log').children.length) say(`Hoo's studying tonight? ${Plan.reply('what should I study today', progress)}\nStuck on a problem? Describe it and I'll give you a hint, never the solution.`, 'owl');
    if (!$('coach').open) $('coach').showModal();
    if (matchMedia('(hover: hover)').matches) $('msg').focus();
  }
  $('shut').addEventListener('click', () => $('coach').close());
  $('coach').addEventListener('click', (e) => { if (e.target === $('coach')) $('coach').close(); });
  $('tab').addEventListener('click', () => { $('tab').textContent = $('coach').classList.toggle('map') ? 'Chat' : 'Roadmap'; });

  drawOwl();
  road();
  function add(topic) {
    progress.done[topic]++;
    write('jop-coach', progress);
    road();
  }
  return { open, add, stats: () => Plan.stats(progress) };
})();
