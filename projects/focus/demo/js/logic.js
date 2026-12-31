/* Focus demo: the "Ask Ai" plans and small helpers. No page access here, so it can be tested with node --test.
   Nothing is sent anywhere: the assistant is these rules and the templates below. */
(function (root) {
  "use strict";

  /* words: how a goal is recognised. steps: [checkpoint, description, share of the time] */
  const TOPICS = [
    { key: "uiux", title: "UIUX Study", days: 84, words: /\bui\b|\bux\b|ui\s*\/?\s*ux|product design|web design|figma/i,
      steps: [["Color Theory", "Palettes, contrast and meaning", 1], ["Typography", "Pair typefaces, set a type scale", 1], ["Layout", "Grids, spacing and hierarchy", 2], ["Wireframes", "Sketch three real app flows", 3], ["Case Study", "Prototype, test and write it up", 5]],
      help: "Start with Refactoring UI for the basics and Laws of UX for the reasons behind them. Then redraw one app you use every day." },
    { key: "code", title: "Python Study", days: 56, words: /python|\bcod(e|ing)\b|program(ming)?\b|javascript|algorithm|developer/i,
      steps: [["Syntax", "Variables, loops and functions", 1], ["Data Structures", "Lists, dictionaries and sets", 2], ["Algorithms", "One practice problem a day", 2], ["Small Project", "Build something you will use", 3]],
      help: "The official Python tutorial covers the syntax. After that, solve one short problem a day and keep a single project going." },
    { key: "weight", title: "Weightloss Challenge", days: 56, words: /weight|\bfat\b|\bdiet\b|calorie/i,
      steps: [["Starting Point", "Note your week as it is now", 1], ["Daily Walk", "30 minutes, any time of day", 2], ["Meal Plan", "Plan and shop once a week", 2], ["Strength", "Two short sessions a week", 3]],
      help: "Keep it steady and small. A doctor or dietitian can help you set a target that is safe for you." },
    { key: "run", title: "Running Plan", days: 56, words: /\brun(ning)?\b|marathon|\b(5|10|21|42)\s*k\b|jog/i,
      steps: [["Walk and Run", "Three easy outings a week", 2], ["Steady Pace", "Run 20 minutes without a stop", 3], ["Longer Run", "Add a little distance each week", 2], ["Race Week", "Rest well, then run it", 1]],
      help: "Run slowly enough to talk, and rest a day between runs. A friend to run with helps more than any app." },
    { key: "fitness", title: "Fitness Challenge", days: 60, words: /fitness|\bfit\b|\bgym\b|workout|exercise|muscle|push-?ups?/i,
      steps: [["Build the Habit", "15 minutes, same time each day", 1], ["Full Body", "Three sessions a week", 2], ["Step It Up", "Add weight or repetitions", 2], ["Final Test", "Repeat day one and compare", 1]],
      help: "Pick a plan you can do at home on a bad day. If you have an injury, check with a professional first." },
    { key: "exam", title: "Exam Prep", days: 90, words: /exam|\bgate\b|certification|syllabus|entrance|\btest prep\b/i,
      steps: [["Map the Syllabus", "Mark strong and weak topics", 1], ["Weak Topics", "One topic at a time", 4], ["Past Papers", "Two timed papers a week", 3], ["Final Review", "Short notes only", 1]],
      help: "Past papers are the best resource. Do them against the clock and spend twice as long on what you got wrong." },
    { key: "interview", title: "Interview Prep", days: 28, words: /interview|\bjob\b|resume|\bcv\b|career/i,
      steps: [["Resume", "One page, results first", 1], ["Your Stories", "Five examples of your work", 1], ["Mock Interviews", "Two a week with a friend", 2]],
      help: "Practise out loud with someone in this community. Hearing yourself answer is what makes the difference." },
    { key: "language", title: "Language Study", days: 84, words: /spanish|french|german|hindi|japanese|korean|arabic|\blanguage\b/i,
      steps: [["First 200 Words", "Ten new words a day", 2], ["Everyday Phrases", "Introduce yourself, order food", 2], ["Listening", "One short episode a day", 3], ["Conversation", "Talk with someone every week", 4]],
      help: "Use flashcards for words and find one person to talk to each week. Ten minutes a day beats an hour on Sunday." }
  ];
  const GENERAL = { key: "general", title: "", days: 28,
    steps: [["Get Started", "Gather what you need", 1], ["The Basics", "A little every day", 2], ["Practice", "Work on the hard parts", 2], ["Show It", "Share the result here", 1]],
    help: "Ask your community first. Someone has probably started the same way, and they can point you to what worked." };

  const cut = (s, n) => { s = String(s).trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s; };
  const clampDays = d => Math.min(730, Math.max(1, Math.round(d)));
  const topicOf = text => TOPICS.find(t => t.words.test(text)) || null;
  const byKey = key => TOPICS.find(t => t.key === key) || GENERAL;

  /* "in 3 months", "6-week", "a year" → days, or null when no time is given */
  const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
  const SPAN = /\b(\d{1,4}|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve)[\s-]*(day|week|month|year)s?\b/i;
  function parseDays(text) {
    const m = SPAN.exec(text);
    if (!m) return null;
    const n = NUMBERS[m[1].toLowerCase()] ?? Number(m[1]);
    return n > 0 ? clampDays(n * { day: 1, week: 7, month: 30, year: 365 }[m[2].toLowerCase()]) : null;
  }

  /* Split a number of whole units by weight. Everyone gets at least one, and the parts add up to the total. */
  function split(total, weights) {
    const sum = weights.reduce((a, b) => a + b, 0), spare = total - weights.length;
    const exact = weights.map(w => spare * w / sum), parts = exact.map(Math.floor);
    let left = spare - parts.reduce((a, b) => a + b, 0);
    exact.map((x, i) => [x - parts[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { parts[i]++; left--; } });
    return parts.map(p => p + 1);
  }

  function spread(steps, days) {
    days = clampDays(days);
    const weeks = Math.floor(days / 7), inWeeks = weeks >= steps.length;
    const total = inWeeks ? weeks : days, kept = steps.slice(0, total);
    const parts = split(total, kept.map(s => s.weight));
    return kept.map((s, i) => ({ name: s.name, desc: s.desc, weight: s.weight, n: parts[i], unit: inWeeks ? "week" : "day" }));
  }

  /* The goal in the person's own words: "Hey, I want to learn guitar in 6 weeks" → "Learn guitar" */
  function titleFrom(text) {
    let s = String(text).split(/[.?!\n]/)[0].replace(/^\s*(hey|hi|hello)\b[\s,]*/i, "")
      .replace(/^how\s+(do|can|should|to)\s*(i\s+)?/i, "").replace(/^break\s+down\s*/i, "")
      .replace(/^(i\s+have\s+a\s+goal\s+to|my\s+goal\s+is\s+to|i\s+(want|need|plan|would\s+like)\s+to|i'?d\s+like\s+to|help\s+me(\s+to)?)\s+/i, "")
      .replace(/^this\s+goal\s*:?\s*/i, "")
      .replace(new RegExp("\\s*\\b(in|within|over|for)?\\s*" + SPAN.source, "i"), "").replace(/[\s,:;-]+$/, "").trim();
    return s ? cut(s[0].toUpperCase() + s.slice(1), 32) : "";
  }

  function makePlan(text, { title = "", topic = "" } = {}) {
    const own = titleFrom(text);
    /* The community's topic is only a fallback for "break down this goal", never for a goal it knows nothing about */
    const found = topicOf(title) || topicOf(text) || (title || own ? null : TOPICS.find(t => t.key === topic));
    const t = found || GENERAL;
    const steps = t.steps.map(([name, desc, weight]) => ({ name, desc, weight }));
    return { key: t.key, title: cut(title || (found ? t.title : own) || "My Goal", 40), points: spread(steps, parseDays(text) || t.days) };
  }

  const daysOf = p => p.n * (p.unit === "week" ? 7 : 1);
  const totalDays = points => points.reduce((sum, p) => sum + daysOf(p), 0);
  const plural = (n, unit) => unit[0].toUpperCase() + unit.slice(1) + (n === 1 ? "" : "s");
  function totalLabel(points) {
    const days = totalDays(points), weeks = days % 7 === 0 && points.every(p => p.unit === "week");
    return weeks ? `${days / 7} ${plural(days / 7, "week")}` : `${days} ${plural(days, "day")}`;
  }

  function reshape(plan, days) {
    return { ...plan, points: spread(plan.points.map(p => ({ name: p.name, desc: p.desc, weight: p.weight || daysOf(p) })), days) };
  }

  const SHORTER = /\b(short(er)?|fast(er)?|quick(er)?|less time|sooner)\b/i;
  const LONGER = /\b(long(er)?|slow(er)?|more time|easier|relaxed)\b/i;
  const ADD = /\b(add|another|extra|one more|more (steps?|checkpoints?))\b/i;
  const HELP = /\b(resources?|books?|courses?|links?|tutorials?|advice|tips?|stuck)\b/i;
  const GOAL = /\b(goals?|learn|want|plan|break|start|build|finish|pass|become|practi[sc]e|improve|write|read|save|stop|quit|prepare|train|master|how (do|can|should) i)\b/i;

  /* What the assistant says. last: the plan already on screen, if there is one. */
  function answer(text, last, options = {}) {
    text = String(text).trim();
    const topic = topicOf(text), about = !topic || (last && topic.key === last.key), days = parseDays(text);
    if (last && about) {
      const total = totalDays(last.points);
      if (HELP.test(text)) return { text: byKey(last.key).help };
      if (ADD.test(text)) {
        if (last.points.length >= 8) return { text: "Eight checkpoints is plenty for one goal. Finish these first, then announce the next one." };
        const unit = last.points[last.points.length - 1].unit;
        return { text: "I added a review at the end, so you can look back before the next goal.", plan: { ...last, points: [...last.points, { name: "Review", desc: "Look back with your community", weight: 1, n: 1, unit }] } };
      }
      if (days && !GOAL.test(text.replace(/\bplan\b/gi, ""))) return { text: "Here is the same plan, fitted to the new time.", plan: reshape(last, days) };
      if (SHORTER.test(text)) return { text: "Here is a tighter version.", plan: reshape(last, Math.max(last.points.length, total / 2)) };
      if (LONGER.test(text)) return { text: "Here is a version with more room.", plan: reshape(last, total * 1.5) };
    }
    if (/\b(thanks?|thank you|great|perfect|awesome)\b/i.test(text) && !days && !topic) return { text: last ? "Good luck! Export the plan so your community can cheer you on." : "Any time. Tell me a goal when you are ready." };
    if (topic || days || GOAL.test(text)) {
      if (HELP.test(text) && !days && !/\blearn|plan|break\b/i.test(text)) return { text: byKey(topic ? topic.key : options.topic).help };
      return { plan: makePlan(text, options) };
    }
    return { text: "Tell me your goal and how long you have. For example: “Learn guitar in 6 weeks.”" };
  }

  /* Letters for a community picture: a short first word as it is, otherwise initials */
  function badge(name) {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "";
    if ([...words[0]].length <= 4 && /[a-z]/i.test(words[0])) return words[0].toUpperCase();
    return words.slice(0, 2).map(w => [...w][0]).join("").toUpperCase();
  }

  /* ---------- Joining: only the admin's answer turns a request into a membership ---------- */
  const request = (c, who, note = "") => {
    if (who === c.admin || c.members.some(m => m.id === who) || c.requests.some(r => r.who === who)) return false;
    c.requests.push({ who, note });
    return true;
  };
  /* Answers a request. False when there is none, for example after it was withdrawn. */
  const settle = (c, who, yes) => {
    const at = c.requests.findIndex(r => r.who === who);
    if (at < 0) return false;
    c.requests.splice(at, 1);
    if (yes && who !== "you") c.members.push({ id: who });   /* "you" is never in the list: being in it is what puts a community on your home screen */
    return true;
  };
  /* names: first names of the people waiting */
  const waiting = names => names.length < 2 ? `${names[0]} wants to join` : names.length === 2 ? `${names[0]} and ${names[1]} want to join` : `${names[0]} and ${names.length - 1} more want to join`;

  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const api = { parseDays, split, spread, titleFrom, makePlan, answer, totalDays, totalLabel, plural, badge, request, settle, waiting, clock, esc };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
