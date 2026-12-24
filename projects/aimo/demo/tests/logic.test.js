// Run from the PROJECTS/aimo/demo folder: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Avatar = require('../js/avatar.js');
const Data = require('../js/data.js');
const Logic = require('../js/logic.js');

test('saved profiles keep known values and drop everything else', () => {
  const p = Logic.cleanProfile({ name: '  Sam   Lee ', skin: '"><script>', hair: 'constructor', eyes: 'blue', extras: ['glasses', 'x'] }, Avatar, Data);
  assert.equal(p.name, 'Sam Lee');
  assert.equal(p.skin, 'peach');
  assert.equal(p.hair, 'short');
  assert.equal(p.eyes, 'blue');
  assert.deepEqual(p.extras, ['glasses']);
  assert.deepEqual(Logic.cleanProfile(null, Avatar, Data), Logic.DEFAULT_PROFILE);
});

test('the microphone is off unless it was saved as on', () => {
  assert.equal(Logic.cleanSettings(null).mic, false);
  assert.equal(Logic.cleanSettings({ mic: 'yes' }).mic, false);
  assert.equal(Logic.cleanSettings({ mic: true }).mic, true);
});

test('every round shows its target once, and targets do not repeat', () => {
  for (const group of Object.values(Data.INTERESTS)) for (const size of [2, 4]) {
    const rounds = Logic.buildRounds(group.items, 5, size);
    assert.equal(new Set(rounds.map(r => r.target.id)).size, 5);
    for (const r of rounds) {
      assert.equal(new Set(r.options.map(o => o.id)).size, size);
      assert.ok(r.options.includes(r.target));
    }
  }
});

test('typed or spoken answers find the right choice', () => {
  const animals = Data.INTERESTS.animals.items;
  assert.equal(Logic.matchChoice('It is the ELEPHANT!', animals).id, 'elephant');
  assert.equal(Logic.matchChoice('bunny', animals).id, 'rabbit');
  assert.equal(Logic.matchChoice('caterpillar', animals), null);
  assert.equal(Logic.matchChoice("I'm sad", Data.FEELINGS).id, 'sad');
  assert.equal(Logic.matchChoice('I am not happy', Data.FEELINGS), null);
  assert.equal(Logic.matchChoice("I don't feel happy", Data.FEELINGS), null);
  assert.equal(Logic.matchChoice('no thank you', Data.TALKS[4].choices).name, 'Say “No, thank you”');
});

test('a child who says they are hurt is sent to a grown-up', () => {
  assert.equal(Logic.findIntent('my arm hurts'), 'safety');
  assert.equal(Logic.findIntent('help me'), 'safety');
  assert.equal(Logic.findIntent('I need a break'), 'break');
  assert.equal(Logic.findIntent('purple'), null);
});

test('every picture named in the content exists', () => {
  const names = [...Object.values(Data.INTERESTS).flatMap(g => [g.img, ...g.items.map(i => i.img)]),
    ...Data.TALKS.flatMap(t => t.choices.map(c => c.img)).filter(Boolean), 'star'];
  for (const n of names) assert.ok(fs.existsSync(path.join(__dirname, '../assets/pictures', n + '.png')), n);
});
