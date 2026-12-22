// All game rules, with no drawing and no DOM, so they can be tested in Node.
(function (root) {
  const DAYS = [
    { name: 'Monday', title: 'Fresh start', note: 'You promised yourself: some DSA every single day.', len: 240, add: 3 },
    { name: 'Tuesday', title: 'The second day', note: 'The new-start feeling is gone. This is where most people skip.', len: 240, add: 3 },
    { name: 'Wednesday', title: 'Long day', note: 'You get home tired and start with 25 less energy.', len: 240, add: 3, tired: 25 },
    { name: 'Thursday', title: 'Everyone else is ahead', note: 'Someone posted a 500-day streak. Yours is the only one that counts.', len: 240, add: 3 },
    { name: 'Friday', title: 'Plans tonight', note: 'You only have half an evening. One problem still counts.', len: 150, add: 3 },
    { name: 'Saturday', title: 'Slept badly', note: 'Energy drains faster all evening.', len: 240, add: 4, drain: 1.5 },
    { name: 'Sunday', title: 'One day left', note: 'Everything you put off is waiting on the desk.', len: 270, add: 4 },
  ];
  const OPEN_TOPICS = 3; // how many unfinished topics new problems come from
  const LEVELS = {
    easy: { cost: 7, work: 1.4, options: 2, points: 10 },
    medium: { cost: 13, work: 2.4, options: 3, points: 20 },
    hard: { cost: 20, work: 3.4, options: 4, points: 35 },
  };
  const BACKLOG_LIMIT = 18;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  class Game {
    // The week always runs Monday to Sunday. firstDay says which day the player joined on.
    // topics: names in study order. solved: ids solved in earlier weeks. streak and freezes carry over.
    constructor(problems, { topics = [], solved = [], streak = 0, freezes = 1, firstDay = 0, rng = Math.random } = {}) {
      this.rng = rng;
      this.events = [];
      this.day = firstDay;
      this.firstDay = firstDay;
      this.energy = 100;
      this.queue = [];
      this.later = [];
      this.desk = null;
      this.marks = Array(firstDay).fill('before'); // one entry per day: 'before' if not joined yet, true if kept, 'frozen' if a freeze covered it, false if missed, null until a real solve decides it
      this.streak = streak;
      this.best = streak;
      this.freezes = freezes;
      this.score = 0;
      this.solved = 0;
      this.real = []; // problems cracked tonight, to be solved on LeetCode
      this.realSolved = 0;
      this.missed = new Map();
      const names = [...topics, ...new Set(problems.map((p) => p.answer).filter((a) => !topics.includes(a)))];
      this.pool = names.map((name) => problems.filter((p) => p.answer === name && !solved.includes(p.id)));
      this.review = this.shuffle(problems.filter((p) => solved.includes(p.id)));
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
    // Whatever the weekday, the first lesson is a fresh start.
    get today() { return this.day === this.firstDay ? { ...DAYS[0], name: DAYS[this.day].name } : DAYS[this.day]; }
    get xpToday() { return this.score - this.dawn; }
    get backlog() { return this.queue.length + this.later.length + (this.desk && this.desk.state !== 'spotted' ? 1 : 0); }

    // New problems come in turns from the first few unfinished topics, so the pattern is never
    // obvious. When the path runs out, old problems come back for revision.
    draw(count) {
      const out = [];
      const open = this.pool.filter((list) => list.length).slice(0, OPEN_TOPICS);
      for (let i = 0; out.length < count && open.some((list) => list.length); i++) {
        const p = open[i % open.length].shift();
        if (p) out.push({ ...p, revise: false });
      }
      while (out.length < count && this.review.length) out.push({ ...this.review.pop(), revise: true });
      return out;
    }

    openDay() {
      const d = this.today;
      // Anything not solved on LeetCode is not really cleared, so it comes back.
      this.queue.push(...this.later.splice(0), ...this.real.filter((p) => !p.done).map(({ done, ...p }) => ({ ...p, revise: true })));
      this.real = [];
      this.queue.push(...this.draw(d.add));
      this.dawn = this.score;
      const order = { easy: 0, medium: 1, hard: 2 };
      this.queue.sort((a, b) => order[a.level] - order[b.level]);
      this.energy = clamp(this.energy - (d.tired || 0), 20, 100);
      this.time = d.len;
      this.solvedToday = 0;
      this.outside = false; // solved one from the roadmap today, without a lesson
      this.warm = 0;
      this.tools = { chai: 1, hint: 2 };
      this.phase = 'brief';
      if (this.backlog >= BACKLOG_LIMIT) this.finish('backlog');
    }

    // A calendar day went by without playing.
    skipDay() { if (this.phase === 'brief') this.endDay('skipped'); }

    // Runs are saved between days, never in the middle of one.
    save() {
      const { rng, events, missed, pool, ...rest } = this;
      return { ...rest, missed: [...missed.keys()], pool: pool.map((list) => list.map((p) => p.id)), version: 3 };
    }
    static load(problems, data, rng = Math.random) {
      if (data.version !== 3) throw new Error('Saved by an older version');
      const byId = (ids) => ids.map((id) => problems.find((p) => p.id === id)).filter(Boolean);
      const g = Object.assign(Object.create(Game.prototype), data, { rng, events: [] });
      g.missed = new Map(byId(data.missed).map((p) => [p.id, p]));
      g.pool = data.pool.map(byId);
      return g;
    }

    startDay() { if (this.phase === 'brief') { this.phase = 'play'; this.checkCleared(); } }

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
      // The clock stops here, so there is time to go and solve it on LeetCode.
      this.desk = { p, state: 'spotted' };
      this.emit('solved', { first: this.solvedToday === 1 });
    }

    proceed() {
      if (this.phase !== 'play' || !this.desk || this.desk.state !== 'spotted') return;
      this.desk = null;
      if (this.energy <= 0) this.endDay('burnout');
      else if (this.time <= 0) this.endDay('midnight');
      else this.checkCleared();
    }

    checkCleared() { if (!this.queue.length && !this.desk) this.endDay('cleared'); }

    useTool(name) {
      if (this.phase !== 'play' || !this.tools[name] || (this.desk && this.desk.state !== 'read')) return;
      if (name === 'chai') {
        this.energy = Math.min(100, this.energy + 24);
        this.time = Math.max(0, this.time - 20);
      } else {
        const d = this.desk;
        if (!d || d.state !== 'read') return;
        const wrong = d.options.map((_, i) => i).filter((i) => d.options[i] !== d.p.answer && !d.out.includes(i));
        if (!wrong.length) return;
        d.out.push(...this.shuffle(wrong).slice(0, Math.max(1, wrong.length - 1)));
        this.time = Math.max(0, this.time - 10);
      }
      this.tools[name]--;
      this.emit(name);
    }

    sleepNow() { if (this.phase === 'play' && this.solvedToday > 0 && !this.desk) this.endDay('sleep'); }

    tick(dt) {
      if (this.phase !== 'play' || (this.desk && ['why', 'spotted'].includes(this.desk.state))) return;
      const d = this.today;
      this.time = Math.max(0, this.time - dt);
      this.energy -= dt * 0.15 * (d.drain || 1);
      const coding = this.desk && this.desk.state === 'code';
      if (coding) {
        this.desk.left -= dt;
        if (this.desk.left <= 0) { this.solve(); return; }
      }
      if (this.energy <= 0) this.endDay('burnout');
      // A problem you have already cracked is allowed to finish after midnight.
      else if (this.time <= 0 && !(this.desk && this.desk.state === 'code')) this.endDay('midnight');
    }

    endDay(reason) {
      if (this.desk && this.desk.state !== 'spotted') this.queue.push(this.desk.p);
      this.desk = null;
      const kept = this.solvedToday > 0 || this.outside;
      this.marks.push(kept ? null : false);
      const before = Math.max(0, this.energy);
      const early = reason === 'sleep' || reason === 'cleared' ? Math.min(25, this.time / 8) : 0;
      this.energy = reason === 'burnout' ? 40 : clamp(before + 34 + early, 0, 100);
      this.night = { reason, kept, solved: this.solvedToday, early: Math.round(early), energy: Math.round(this.energy) };
      this.phase = 'night';
      if (!kept) this.missDay();
      else if (this.outside || this.real.some((p) => p.done)) this.keepDay();
    }

    missDay() {
      const n = this.marks.length;
      const before = this.marks[n - 2];
      const twice = before === false || before === 'frozen';
      if (!twice && this.freezes > 0) {
        this.freezes--;
        this.marks[n - 1] = 'frozen';
        this.emit('frozen');
        return;
      }
      this.marks[n - 1] = false;
      this.streak = 0;
      this.emit('broken');
      if (twice) this.finish('twice');
    }

    // The player says they solved this one on LeetCode. The first of the night saves the streak.
    solvedForReal(id) {
      const p = this.real.find((x) => x.id === id);
      if (!['play', 'night'].includes(this.phase) || !p || p.done) return null;
      p.done = true;
      this.realSolved++;
      this.score += LEVELS[p.level].points * 2;
      if (this.phase === 'night' && this.marks.at(-1) === null) this.keepDay();
      else this.emit('solved');
      return p;
    }

    // Solved on LeetCode straight from the roadmap. It counts for today, with or without a lesson.
    solvedOutside(p) {
      if (this.real.some((x) => x.id === p.id && !x.done)) return this.solvedForReal(p.id);
      if (this.phase === 'end') return null;
      const others = (x) => x.id !== p.id;
      this.queue = this.queue.filter(others);
      this.later = this.later.filter(others);
      this.pool = this.pool.map((list) => list.filter(others));
      this.realSolved++;
      this.score += LEVELS[p.level].points * 2;
      if (this.phase !== 'night') { this.outside = true; this.emit('solved'); return p; }
      const mark = this.marks.at(-1);
      if (mark === 'frozen') this.freezes++;
      if (mark !== true) this.keepDay();
      return p;
    }

    keepDay() {
      this.marks[this.marks.length - 1] = true;
      this.streak++;
      this.best = Math.max(this.best, this.streak);
      this.score += 15 * Math.min(this.streak, 7);
      if (this.streak % 5 === 0) this.freezes = Math.min(2, this.freezes + 1);
      this.emit('kept');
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

  const api = { Game, DAYS, LEVELS, BACKLOG_LIMIT, OPEN_TOPICS };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : globalThis);
