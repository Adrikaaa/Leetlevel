// All game rules, with no drawing and no DOM, so they can be tested in Node.
(function (root) {
  const DAYS = [
    { name: 'Monday', title: 'Fresh start', note: 'You promised yourself: some DSA every single day.', len: 45, add: [2, 1, 0], gap: [9, 12] },
    { name: 'Tuesday', title: 'The group chat wakes up', note: 'More notifications tonight.', len: 45, add: [1, 2, 0], gap: [5, 7] },
    { name: 'Wednesday', title: 'Long day', note: 'You get home tired and start with 25 less energy.', len: 45, add: [2, 1, 0], gap: [7, 10], tired: 25 },
    { name: 'Thursday', title: 'Everyone else is ahead', note: 'Notifications left open drain twice as much energy.', len: 45, add: [1, 1, 1], gap: [6, 9], sting: 2 },
    { name: 'Friday', title: 'Plans tonight', note: 'You only have half an evening. One problem still counts.', len: 25, add: [1, 1, 1], gap: [7, 9] },
    { name: 'Saturday', title: 'Slept badly', note: 'Energy drains faster all evening.', len: 45, add: [1, 2, 1], gap: [6, 9], drain: 1.5 },
    { name: 'Sunday', title: 'One day left', note: 'Everything you put off is waiting on the desk.', len: 50, add: [1, 1, 2], gap: [5, 7] },
  ];
  const LEVELS = {
    easy: { cost: 7, work: 1.4, options: 2, points: 10 },
    medium: { cost: 13, work: 2.4, options: 3, points: 20 },
    hard: { cost: 20, work: 3.4, options: 4, points: 35 },
  };
  const PINGS = [
    { from: 'Reels', text: 'You have to see this one', yes: 'Just one' },
    { from: 'Group chat', text: '47 new messages', yes: 'Catch up' },
    { from: 'Your bed', text: 'Five minutes. What could go wrong?', yes: 'Lie down' },
    { from: 'Video app', text: 'New episode is out', yes: 'Watch it' },
    { from: 'A friend', text: 'one quick match?', yes: 'Join' },
    { from: 'Your brain', text: 'You could start fresh on Monday', yes: 'Agree' },
    { from: 'Feed', text: 'Someone just posted a 500-day streak', yes: 'Compare' },
    { from: 'Shopping', text: 'Your cart misses you', yes: 'Browse' },
  ];
  const CALLS = [
    { from: 'Home', text: 'Calling you', yes: 'Pick up', real: true },
    { from: 'A close friend', text: 'Rough day. Can we talk?', yes: 'Talk', real: true },
  ];
  const BACKLOG_LIMIT = 18;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  class Game {
    constructor(problems, rng = Math.random) {
      this.rng = rng;
      this.events = [];
      this.day = 0;
      this.energy = 100;
      this.queue = [];
      this.later = [];
      this.desk = null;
      this.pings = [];
      this.pingId = 0;
      this.marks = []; // one entry per finished day: true if kept, false if missed, null until a real solve decides it
      this.streak = 0;
      this.best = 0;
      this.score = 0;
      this.solved = 0;
      this.real = []; // problems cracked tonight, to be solved on LeetCode
      this.realSolved = 0;
      this.missed = new Map();
      this.pool = { easy: [], medium: [], hard: [] };
      for (const p of this.shuffle(problems)) this.pool[p.level].push(p);
      this.openDay();
    }

    shuffle(list) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    emit(type, data) { this.events.push({ type, ...data }); }
    get today() { return DAYS[this.day]; }
    get backlog() { return this.queue.length + this.later.length + (this.desk ? 1 : 0); }

    openDay() {
      const d = this.today;
      // Anything not solved on LeetCode is not really cleared, so it comes back.
      this.queue.push(...this.later.splice(0), ...this.real.filter((p) => !p.done).map(({ done, ...p }) => ({ ...p, revise: true })));
      this.real = [];
      ['easy', 'medium', 'hard'].forEach((level, i) => {
        for (let n = 0; n < d.add[i]; n++) {
          const p = this.pool[level].pop();
          if (p) this.queue.push({ ...p, revise: false });
        }
      });
      const order = { easy: 0, medium: 1, hard: 2 };
      this.queue.sort((a, b) => order[a.level] - order[b.level]);
      this.energy = clamp(this.energy - (d.tired || 0), 20, 100);
      this.time = d.len;
      this.solvedToday = 0;
      this.warm = 0;
      this.quiet = 0;
      this.tools = { chai: 1, phone: 1, hint: 2 };
      this.pings = [];
      this.nextPing = d.gap[0] * 0.8;
      this.phase = 'brief';
      if (this.backlog >= BACKLOG_LIMIT) this.finish('backlog');
    }

    // A calendar day went by without playing.
    skipDay() { if (this.phase === 'brief') this.endDay('skipped'); }

    // Runs are saved between days, never in the middle of one.
    save() {
      const { rng, events, missed, pool, ...rest } = this;
      return { ...rest, missed: [...missed.keys()], pool: Object.fromEntries(Object.entries(pool).map(([k, v]) => [k, v.map((p) => p.id)])) };
    }
    static load(problems, data, rng = Math.random) {
      const byId = (ids) => ids.map((id) => problems.find((p) => p.id === id)).filter(Boolean);
      const g = Object.assign(Object.create(Game.prototype), data, { rng, events: [] });
      g.missed = new Map(byId(data.missed).map((p) => [p.id, p]));
      g.pool = { easy: byId(data.pool.easy), medium: byId(data.pool.medium), hard: byId(data.pool.hard) };
      return g;
    }

    startDay() { if (this.phase === 'brief') this.phase = 'play'; }

    pick(index) {
      if (this.phase !== 'play' || this.desk || !this.queue[index]) return;
      const [p] = this.queue.splice(index, 1);
      const n = LEVELS[p.level].options - 1;
      const options = this.shuffle([p.answer, ...this.shuffle(p.wrong).slice(0, n)]);
      this.desk = { p, options, out: [], state: 'read' };
      this.emit('pick');
    }

    putBack() {
      if (this.phase !== 'play' || !this.desk || this.desk.state !== 'read') return;
      this.queue.push(this.desk.p);
      this.desk = null;
    }

    answer(index) {
      const d = this.desk;
      if (this.phase !== 'play' || !d || d.state !== 'read' || d.options[index] === undefined || d.out.includes(index)) return;
      const level = LEVELS[d.p.level];
      if (d.options[index] === d.p.answer) {
        const warm = this.warm > 0;
        // Starting cold on something big is what makes it feel impossible.
        const cold = !warm && this.solvedToday === 0 && d.p.level !== 'easy';
        d.cold = cold;
        d.cost = level.cost * (warm ? 0.5 : cold ? 1.8 : 1);
        d.total = level.work * (warm ? 0.6 : cold ? 1.6 : 1) * (this.energy < 30 ? 1.4 : 1);
        d.left = d.total;
        d.state = 'code';
        this.emit('right');
      } else {
        this.energy = Math.max(1, this.energy - 8);
        d.state = 'why';
        d.chosen = index;
        this.missed.set(d.p.id, d.p);
        this.emit('wrong');
      }
    }

    // The clock is stopped while you read why an answer was wrong.
    gotIt() {
      if (this.phase !== 'play' || !this.desk || this.desk.state !== 'why') return;
      this.later.push({ ...this.desk.p, revise: true });
      this.desk = null;
      this.checkCleared();
    }

    solve() {
      const { p, cost } = this.desk;
      this.energy -= cost;
      if (this.warm > 0) this.warm--;
      if (this.solvedToday === 0 && p.level === 'easy') this.warm = 2;
      if (p.revise) this.energy = Math.min(100, this.energy + 8);
      this.solvedToday++;
      this.real.push({ ...p, done: false });
      this.solved++;
      this.score += LEVELS[p.level].points + (p.revise ? 10 : 0);
      this.desk = null;
      this.emit('solved', { first: this.solvedToday === 1 });
      this.checkCleared();
    }

    checkCleared() { if (!this.queue.length && !this.desk) this.endDay('cleared'); }

    useTool(name) {
      if (this.phase !== 'play' || !this.tools[name] || (this.desk && this.desk.state === 'why')) return;
      if (name === 'chai') {
        this.energy = Math.min(100, this.energy + 24);
        this.time = Math.max(0, this.time - 5);
      } else if (name === 'phone') {
        this.quiet = 14;
        this.pings = this.pings.filter((x) => x.real);
      } else {
        const d = this.desk;
        if (!d || d.state !== 'read') return;
        const wrong = d.options.map((_, i) => i).filter((i) => d.options[i] !== d.p.answer && !d.out.includes(i));
        if (!wrong.length) return;
        d.out.push(...this.shuffle(wrong).slice(0, Math.max(1, wrong.length - 1)));
        this.time = Math.max(0, this.time - 3);
      }
      this.tools[name]--;
      this.emit(name);
    }

    ping() {
      const real = this.rng() < 0.2;
      const list = real ? CALLS : PINGS;
      const shown = this.pings.map((x) => x.from);
      const fresh = list.filter((x) => !shown.includes(x.from));
      if (!fresh.length) return;
      const base = fresh[Math.floor(this.rng() * fresh.length)];
      this.pings.push({ ...base, id: ++this.pingId, x: this.rng(), y: this.rng() });
      this.emit('ping');
    }

    reply(id, yes) {
      const i = this.pings.findIndex((x) => x.id === id);
      if (this.phase !== 'play' || i < 0) return;
      const [p] = this.pings.splice(i, 1);
      if (p.real && yes) { this.energy = Math.min(100, this.energy + 14); this.time = Math.max(0, this.time - 3); this.emit('call'); }
      else if (p.real) { this.energy = Math.max(1, this.energy - 10); this.emit('ignored'); }
      else if (yes) { this.energy = Math.min(100, this.energy + 4); this.time = Math.max(0, this.time - 8); this.emit('scroll'); }
      else this.emit('dismiss');
    }

    sleepNow() { if (this.phase === 'play' && this.solvedToday > 0 && !this.desk) this.endDay('sleep'); }

    tick(dt) {
      if (this.phase !== 'play' || (this.desk && this.desk.state === 'why')) return;
      const d = this.today;
      this.time = Math.max(0, this.time - dt);
      this.quiet = Math.max(0, this.quiet - dt);
      this.energy -= dt * (0.6 * (d.drain || 1) + this.pings.length * 0.9 * (d.sting || 1));
      this.nextPing -= dt;
      if (this.nextPing <= 0) {
        this.nextPing = d.gap[0] + this.rng() * (d.gap[1] - d.gap[0]);
        if (!this.quiet && this.pings.length < 3) this.ping();
      }
      const coding = this.desk && this.desk.state === 'code';
      if (coding) {
        this.desk.left -= dt;
        if (this.desk.left <= 0) this.solve();
      }
      if (this.phase !== 'play') return;
      if (this.energy <= 0) this.endDay('burnout');
      // A problem you have already cracked is allowed to finish after midnight.
      else if (this.time <= 0 && !(this.desk && this.desk.state === 'code')) this.endDay('midnight');
    }

    endDay(reason) {
      if (this.desk) this.queue.push(this.desk.p);
      this.desk = null;
      this.pings = [];
      const kept = this.solvedToday > 0;
      this.marks.push(kept ? null : false);
      if (!kept) this.streak = 0;
      const before = Math.max(0, this.energy);
      const early = reason === 'sleep' || reason === 'cleared' ? Math.min(25, this.time) : 0;
      this.energy = reason === 'burnout' ? 40 : clamp(before + 34 + early, 0, 100);
      this.night = { reason, kept, solved: this.solvedToday, early: Math.round(early), energy: Math.round(this.energy) };
      this.phase = 'night';
      if (!kept) this.missDay();
    }

    missDay() {
      const n = this.marks.length;
      this.marks[n - 1] = false;
      this.streak = 0;
      this.emit('broken');
      if (n > 1 && this.marks[n - 2] === false) this.finish('twice');
    }

    // The player says they solved this one on LeetCode. The first of the night saves the streak.
    solvedForReal(id) {
      const p = this.real.find((x) => x.id === id);
      if (this.phase !== 'night' || !p || p.done) return null;
      p.done = true;
      this.realSolved++;
      this.score += LEVELS[p.level].points * 2;
      const n = this.marks.length - 1;
      if (this.marks[n] === null) {
        this.marks[n] = true;
        this.streak++;
        this.best = Math.max(this.best, this.streak);
        this.score += 15 * this.streak;
        this.emit('kept');
      } else this.emit('solved');
      return p;
    }

    nextDay() {
      if (this.phase !== 'night') return;
      if (this.marks.at(-1) === null) this.missDay();
      if (this.phase === 'end') return;
      if (this.marks.length === DAYS.length) { this.finish('won'); return; }
      this.day++;
      this.openDay();
    }

    finish(ending) {
      this.phase = 'end';
      this.ending = ending;
      this.emit(ending === 'won' ? 'won' : 'lost');
    }
  }

  const api = { Game, DAYS, LEVELS, BACKLOG_LIMIT };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : globalThis);
