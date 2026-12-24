(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const { INTERESTS, FEELINGS, TALKS, BLOCKS, STYLES } = Data;
  const ROUNDS = 5;
  const TINTS = ['cream', 'blue', 'green', 'pink'];

  /* ---------- Saved data (this browser only) ---------- */
  const store = {
    read(key) { try { return JSON.parse(localStorage.getItem('aimo.' + key)); } catch { return null; } },
    write(key, value) { try { localStorage.setItem('aimo.' + key, JSON.stringify(value)); } catch { /* private mode: play without saving */ } },
    clear() { try { ['profile', 'settings', 'stats'].forEach(k => localStorage.removeItem('aimo.' + k)); } catch { /* nothing saved */ } }
  };

  const savedProfile = store.read('profile');
  let profile = Logic.cleanProfile(savedProfile, Avatar, Data);
  let settings = Logic.cleanSettings(store.read('settings'));
  let stats = cleanStats(store.read('stats'));

  function cleanStats(raw) {
    const out = { find: 0, feelings: 0, talk: 0, turns: 0 };
    Object.keys(out).forEach(k => { if (raw && Number.isInteger(raw[k]) && raw[k] > 0) out[k] = raw[k]; });
    return out;
  }

  /* ---------- Screen state ---------- */
  let screen = { choices: [], pick: null }; // what typed or spoken words can choose right now
  let line = '';                            // last thing the avatar said
  let look = { mood: 'happy', wear: null };
  let current = () => home();               // reopens this screen after a break
  let timers = [];

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'on') n.addEventListener('click', v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    n.append(...kids.filter(Boolean));
    return n;
  }

  const picture = (name) => el('img', { src: `assets/pictures/${name}.png`, alt: '', draggable: 'false' });

  function face(mood, changes) {
    const box = el('span', { class: 'face' });
    box.innerHTML = Avatar.draw(Object.assign({}, profile, changes), { mood, faceOnly: true }); // built from fixed lists only
    return box;
  }

  function showAvatar(mood, wear) {
    look = { mood, wear: wear || null };
    const extras = look.wear ? [...new Set([...profile.extras, look.wear])] : profile.extras;
    $('stage').innerHTML = Avatar.draw(Object.assign({}, profile, { extras }), { mood });
  }

  function wave() {
    const s = $('stage');
    s.classList.remove('waving');
    void s.offsetWidth; // restarts the animation
    s.classList.add('waving');
  }

  function say(text, spoken) {
    line = spoken || text;
    $('ask').textContent = text;
    speakLine();
  }

  function speakLine() {
    $('stage').classList.remove('talking');
    if (!settings.voice) return Speech.hush();
    Speech.say(line, STYLES[profile.style],
      () => $('stage').classList.add('talking'),
      () => $('stage').classList.remove('talking'));
  }

  /* Clears the board. Each screen starts here, so nothing from the last one can carry on. */
  function begin(name, step, total) {
    timers.forEach(clearTimeout);
    timers = [];
    Speech.stopListening();
    listening(false);
    $('stage').classList.remove('waving');
    $('app').dataset.screen = name;
    $('content').className = 'content';
    $('content').replaceChildren();
    $('actions').replaceChildren();
    $('talk').value = '';
    screen = { choices: [], pick: null };
    const steps = $('steps');
    steps.hidden = !total;
    steps.replaceChildren();
    if (total) {
      steps.append(el('span', { text: `${step} of ${total}` }));
      for (let i = 1; i <= total; i++) steps.append(el('i', { class: i < step ? 'done' : i === step ? 'now' : '', 'aria-hidden': 'true' }));
    }
    $('ask').focus({ preventScroll: true });
  }

  const button = (text, on, quiet) => el('button', { type: 'button', class: quiet ? 'btn quiet' : 'btn', text, on });
  function actions(...list) { $('actions').replaceChildren(...list.filter(Boolean)); }

  /* Shows picture tiles. Tapping, typing and speaking all call the same pick(). */
  function tiles(choices, pick, options) {
    const o = options || {};
    $('content').classList.add('tiles');
    choices.forEach((c, i) => {
      const label = c.name.charAt(0).toUpperCase() + c.name.slice(1);
      c.node = el('button', { type: 'button', class: 'tile ' + TINTS[i % 4] + (o.words ? ' worded' : ''), 'aria-label': label, on: () => pick(c) },
        c.art || (c.face ? face(c.face) : picture(c.img)),
        el('span', { class: 'word', text: label }));
      $('content').append(c.node);
    });
    screen = { choices, pick };
  }

  function finish(key, text, again) {
    stats[key]++;
    store.write('stats', stats);
    begin('finish');
    showAvatar('happy');
    wave();
    say(text);
    $('content').append(el('div', { class: 'finish' }, picture('star')));
    actions(button('Home', home, true), button('Play again', again));
  }

  /* ---------- Home ---------- */
  function home() {
    current = home;
    begin('home');
    showAvatar(STYLES[profile.style].mood === 'surprised' ? 'happy' : STYLES[profile.style].mood);
    wave();
    say(`${profile.name ? `Hi ${profile.name}.` : 'Hi.'} What shall we do?`);
    const blocks = el('span', { class: 'mini-tower', 'aria-hidden': 'true' }, ...['sky', 'gold', 'coral'].map(c => el('i', { class: 'block ' + c })));
    tiles([
      { name: 'Find it', img: INTERESTS[profile.interest].img, words: ['find', 'find it', 'look'], go: find },
      { name: 'Feelings', face: 'surprised', words: ['feelings', 'feeling', 'faces'], go: feelings },
      { name: 'Talk with people', img: 'speech', words: ['talk', 'people', 'talking'], go: talk },
      { name: 'Take turns', art: blocks, words: ['turns', 'turn', 'blocks', 'tower'], go: turns }
    ], c => c.go(), { words: true });
    actions(button('Change my Aimo', () => maker(0), true));
  }

  /* ---------- Find it, and finding faces ---------- */
  function findRounds(cfg, rounds, index) {
    const { target, options } = rounds[index];
    const again = () => findRounds(cfg, rounds, index);
    current = again;
    begin(cfg.screen, index + 1, rounds.length);
    showAvatar(cfg.mood);
    say(cfg.ask(target));
    let tries = 0, found = false;
    tiles(options.map(x => Object.assign({}, x)), (c) => {
      if (found) return;
      if (c.id !== target.id) {
        tries++;
        c.node.classList.add('named');
        if (cfg.onLook) cfg.onLook(c);
        if (tries > 1) screen.choices.find(x => x.id === target.id).node.classList.add('hint');
        say(cfg.other(c, target));
        return;
      }
      found = true;
      screen.choices.forEach(x => { x.node.disabled = x !== c; });
      c.node.classList.add('named', 'found');
      showAvatar(cfg.faces ? target.id : 'happy');
      say(cfg.yes(target));
      const next = button(index + 1 < rounds.length ? 'Next' : 'Finish',
        () => (index + 1 < rounds.length ? findRounds(cfg, rounds, index + 1) : cfg.end()));
      actions(next);
      next.focus({ preventScroll: true });
    });
  }

  function find() {
    const group = INTERESTS[profile.interest];
    const praise = STYLES[profile.style].yes;
    let n = 0;
    findRounds({
      screen: 'find', mood: 'happy',
      ask: (t) => group.ask(t.name),
      other: (c, t) => `${c.name === 'grapes' ? 'Those are' : 'That is'} the ${c.name}. ${t.hint}`,
      yes: () => praise[n++ % praise.length],
      end: () => finish('find', 'We found them all. Thank you for helping me.', find)
    }, Logic.buildRounds(group.items, ROUNDS, settings.choices), 0);
  }

  function feelings() {
    const items = FEELINGS.map(f => Object.assign({ face: f.id }, f));
    findRounds({
      screen: 'feelings', mood: 'calm', faces: true,
      ask: (t) => `Can you find my ${t.name} face?`,
      onLook: (c) => showAvatar(c.id),
      other: (c, t) => `This is my ${c.name} face. Can you find ${t.name}?`,
      yes: (t) => `Yes. This is my ${t.name} face. ${t.clue}`,
      end: checkIn
    }, Logic.buildRounds(items, 4, settings.choices), 0);
  }

  function checkIn() {
    current = checkIn;
    begin('checkin');
    showAvatar('calm');
    say('How do you feel now?');
    tiles(FEELINGS.map(f => Object.assign({ face: f.id }, f)), (c) => {
      showAvatar(c.id);
      screen.choices.forEach(x => x.node.classList.toggle('found', x === c));
      say(c.reply);
      actions(button('Take a break', takeBreak, true),
        button('Finish', () => finish('feelings', 'Thank you for looking at feelings with me.', feelings)));
    }, { words: true });
    $('content').classList.add('six');
    actions(button('Skip', () => finish('feelings', 'Thank you for looking at feelings with me.', feelings), true));
  }

  /* ---------- Talk with people ---------- */
  function talk() { talkRound(0); }

  function talkRound(index) {
    const t = TALKS[index];
    current = () => talkRound(index);
    begin('talk', index + 1, TALKS.length);
    showAvatar(t.mood);
    say(t.ask);
    tiles(t.choices.slice(0, settings.choices).map(c => Object.assign({}, c)), (c) => {
      screen.choices.forEach(x => x.node.classList.toggle('found', x === c));
      showAvatar(c.mood, c.wear);
      $('stage').classList.remove('waving');
      if (c.wave) wave();
      say(c.say);
      const last = index + 1 === TALKS.length;
      actions(button(last ? 'Finish' : 'Next', () => (last
        ? finish('talk', 'We tried lots of ideas. You can choose what feels right.', talk)
        : talkRound(index + 1))));
    }, { words: true });
    actions(el('p', { class: 'tip', text: 'Every answer is a good one. You can try more than one.' }));
  }

  /* ---------- Take turns ---------- */
  /* state is kept when the child takes a break, so the tower is still there after it. */
  function turns(state) {
    const s = state || { blocks: [], mine: true }; // "mine" means the child's turn
    current = () => turns(s);
    const total = 8;
    begin('turns');
    showAvatar('happy');
    const tower = el('div', { class: 'tower', role: 'img' });
    const tray = el('div', { class: 'tray' });
    const childName = profile.name || 'You';
    const child = el('span', { class: 'turn-card', text: childName });
    const aimo = el('span', { class: 'turn-card', text: 'Aimo' });
    const wait = el('div', { class: 'wait', 'aria-hidden': 'true' }, el('i'));

    const choices = BLOCKS.map(b => Object.assign({}, b));
    const pick = (c) => {
      if (s.blocks.length >= total) return;
      if (!s.mine) return say('It is my turn now. Please wait.');
      s.blocks.push(c.id);
      put(c.id);
      aimoTurn();
    };

    function aimoTurn() {
      setTurn(false);
      say('My turn. Please wait.');
      later(() => {
        const colour = Logic.shuffle(BLOCKS)[0].id;
        s.blocks.push(colour);
        put(colour);
        if (s.blocks.length >= total) return later(done, 1600);
        setTurn(true);
        say('Your turn.');
      }, 3000);
    }
    const done = () => finish('turns', 'We built a tower together. You waited for your turn.', () => turns());

    function put(colour) {
      tower.append(el('i', { class: 'block ' + colour }));
      tower.setAttribute('aria-label', `Tower with ${s.blocks.length} of ${total} blocks`);
    }
    function setTurn(value) {
      s.mine = value;
      child.classList.toggle('on', value);
      aimo.classList.toggle('on', !value);
      wait.classList.toggle('running', !value);
      // aria-disabled keeps keyboard focus in place while the child waits
      choices.forEach(c => c.node.setAttribute('aria-disabled', String(!value)));
    }

    choices.forEach(c => {
      c.node = el('button', { type: 'button', class: 'pick-block', 'aria-label': `Add a ${c.name} block`, on: () => pick(c) }, el('i', { class: 'block ' + c.id }));
      tray.append(c.node);
    });
    tower.setAttribute('aria-label', `Tower with 0 of ${total} blocks`);
    $('content').classList.add('turns');
    $('content').append(el('div', { class: 'tower-box' }, tower), el('div', { class: 'turn-side' }, el('div', { class: 'turn-cards' }, child, aimo), wait, tray));
    screen = { choices, pick };
    s.blocks.forEach(put);
    if (s.blocks.length >= total) return done();
    if (!s.mine) return aimoTurn();
    setTurn(true);
    say(s.blocks.length ? 'Your turn. Pick a block.' : 'We build a tower together. Your turn. Pick a block.');
  }

  /* ---------- Break ---------- */
  function takeBreak() {
    const back = current;
    begin('break');
    showAvatar('calm');
    const word = el('span', { text: 'Breathe in' });
    const circle = el('div', { class: 'breath' }, word);
    $('content').append(circle);
    say('Let’s have a break. Stay as long as you like.');
    actions(button('I am ready', back));
    let inward = false;
    (function breathe() {
      inward = !inward;
      word.textContent = inward ? 'Breathe in' : 'Breathe out';
      circle.classList.toggle('in', inward);
      later(breathe, inward ? 4000 : 5000);
    })();
  }

  /* ---------- Make my Aimo ---------- */
  function save() { store.write('profile', profile); }

  function optionGroup(title, key, list, art, multi) {
    const isOn = (k) => (multi ? profile[key].includes(k) : profile[key] === k);
    const group = el('div', { class: 'opts opts-' + key, role: 'group', 'aria-label': title });
    Object.keys(list).forEach(k => {
      const b = el('button', { type: 'button', class: 'opt', 'aria-pressed': String(isOn(k)), 'aria-label': list[k].name || list[k] }, ...art(k));
      b.addEventListener('click', () => {
        if (multi) profile[key] = isOn(k) ? profile[key].filter(x => x !== k) : [...profile[key], k];
        else profile[key] = k;
        [...group.children].forEach((n, i) => n.setAttribute('aria-pressed', String(isOn(Object.keys(list)[i]))));
        showAvatar(key === 'style' ? STYLES[k].mood : 'happy');
        // Hair pictures use the hair colour, so redraw them when it changes.
        if (key === 'hairColour') document.querySelectorAll('.opts-hair .opt').forEach((n, i) =>
          n.replaceChildren(face('calm', { hair: Object.keys(Avatar.HAIR)[i] })));
      });
      group.append(b);
    });
    return el('div', { class: 'opt-group' }, el('h2', { text: title }), group);
  }

  const swatch = (list) => (k) => {
    const s = el('span', { class: 'swatch' });
    s.style.background = `radial-gradient(circle at 35% 30%, ${list[k].light}, ${list[k].base} 65%)`;
    return [s];
  };

  const MAKER = [
    { ask: 'What is your name?', build(box) {
      const input = el('input', { class: 'name-input', type: 'text', maxlength: '20', 'aria-label': 'Your name', placeholder: 'First name or nickname', autocomplete: 'off' });
      input.value = profile.name;
      input.addEventListener('input', () => { profile.name = Logic.cleanName(input.value); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') maker(1); });
      box.append(input, el('p', { class: 'tip', text: 'You can leave this empty.' }));
    } },
    { ask: 'What does your face look like?', build(box) {
      box.append(optionGroup('Skin', 'skin', Avatar.SKIN, swatch(Avatar.SKIN)),
        optionGroup('Eyes', 'eyes', Avatar.EYES, swatch(Avatar.EYES)));
    } },
    { ask: 'What does your hair look like?', build(box) {
      box.append(optionGroup('Hair', 'hair', Avatar.HAIR, k => [face('calm', { hair: k, extras: [] })]),
        optionGroup('Hair colour', 'hairColour', Avatar.HAIR_COLOUR, swatch(Avatar.HAIR_COLOUR)));
    } },
    { ask: 'What do you like to wear?', build(box) {
      box.append(optionGroup('Top', 'clothes', Avatar.CLOTHES, swatch(Avatar.CLOTHES)),
        optionGroup('Extras', 'extras', Avatar.EXTRAS, k => [face('calm', { extras: [k] }), el('span', { text: Avatar.EXTRAS[k] })], true));
    } },
    { ask: 'What do you like most?', build(box) {
      box.append(optionGroup('We will look for these together', 'interest', INTERESTS, k => [picture(INTERESTS[k].img), el('span', { text: INTERESTS[k].name })]));
    } },
    { ask: 'How should I be with you?', build(box) {
      box.append(optionGroup('I can be like you', 'style', STYLES, k => [face(STYLES[k].mood),
        el('span', {}, el('b', { text: STYLES[k].name }), el('small', { text: STYLES[k].about }))]));
    } }
  ];

  function maker(index) {
    const step = MAKER[index];
    current = () => maker(index);
    begin('maker', index + 1, MAKER.length);
    $('content').classList.add('maker');
    showAvatar('happy');
    step.build($('content'));
    say(step.ask);
    const last = index + 1 === MAKER.length;
    const done = () => { save(); home(); };
    actions(index > 0 ? button('Back', () => maker(index - 1), true) : button('Skip and play', done, true),
      button(last ? 'Meet my Aimo' : 'Next', last ? done : () => maker(index + 1)));
  }

  /* ---------- Typing and speaking ---------- */
  function hear(text) {
    const said = text.trim();
    if (!said) return;
    const intent = Logic.findIntent(said);
    if (intent === 'safety') return say('Please tell a grown-up near you right now. They can help you.');
    const choice = Logic.matchChoice(said, screen.choices);
    if (choice) return choice.node.disabled ? undefined : screen.pick(choice);
    switch (intent) {
      case 'break': return takeBreak();
      case 'home': return home();
      case 'repeat': return speakLine();
      case 'name': return say(`I am Aimo. I look like ${profile.name || 'you'}.`);
      case 'how': return say('I am good. Thank you for asking me.');
      case 'thanks': return say('You are welcome.');
      case 'hello': wave(); return say(profile.name ? `Hello ${profile.name}.` : 'Hello.');
      case 'bye': wave(); return say('Bye. See you next time.');
      default: return say('I do not know that yet. You can tap a picture.');
    }
  }

  function listening(on) {
    $('speakBtn').classList.toggle('on', on);
    $('speakBtn').setAttribute('aria-pressed', String(on));
    $('speakLabel').textContent = on ? 'Listening' : 'Speak';
    $('talk').placeholder = on ? 'I am listening' : 'Type here';
  }

  function speakPressed() {
    if ($('speakBtn').classList.contains('on')) { Speech.stopListening(); return listening(false); }
    if (!Speech.canListen) return say('I cannot listen in this browser. You can type or tap.');
    if (!settings.mic) return openAdult('To use Speak, a grown-up needs to turn on the microphone.');
    $('stage').classList.remove('talking');
    listening(true);
    try {
      Speech.listen({
        text(t) { listening(false); $('talk').value = t; hear(t); },
        problem(code) {
          listening(false);
          say(code === 'no-speech' ? 'I did not hear anything. You can try again.'
            : code === 'not-allowed' || code === 'audio-capture' ? 'The microphone is not working. You can type or tap.'
            : 'I cannot listen right now. You can type or tap.');
        },
        end() { listening(false); }
      });
    } catch { listening(false); say('I cannot listen right now. You can type or tap.'); }
  }

  /* ---------- Grown-ups ---------- */
  let gateSum = 0;

  function openAdult(why) {
    const a = 6 + Math.floor(Math.random() * 4), b = 3 + Math.floor(Math.random() * 6);
    gateSum = a * b;
    Speech.hush();
    $('stage').classList.remove('talking');
    $('gate').hidden = false;
    $('settings').hidden = true;
    $('gateQuestion').textContent = `${why ? why + ' ' : ''}What is ${a} × ${b}?`;
    $('gateAnswer').value = '';
    $('gateNote').textContent = '';
    $('adult').showModal();
    $('gateAnswer').focus();
  }

  function openSettings() {
    $('gate').hidden = true;
    $('settings').hidden = false;
    document.querySelectorAll('[data-setting]').forEach(i => {
      const k = i.dataset.setting;
      i.checked = k === 'choices' ? settings.choices === 4 : settings[k];
    });
    const mic = document.querySelector('[data-setting="mic"]');
    if (!Speech.canListen) { mic.disabled = true; $('micNote').textContent = 'This browser cannot turn speech into text.'; }
    $('stats').textContent = `Find it: ${stats.find}. Feelings: ${stats.feelings}. Talk with people: ${stats.talk}. Take turns: ${stats.turns}.`;
    $('eraseBtn').textContent = 'Erase everything';
    document.querySelector('[data-setting]').focus();
  }

  function applySettings() {
    document.documentElement.classList.toggle('still', !settings.motion);
    document.documentElement.classList.toggle('soft', settings.softColours);
    if (!settings.voice) { Speech.hush(); $('stage').classList.remove('talking'); }
  }

  /* ---------- Wiring ---------- */
  $('homeBtn').addEventListener('click', () => home());
  $('breakBtn').addEventListener('click', () => { if ($('app').dataset.screen !== 'break') takeBreak(); });
  $('adultBtn').addEventListener('click', () => openAdult());
  $('hearBtn').addEventListener('click', speakLine);
  $('speakBtn').addEventListener('click', speakPressed);
  $('talkbar').addEventListener('submit', (e) => {
    e.preventDefault();
    const t = $('talk').value;
    $('talk').value = '';
    hear(t);
  });
  $('gate').addEventListener('submit', (e) => {
    e.preventDefault();
    if (Number($('gateAnswer').value.trim()) === gateSum) openSettings();
    else $('gateNote').textContent = 'That is not the answer. Please try again.';
  });
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => $('adult').close()));
  document.querySelectorAll('[data-setting]').forEach(i => i.addEventListener('change', () => {
    const k = i.dataset.setting;
    settings[k] = k === 'choices' ? (i.checked ? 4 : 2) : i.checked;
    store.write('settings', settings);
    applySettings();
  }));
  $('eraseBtn').addEventListener('click', () => {
    if ($('eraseBtn').textContent !== 'Tap again to erase') { $('eraseBtn').textContent = 'Tap again to erase'; return; }
    store.clear();
    location.reload();
  });

  applySettings();
  if (savedProfile) home(); else maker(0);
})();
