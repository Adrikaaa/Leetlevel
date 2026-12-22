const test = require('node:test');
const assert = require('node:assert');
const Revise = require('../js/revise.js');

test('a solved question comes back further and further apart, then stops', () => {
  let item = Revise.first(100);
  assert.deepEqual(Revise.today({ a: item }, 101), []);
  assert.deepEqual(Revise.today({ a: item }, 102), ['a']);
  item = Revise.after(item, true, 102); assert.equal(item.due, 109);
  item = Revise.after(item, true, 109); assert.equal(item.due, 130);
  item = Revise.after(item, true, 130); assert.equal(item.due, null);
  assert.deepEqual(Revise.today({ a: item }, 999), []);
});

test('a question that went badly comes back tomorrow, and a day never gets too full', () => {
  assert.deepEqual(Revise.after({ due: 100, step: 2 }, false, 100), { due: 101, step: 0 });
  assert.deepEqual(Revise.today({ a: { due: 9 }, b: { due: 7 }, c: { due: 8 } }, 10), ['b', 'c']);
});
