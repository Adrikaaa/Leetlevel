const test = require('node:test');
const assert = require('node:assert');
const PROBLEMS = require('../js/problems.js');
const { Game } = require('../js/engine.js');
const Daily = require('../js/daily.js');

const playOne = (g) => {
  g.startDay(); g.pick(0); g.answer(g.desk.options.indexOf(g.desk.p.answer));
  while (g.solvedToday === 0) g.tick(0.05);
  g.proceed(); g.sleepNow(); g.solvedForReal(g.real[0].id);
};
const reload = (g) => Game.load(PROBLEMS, JSON.parse(JSON.stringify(g.save())));

test('the next day stays shut until the calendar day changes', () => {
  let g = new Game(PROBLEMS); playOne(g); g = reload(g);
  assert.equal(Daily.catchUp(g, 100, 100), 100);
  assert.equal(g.phase, 'night');
  assert.equal(Daily.catchUp(g, 100, 101), 101);
  assert.equal(g.phase, 'brief'); assert.equal(g.day, 1); assert.equal(g.streak, 1);
  playOne(g); assert.equal(g.streak, 2);
});

test('a skipped calendar day uses the freeze, two in a row end the week', () => {
  const g = new Game(PROBLEMS); playOne(g);
  const h = reload(g);
  Daily.catchUp(g, 100, 102);
  assert.equal(g.phase, 'brief'); assert.equal(g.day, 2); assert.equal(g.streak, 1); assert.equal(g.freezes, 0);
  Daily.catchUp(h, 100, 105);
  assert.equal(h.phase, 'end'); assert.equal(h.ending, 'twice');
});

test('weekdays start on Monday', () => {
  assert.equal(Daily.weekday(Daily.dayNumber(new Date(2026, 11, 21))), 0);
  assert.equal(Daily.weekday(Daily.dayNumber(new Date(2026, 11, 27))), 6);
});

test('day numbers follow local midnight', () => {
  const a = Daily.dayNumber(new Date(2026, 11, 22, 23, 59));
  assert.equal(Daily.dayNumber(new Date(2026, 11, 23, 0, 0)), a + 1);
  assert.equal(Daily.untilMidnight(new Date(2026, 11, 22, 22, 30)), '1 h 30 min');
});

test('a lesson left open overnight still counts what was solved', () => {
  const g = new Game(PROBLEMS); g.startDay(); g.pick(0); g.answer(g.desk.options.indexOf(g.desk.p.answer));
  while (g.solvedToday === 0) g.tick(0.05);
  g.solvedForReal(g.desk.p.id);
  const h = reload(g);
  assert.equal(Daily.catchUp(h, 100, 101), 101);
  assert.equal(h.streak, 1); assert.equal(h.phase, 'brief');
});
