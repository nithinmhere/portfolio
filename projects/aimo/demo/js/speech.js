/* Browser speech. Talking uses voices installed on the device.
   Listening may send audio to the browser maker, so app.js keeps it off until a grown-up allows it. */
(function (root) {
  'use strict';

  const synth = root.speechSynthesis;
  const Recognition = root.SpeechRecognition || root.webkitSpeechRecognition;
  let turn = 0, guard = 0, recogniser = null;

  function voice() {
    const local = synth.getVoices().filter(v => v.localService && /^en/i.test(v.lang));
    const lang = (navigator.language || 'en').toLowerCase();
    return local.find(v => v.lang.toLowerCase() === lang) || local[0] || null;
  }

  function hush() {
    turn++;
    clearTimeout(guard);
    if (synth) synth.cancel();
  }

  function say(text, style, onStart, onEnd) {
    hush();
    if (!synth) return;
    const v = voice();
    if (!v) return; // no on-device voice: the words are still on the screen
    const mine = turn;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = style.rate; u.pitch = style.pitch;
    const done = () => { if (mine === turn) { clearTimeout(guard); onEnd(); } };
    u.onstart = () => {
      if (mine !== turn) return;
      onStart();
      guard = setTimeout(done, 3000 + text.length * 120); // some browsers never send "end"
    };
    u.onend = done; u.onerror = done;
    synth.speak(u);
  }

  /* handlers: { text(string), problem(code), end() } */
  function listen(handlers) {
    hush();
    const r = recogniser = new Recognition();
    r.lang = navigator.language || 'en-US';
    r.maxAlternatives = 1;
    r.onresult = (e) => { if (recogniser === r) handlers.text(e.results[0][0].transcript); };
    r.onerror = (e) => { if (recogniser === r && e.error !== 'aborted') handlers.problem(e.error); };
    r.onend = () => { if (recogniser === r) { recogniser = null; handlers.end(); } };
    r.start();
  }

  function stopListening() {
    const r = recogniser;
    recogniser = null;
    if (r) r.abort();
  }

  if (synth) synth.getVoices(); // starts loading the voice list
  root.Speech = { say, hush, listen, stopListening, canListen: Boolean(Recognition) };
})(window);
