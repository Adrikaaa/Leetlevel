const test = require('node:test');
const assert = require('node:assert');
const PROBLEMS = require('../js/problems.js');
const { Game, DAYS, LEVELS } = require('../js/engine.js');

const start = () => { const g = new Game(PROBLEMS); g.startDay(); return g; };
const run = (g, s) => { for (let t = 0; t < s; t += 0.05) g.tick(0.05); };
const right = (g) => g.answer(g.desk.options.indexOf(g.desk.p.answer));
const wrong = (g) => g.answer(g.desk.options.findIndex((o) => o !== g.desk.p.answer));

test('problem bank is well formed and large enough for a week', () => {
  for (const p of PROBLEMS) {
    assert.ok(!p.wrong.includes(p.answer), p.title);
    assert.ok(p.wrong.length >= LEVELS[p.level].options - 1, p.title);
    assert.match(p.url, /^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
    assert.equal(new Set(p.wrong).size, p.wrong.length, p.title);
  }
  ['easy', 'medium', 'hard'].forEach((l, i) => {
    const need = DAYS.reduce((n, d) => n + d.add[i], 0);
    assert.ok(PROBLEMS.filter((p) => p.level === l).length >= need, l);
  });
});

test('an easy first problem warms you up', () => {
  const g = start();
  g.pick(0); right(g); run(g, 3);
  assert.equal(g.solvedToday, 1);
  assert.equal(g.warm, 2);
});

test('starting cold on a bigger problem costs more', () => {
  const g = start();
  g.pick(2); right(g);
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
  g.pick(0); right(g); run(g, 3);
  g.sleepNow(); g.nextDay();
  assert.ok(g.queue.some((p) => p.revise));
});

test('one missed day resets the streak, two in a row end the run', () => {
  const g = start();
  run(g, 60);
  assert.equal(g.phase, 'night'); assert.equal(g.streak, 0);
  g.nextDay(); g.startDay(); run(g, 60);
  assert.equal(g.phase, 'end'); assert.equal(g.ending, 'twice');
});

test('a problem is only cleared once it is solved for real', () => {
  const g = start();
  for (let i = 0; i < 2; i++) { g.pick(0); right(g); run(g, 3); }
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
  g.pick(0); right(g); run(g, 3); g.sleepNow(); g.nextDay();
  assert.deepEqual(g.marks, [false]);
});

test('one real solve a day is always enough to finish the week', () => {
  const g = new Game(PROBLEMS);
  while (g.phase !== 'end') {
    g.startDay(); g.pick(0); right(g); run(g, 5); g.sleepNow();
    g.solvedForReal(g.real[0].id); g.nextDay();
  }
  assert.equal(g.ending, 'won'); assert.equal(g.best, 7);
});
