// Run from the projects/guided-builder/demo folder: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/logic.js');
const { sketch } = require('../js/sketch.js');

const answers = text => sketch(text).state.answers;

test('stays quiet until there is something to go on', () => {
  ['', null, 'hello', 'I want to build with AI', 'a book club for my friends'].forEach(t => assert.equal(sketch(t), null));
});

test('recognises the kind of product', () => {
  assert.equal(answers('An app where parents can find and book local tutors').type, 'marketplace');
  assert.equal(answers('A website for my bakery').type, 'website');
  assert.equal(answers('Sell handmade candles online').type, 'store');
  assert.equal(answers('Help my team approve expenses').type, 'internal');
  assert.equal(answers('A mobile app for runners').type, 'mobile');
});

test('adds what was mentioned to what is usual', () => {
  const a = answers('Patients book appointments, pay online and get reminders');
  assert.ok(a.features.includes('booking'));
  assert.deepEqual(a.services, ['payments', 'push']);
  assert.deepEqual(a.sensitive, ['personal', 'health']);
});

test('every guess is a valid set of answers that the rules can price', () => {
  ['A website with a blog', 'Sell videos', 'An AI chatbot for clinics', 'Chat, reviews, maps and calendar', 'An iPhone app to track tasks'].forEach(t => {
    const { state, heard } = sketch(t);
    assert.ok(heard.length, t);
    Object.entries(state.answers).forEach(([id, value]) => assert.deepEqual([...L.cleanAnswer(L.question(id), value)].sort(), [...value].sort(), `${t}: ${id}`));
    const c = L.resolve(state);
    assert.ok(L.picked(c, 'frontend') && L.costs(c).now[1] >= 0, t);
  });
});
