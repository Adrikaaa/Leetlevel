const test = require('node:test');
const assert = require('node:assert');
const PROBLEMS = require('../js/problems.js');
const { Game, DAYS, LEVELS } = require('../js/engine.js');

const topics = require('../js/plan.js').TOPICS.map((t) => t.name);
const start = (options) => { const g = new Game(PROBLEMS, { topics, ...options }); g.startDay(); return g; };
const run = (g, s) => { for (let t = 0; t < s; t += 0.05) g.tick(0.05); };
const right = (g) => g.answer(g.desk.options.indexOf(g.desk.p.answer));
const spot = (g, i = 0) => { g.pick(i); right(g); run(g, 7); g.proceed(); };
const wrong = (g) => g.answer(g.desk.options.findIndex((o) => o !== g.desk.p.answer));

test('every problem has a full question with an example and a picture', () => {
  const QUESTIONS = require('../js/questions.js');
  assert.equal(Object.keys(QUESTIONS).length, PROBLEMS.length);
  for (const p of PROBLEMS) {
    const q = QUESTIONS[p.id];
    assert.ok(q && q.ask.length > 60 && q.ex.length && q.ex.every((e) => e.length >= 2) && q.pic, p.title);
  }
});

test('a week joined on Tuesday still ends on Sunday', () => {
  const g = new Game(PROBLEMS, { topics, firstDay: 1 });
  assert.equal(g.today.name, 'Tuesday'); assert.equal(g.today.title, 'Fresh start');
  let days = 0;
  while (g.phase !== 'end') { g.startDay(); spot(g); g.sleepNow(); g.solvedForReal(g.real[0].id); g.nextDay(); days++; }
  assert.equal(days, 6); assert.equal(g.streak, 6); assert.equal(g.marks[0], 'before');
});

test('solving from the roadmap counts for today', () => {
  const pick = PROBLEMS.find((p) => p.id === 'two-sum');
  const before = new Game(PROBLEMS, { topics });
  before.solvedOutside(pick);
  assert.ok(![...before.queue, ...before.pool.flat()].some((p) => p.id === pick.id));
  before.skipDay();
  assert.equal(before.marks[0], true); assert.equal(before.streak, 1); assert.equal(before.freezes, 1);

  const late = start(); run(late, 400);
  assert.equal(late.marks[0], 'frozen');
  late.solvedOutside(pick);
  assert.equal(late.marks[0], true); assert.equal(late.freezes, 1); assert.equal(late.streak, 1);
  late.solvedOutside(PROBLEMS.find((p) => p.id === 'valid-anagram'));
  assert.equal(late.streak, 1);
});

test('problem bank is well formed and large enough for a week', () => {
  for (const p of PROBLEMS) {
    assert.ok(!p.wrong.includes(p.answer), p.title);
    assert.ok(p.wrong.length >= LEVELS[p.level].options - 1, p.title);
    assert.match(p.url, /^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
    assert.equal(new Set(p.wrong).size, p.wrong.length, p.title);
  }
  assert.equal(new Set(PROBLEMS.map((p) => p.id)).size, PROBLEMS.length);
  assert.ok(PROBLEMS.length >= DAYS.reduce((n, d) => n + d.add, 0));
});

test('an easy first problem warms you up', () => {
  const g = start();
  spot(g);
  assert.equal(g.solvedToday, 1);
  assert.equal(g.warm, 2);
});

test('starting cold on a bigger problem costs more', () => {
  const g = start();
  g.pick(g.queue.findIndex((p) => p.level === 'medium')); right(g);
  assert.ok(g.desk.cold);
  assert.ok(g.desk.cost > LEVELS.medium.cost);
});

test('a wrong answer stops the clock and returns tomorrow as revision', () => {
  const g = start();
  g.pick(0); wrong(g);
  const t = g.time; run(g, 5);
  assert.equal(g.time, t);
  g.gotIt();
  assert.equal(g.later.length, 1);
  spot(g);
  g.sleepNow(); g.nextDay();
  assert.ok(g.queue.some((p) => p.revise));
});

test('a freeze covers one missed day, but not two in a row', () => {
  const g = start({ streak: 4 });
  run(g, 400);
  assert.deepEqual(g.marks, ['frozen']); assert.equal(g.streak, 4); assert.equal(g.freezes, 0);
  g.nextDay(); g.startDay(); run(g, 400);
  assert.equal(g.phase, 'end'); assert.equal(g.ending, 'twice'); assert.equal(g.streak, 0);
});

test('without a freeze a missed day resets the streak', () => {
  const g = start({ streak: 4, freezes: 0 });
  run(g, 400);
  assert.deepEqual(g.marks, [false]); assert.equal(g.streak, 0); assert.equal(g.phase, 'night');
});

test('new problems follow the path and mix the open topics', () => {
  const g = start();
  assert.deepEqual(new Set(g.queue.map((p) => p.answer)), new Set(topics.slice(0, 3)));
  const all = start({ solved: PROBLEMS.map((p) => p.id) });
  assert.equal(all.queue.length, DAYS[0].add);
  assert.ok(all.queue.every((p) => p.revise));
});

test('a problem is only cleared once it is solved for real', () => {
  const g = start();
  for (let i = 0; i < 2; i++) { spot(g); }
  g.sleepNow();
  assert.equal(g.streak, 0);
  const [first, second] = g.real;
  g.solvedForReal(first.id);
  assert.equal(g.streak, 1);
  g.nextDay();
  assert.ok(g.queue.some((p) => p.id === second.id));
  assert.ok(!g.queue.some((p) => p.id === first.id));
});

test('cracking problems in the game without a real solve misses the day', () => {
  const g = start();
  spot(g); g.sleepNow(); g.nextDay();
  assert.deepEqual(g.marks, ['frozen']);
});

test('one real solve a day is always enough to finish the week', () => {
  const g = new Game(PROBLEMS);
  while (g.phase !== 'end') {
    g.startDay(); spot(g); g.sleepNow();
    g.solvedForReal(g.real[0].id); g.nextDay();
  }
  assert.equal(g.ending, 'won'); assert.equal(g.best, 7);
});

test('the clock stops after spotting a pattern, and solving it right away saves the day', () => {
  const g = start();
  g.pick(0); right(g); run(g, 7);
  assert.equal(g.desk.state, 'spotted');
  const time = g.time; run(g, 400); assert.equal(g.time, time);
  g.solvedForReal(g.desk.p.id); g.proceed(); g.sleepNow();
  assert.deepEqual(g.marks, [true]); assert.equal(g.streak, 1);
});
