/* Pure functions with no page access, so they can be tested with Node. */
(function (root) {
  'use strict';

  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

  const DEFAULT_PROFILE = {
    name: '', skin: 'peach', hair: 'short', hairColour: 'brown', eyes: 'brown',
    clothes: 'denim', extras: [], interest: 'animals', style: 'playful'
  };
  const DEFAULT_SETTINGS = { voice: true, motion: true, softColours: false, choices: 4, mic: false };

  const cleanName = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 20);

  /* Saved data can be old or edited by hand, so only known values are kept. */
  function cleanProfile(raw, avatar, data) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const pick = (key, list) => (own(list, r[key]) ? r[key] : DEFAULT_PROFILE[key]);
    return {
      name: cleanName(r.name),
      skin: pick('skin', avatar.SKIN), hair: pick('hair', avatar.HAIR),
      hairColour: pick('hairColour', avatar.HAIR_COLOUR), eyes: pick('eyes', avatar.EYES),
      clothes: pick('clothes', avatar.CLOTHES),
      extras: Array.isArray(r.extras) ? Object.keys(avatar.EXTRAS).filter(k => r.extras.includes(k)) : [],
      interest: pick('interest', data.INTERESTS), style: pick('style', data.STYLES)
    };
  }

  function cleanSettings(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const out = Object.assign({}, DEFAULT_SETTINGS);
    ['voice', 'motion', 'softColours', 'mic'].forEach(k => { if (typeof r[k] === 'boolean') out[k] = r[k]; });
    if (r.choices === 2 || r.choices === 4) out.choices = r.choices;
    return out;
  }

  function shuffle(list, rnd) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor((rnd || Math.random)() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Each round has one target plus other items, and no target repeats. */
  function buildRounds(items, rounds, choices, rnd) {
    return shuffle(items, rnd).slice(0, rounds).map(target => ({
      target,
      options: shuffle([target].concat(shuffle(items.filter(i => i !== target), rnd).slice(0, choices - 1)), rnd)
    }));
  }

  const normalise = (t) => ' ' + String(t).toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';

  /* Finds the choice a child typed or said. The longest matching phrase wins.
     "not happy" does not count as "happy". */
  function matchChoice(text, choices) {
    const said = normalise(text);
    let best = null, length = 0;
    choices.forEach(choice => (choice.words || []).forEach(word => {
      const w = normalise(word);
      const at = said.indexOf(w);
      if (at < 0 || w.trim().length <= length) return;
      if (/ (not|dont|isnt|never)( \S+)?$/.test(said.slice(0, at))) return;
      best = choice; length = w.trim().length;
    }));
    return best;
  }

  /* Things a child can say on any screen. */
  function findIntent(text) {
    const t = normalise(text);
    const has = (re) => re.test(t);
    if (has(/ (hurt|hurts|hurting|bleeding|emergency|help me) /)) return 'safety';
    if (has(/ (break|stop|too much|rest) /)) return 'break';
    if (has(/ (home|go back|all done|finished) /)) return 'home';
    if (has(/ (again|repeat|what) $/)) return 'repeat';
    if (has(/ (your name|who are you) /)) return 'name';
    if (has(/ how are you /)) return 'how';
    if (has(/ (thanks|thank you) /)) return 'thanks';
    if (has(/ (hello|hi|hey) /)) return 'hello';
    if (has(/ (bye|goodbye) /)) return 'bye';
    return null;
  }

  root.Logic = { DEFAULT_PROFILE, DEFAULT_SETTINGS, cleanName, cleanProfile, cleanSettings, shuffle, buildRounds, matchChoice, findIntent };
  if (typeof module !== 'undefined') module.exports = root.Logic;
})(typeof window !== 'undefined' ? window : globalThis);
