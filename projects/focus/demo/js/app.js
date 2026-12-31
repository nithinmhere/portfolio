/* Focus demo: screens, navigation and simulated people. Content is in data.js, the assistant's plans are in logic.js.
   Everything lives in memory: a reload starts again, and nothing is stored or sent. */
(() => {
  "use strict";
  const { answer, totalLabel, plural, badge, clock, esc } = window.Logic;
  const D = window.DATA;
  const app = document.getElementById("app");
  const views = app.querySelector(".views"), kb = app.querySelector(".kb"), toastBox = app.querySelector(".toast");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const $ = (sel, from = app) => from.querySelector(sel);
  const COLORS = ["#fff500", "#cad5ff", "#ffd9b8", "#c9f2dc", "#ffc9d6"];
  const HINTS = {
    onboarding: "Swipe or tap Next. Skip goes straight to sign up.",
    signup: "Sample details are filled in, so tap Next. A social button skips the code.",
    home: "Tap a face with a red or yellow ring to send that person a reminder.",
    "new-community": "Name it, tap people to add them, then tap Create.",
    chat: "Send a message and someone answers. Tap New to announce a goal.",
    goal: "Name the goal and Ask Ai lights up. It can fill in the checkpoints.",
    "ask-ai": "Try “Learn guitar in 6 weeks”, then “Make it shorter”. Export sends the plan to the goal form."
  };

  /* ---------- State ---------- */
  let S, uid = 0, run = 0;
  const point = () => ({ name: "", desc: "", n: 5, unit: "day" });
  const blankForm = () => ({ name: "", points: [point(), point()], voice: 0 });
  function reset() {
    run++;   /* anything still waiting from before is dropped */
    S = {
      view: "", arg: null, tab: "community", find: null, slide: 0, sheet: null, forms: {}, ai: {}, alerts: D.alerts.map(a => ({ ...a })), unread: true, replies: 0, recording: 0,
      communities: D.communities.map(c => ({ ...c, members: c.members.map(m => ({ ...m })), messages: c.messages.map(([from, text, time]) => ({ id: ++uid, from, text, time, day: "Yesterday" })) }))
    };
    S.ai.uiux = [{ id: ++uid, from: "you", text: D.askFirst }, { id: ++uid, from: "ai", plan: answer(D.askFirst).plan }];
  }
  const later = (fn, ms) => { const mine = run; return setTimeout(() => { if (mine === run) fn(); }, ms); };
  const comm = id => S.communities.find(c => c.id === id);
  const formOf = id => S.forms[id] ||= blankForm();
  const time = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
  const first = id => D.people[id].split(" ")[0];
  const topicChips = c => D.chips[c.topic] || D.chips.general;

  /* ---------- Pieces ---------- */
  const ic = (name, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const mark = `<svg class="mark" aria-hidden="true"><use href="#i-logo"/></svg>`;
  const face = (id, cls = "", s = 0) => `<img class="face ${cls}" src="assets/img/${id}.webp" alt=""${s ? ` style="--s:${s}px"` : ""}>`;
  const logo = (c, s = 60) => c.img ? face(c.img, "", s) : `<span class="logo" style="--s:${s}px;--c:${c.color}" aria-hidden="true">${esc(badge(c.name))}</span>`;
  const waveBars = [3, 9, 14, 6, 18, 14, 9, 14, 9, 14, 18, 9, 14, 6, 3];
  const player = (sec, key) => `<div class="player" data-player="${key}" data-sec="${sec}"><button type="button" data-act="play" aria-label="Play voice note, ${sec} seconds">${ic("play")}</button><span class="wave" aria-hidden="true">${waveBars.map(h => `<i style="height:${h}px"></i>`).join("")}</span><span class="t">${clock(sec)}</span>${ic("sound")}</div>`;
  const pillText = p => `${p.n}<span>${plural(p.n, p.unit)}</span>`;

  /* Checkpoints as inputs; "where" tells the input handler what they belong to */
  const pointInputs = (points, where, sep = "") => points.map((p, i) => `
    <li class="point"><input class="pn" data-set="${where}.points.${i}.name" value="${esc(p.name)}" placeholder="Checkpoint ${i + 1}" aria-label="Checkpoint ${i + 1}" maxlength="40" autocomplete="off">
      <span class="pill"><input data-set="${where}.points.${i}.n" value="${p.n}" inputmode="numeric" maxlength="3" aria-label="Length of checkpoint ${i + 1}" autocomplete="off">${sep}<button type="button" data-act="unit" data-where="${where}" data-i="${i}" aria-label="${plural(p.n, p.unit)}, switch between days and weeks">${plural(p.n, p.unit)}</button></span>
      <input class="pd" data-set="${where}.points.${i}.desc" value="${esc(p.desc)}" placeholder="Description" aria-label="Description of checkpoint ${i + 1}" maxlength="60" autocomplete="off"></li>`).join("");

  function goalCard(m) {
    const g = m.goal, mine = m.from === "you";
    return `<div class="goal"><header><h2>${esc(g.name)}</h2></header><div class="inner"><ul class="points">${g.points.map((p, i) => `
      <li class="point"><h3 class="med">${esc(p.name)}</h3>${mine
        ? `<button type="button" class="pill${p.done ? " done" : ""}" data-act="tick" data-id="${m.id}" data-i="${i}" aria-pressed="${!!p.done}" aria-label="${esc(p.name)}, ${p.n} ${plural(p.n, p.unit)}, mark as done">${p.done ? `${ic("check")}Done` : pillText(p)}</button>`
        : `<span class="pill">${pillText(p)}</span>`}${p.desc ? `<p>${esc(p.desc)}</p>` : ""}</li>`).join("")}</ul>
      <span class="total">Total Duration: ${totalLabel(g.points)}</span>${g.voice ? player(g.voice, "m" + m.id) : ""}</div></div>`;
  }
  const message = m => `<div class="msg ${m.from === "you" ? "me" : ""} ${m.goal ? "card-msg" : ""}" data-id="${m.id}">
      ${m.goal ? goalCard(m) : `<p class="bub">${esc(m.text)}</p>`}
      <div class="meta">${m.from === "you" ? `<span>You</span><i></i><span>${m.time}</span>${face("you")}` : `${face(m.from)}<span>${m.time}</span><i></i><span>${esc(D.people[m.from])}</span>`}</div></div>`;
  const typing = who => `<div class="msg wait"><div class="bub typing" aria-label="${who} is typing"><i></i><i></i><i></i></div></div>`;
  const day = d => `<p class="day">${d}</p>`;

  function planCard(m, c) {
    const p = m.plan, where = `plan:${c.id}:${m.id}`;
    return `<div class="plan"><header>${m.editing ? `<input data-set="${where}.title" value="${esc(p.title)}" aria-label="Goal name" maxlength="40" autocomplete="off">` : `<h2>${esc(p.title)}</h2>`}
      <button type="button" data-act="edit" data-id="${m.id}" aria-label="${m.editing ? "Finish editing" : "Edit this plan"}">${ic(m.editing ? "check" : "edit")}</button></header>
      <ul class="points">${m.editing ? pointInputs(p.points, where, "<s></s>") : p.points.map(x => `<li class="point"><h3 class="med">${esc(x.name)}</h3><span class="pill">${x.n}<s></s><span>${plural(x.n, x.unit)}</span></span><p>${esc(x.desc)}</p></li>`).join("")}</ul>
      <button type="button" class="export" data-act="export" data-id="${m.id}">Export this to Community</button></div>`;
  }
  const aiMessage = (m, c) => `<div class="msg ${m.from === "you" ? "me" : ""}" data-id="${m.id}">${m.text ? `<p class="bub">${esc(m.text)}</p>` : ""}${m.plan ? `<div${m.text ? ` style="margin-top:8px"` : ""}>${planCard(m, c)}</div>` : ""}</div>`;

  /* ---------- Screens ---------- */
  const slides = [
    ["announce", "Announce!", "Share your goals with your community and be accountable to achieve it."],
    ["ai", "Ask Ai", "Not sure where to start? Get any goal broken down into checkpoints."],
    ["reminders", "Reminders", "Get reminders on your community to stay on track."]
  ];
  const social = `<p class="or">OR</p><div class="social">${["Google", "Facebook", "X", "Apple"].map(n => `<button type="button" data-act="enter" aria-label="Continue with ${n}"><img src="assets/img/${n.toLowerCase()}.webp" alt=""></button>`).join("")}</div>`;
  const authInputs = isNew => `${isNew ? `<input name="name" value="Alex Morgan" placeholder="Your Name" aria-label="Your name" autocomplete="off">` : ""}
    <input name="email" inputmode="email" value="alex@example.com" placeholder="Email" aria-label="Email" autocomplete="off" autocapitalize="off">
    <input name="pass" type="password" value="sample-only" placeholder="Password" aria-label="Password" autocomplete="off">`;

  const screens = {
    splash: () => `${mark}<b class="grad">Focus</b><div class="load"><i></i></div>`,
    intro: () => `<div class="track">${slides.map(([img, title, text]) => `<section class="slide"><img src="assets/img/onboarding-${img}.webp" width="211" height="211" alt="" draggable="false"><h2 class="grad">${title}</h2><p>${text}</p></section>`).join("")}</div>
      <div class="pager"><button type="button" data-act="skip">Skip</button><span class="dots" aria-hidden="true">${slides.map(() => "<i></i>").join("")}</span><button type="button" data-act="next">Next</button></div>`,
    signup: () => `<div class="scroll">${mark}<h2 class="grad">Sign Up</h2><form data-submit="signup" novalidate>${authInputs(true)}<p class="err" role="alert" hidden></p><button class="cta">Next</button></form>
      <p class="terms" style="margin-top:12px">By sign up you agree to our <b>terms and conditions</b></p>${social}<p class="swap">Already have an account? <button type="button" data-act="to-login">Log In</button></p></div>`,
    login: () => `<div class="scroll">${mark}<h2 class="grad">Log In</h2><form data-submit="login" novalidate>${authInputs(false)}<p class="err" role="alert" hidden></p><button class="cta">Log In</button></form>
      ${social}<p class="swap">New to Focus? <button type="button" data-act="to-signup">Sign Up</button></p></div>`,
    otp: () => `<div class="scroll">${mark}<h2 class="grad">Sign Up</h2><form data-submit="otp" novalidate><p class="sent">Enter the six-digit code sent to your email. For this demo it fills itself in.</p>
      <div class="otp">${[1, 2, 3, 4, 5, 6].map(i => `<input inputmode="numeric" maxlength="1" aria-label="Digit ${i}" autocomplete="off">`).join("")}</div><p class="err" role="alert" hidden></p><button class="cta">Next</button></form></div>`,
    home: () => `<header class="top"></header><div class="scroll list"></div>
      <button type="button" class="fab" data-act="create" aria-label="New community">${ic("plus")}</button>
      <div class="tabs" role="tablist" aria-label="Lists"><button type="button" role="tab" data-act="tab" data-tab="community">Community</button><button type="button" role="tab" data-act="tab" data-tab="ai">Ai Chats</button></div>`,
    chat: id => { const c = comm(id); return `<header class="chat-top"><div><button type="button" class="icon" data-act="home" aria-label="Back to communities">${ic("back")}</button>${logo(c)}<h1 class="med">${esc(c.name)}</h1></div></header>
      <div class="scroll log" role="log" aria-label="Messages" tabindex="0"></div>
      <div class="compose"><button type="button" class="new med" data-act="new-goal">${ic("plus")}New</button><form class="write" data-submit="send"><input placeholder="Message" aria-label="Message" maxlength="400" autocomplete="off"><button aria-label="Send">${ic("send")}</button></form></div>`; },
    goal: id => { const c = comm(id); return `<header class="chat-top"><div><button type="button" class="icon" data-act="close-goal" aria-label="Back to chat">${ic("back")}</button>${logo(c)}<h1 class="med">${esc(c.name)}</h1></div></header><form class="goal form" data-submit="announce" novalidate></form>`; },
    aichat: id => { const c = comm(id); return `<header class="chat-top"><div><button type="button" class="icon" data-act="ai-back" aria-label="Back">${ic("back")}</button>${logo(c)}<div><h1 class="med">${esc(c.name)}</h1><p>Chat with Ai</p></div></div></header>
      <div class="scroll log" role="log" aria-label="Conversation with Ai" tabindex="0"></div><div class="chips"></div>
      <div class="compose"><button type="button" class="mic" data-act="speak" aria-label="Speak your goal">${ic("wave")}</button><form class="write" data-submit="ask"><input placeholder="Message" aria-label="Message to Ai" maxlength="300" autocomplete="off"><button aria-label="Send">${ic("send")}</button></form></div>`; }
  };

  /* What happens once a screen is on the page */
  const ready = {
    splash: () => later(() => { if (S.view === "splash") go("intro", null, "fade"); }, 1900),
    intro: () => { drawSlides(); swipe($(".view:last-child .track")); },
    otp: el => [..."482915"].forEach((n, i) => later(() => { const box = el.querySelectorAll(".otp input")[i]; if (el.isConnected && box && !box.value) box.value = n; }, 700 + i * 110)),
    home: () => drawHome(),
    chat: el => { drawLog(el); drawOwners(el); },
    goal: el => drawForm(el),
    aichat: el => drawAi(el)
  };

  function go(name, arg = null, how = "fwd") {
    closeSheet(true);
    stopRecording();
    document.activeElement?.closest?.("#app") && document.activeElement.blur();
    const old = [...views.children], el = document.createElement("section");
    el.className = `view ${name === "goal" ? "announcing" : name}${["signup", "login", "otp"].includes(name) ? " auth" : ""} ${how}`;
    el.tabIndex = -1;
    S.view = name; S.arg = arg;
    el.innerHTML = screens[name](arg);
    old.forEach(o => { o.inert = true; });
    views.append(el);
    ready[name]?.(el);
    el.focus({ preventScroll: true });
    setTimeout(() => old.forEach(o => o.remove()), reduced.matches ? 0 : 340);
    track();
  }
  const now = () => $(".view:last-of-type", views);
  const showing = (view, arg) => S.view === view && S.arg === arg;

  /* Onboarding */
  function drawSlides() {
    const el = now();
    $(".track", el).style.transform = `translateX(${-100 * S.slide}%)`;
    el.querySelectorAll(".slide").forEach((s, i) => { s.inert = i !== S.slide; });
    el.querySelectorAll(".dots i").forEach((d, i) => d.classList.toggle("on", i === S.slide));
  }
  function slideTo(i) {
    if (i >= slides.length) return go("signup");
    S.slide = Math.max(0, i);
    drawSlides();
  }
  function swipe(el) {
    let x = null;
    el.addEventListener("pointerdown", e => { x = e.clientX; });
    el.addEventListener("pointerup", e => { if (x === null) return; const by = e.clientX - x; x = null; if (Math.abs(by) > 40) slideTo(Math.min(slides.length - 1, S.slide + (by < 0 ? 1 : -1))); });
    el.addEventListener("pointercancel", () => { x = null; });
  }

  /* Home */
  function drawHome() {
    const el = now(), ai = S.tab === "ai";
    $(".top", el).innerHTML = S.find === null
      ? `${mark}<h1>Focus</h1><button type="button" class="icon" data-act="find" aria-label="Search">${ic("search")}</button>${ai ? "" : `<button type="button" class="icon" data-act="alerts" aria-label="Notifications${S.unread ? ", new" : ""}">${ic("bell")}${S.unread ? `<span class="dot"></span>` : ""}</button>`}`
      : `${mark}<input data-set="find" value="${esc(S.find)}" placeholder="Search" aria-label="Search by name" autocomplete="off"><button type="button" class="icon" data-act="find-close" aria-label="Close search">${ic("close")}</button>`;
    $(".tabs", el).classList.toggle("two", ai);
    el.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", (b.dataset.tab === "ai") === ai));
    $(".fab", el).hidden = ai;
    drawList();
  }
  function drawList() {
    const ai = S.tab === "ai", q = (S.find || "").trim().toLowerCase();
    const found = S.communities.filter(c => c.name.toLowerCase().includes(q));
    $(".list", now()).innerHTML = found.map(c => ai
      ? `<article class="card ai">${logo(c)}<button type="button" class="open med" data-act="open-ai" data-c="${c.id}">${esc(c.name)}</button>${ic("spark", `spark${S.ai[c.id]?.length ? " on" : ""}`)}</article>`
      : `<article class="card">${logo(c)}<button type="button" class="open med" data-act="open" data-c="${c.id}">${esc(c.name)}</button>${c.active && c.members.length ? `<div class="who">${c.members.slice(0, 5).map(m => `<button type="button" data-act="person" data-c="${c.id}" data-m="${m.id}" aria-label="${esc(D.people[m.id])}${m.ring ? `, ${m.ring === "red" ? "overdue" : "due soon"}` : ""}">${face(m.id, m.ring || "")}</button>`).join("")}</div>` : ""}</article>`).join("")
      || `<p class="none">Nothing called “${esc(S.find.trim())}”.</p>`;
  }

  /* Community chat */
  const toEnd = (log, smooth = true) => log.scrollTo({ top: log.scrollHeight, behavior: smooth && !reduced.matches ? "smooth" : "auto" });
  function drawLog(el) {
    const c = comm(S.arg), log = $(".log", el);
    let last = "";
    log.innerHTML = c.messages.map(m => { const d = m.day !== last ? day(m.day) : ""; last = m.day; return d + message(m); }).join("") || `<p class="empty">${esc(c.name)} is ready. Say hello, or tap New to announce the first goal.</p>`;
    toEnd(log, false);
  }
  function drawOwners(el) {
    const c = comm(S.arg), with_ = [...new Set(c.messages.filter(m => m.goal).map(m => m.from))];
    $(".owners", el)?.remove();
    if (with_.length) $(".chat-top", el).insertAdjacentHTML("beforeend", `<div class="owners">${with_.map(id => `<button type="button" data-act="to-goal" data-m="${id}" aria-label="Show the goal from ${esc(D.people[id])}">${face(id)}</button>`).join("")}</div>`);
  }
  function post(id, from, text, extra = {}) {
    const c = comm(id);
    if (!c) return;
    const m = { id: ++uid, from, text, time: time(), day: "Today", ...extra }, newDay = c.messages.at(-1)?.day !== "Today";
    c.messages.push(m);
    if (showing("chat", id)) {
      const log = $(".log", now());
      $(".empty", log)?.remove();
      $(".wait", log)?.remove();
      log.insertAdjacentHTML("beforeend", (newDay ? day("Today") : "") + message(m));
      if (m.goal) drawOwners(now());
      toEnd(log);
    } else if (from !== "you") {
      S.alerts.unshift({ c: id, who: from, text: `wrote in ${c.name}` });
      S.unread = true;
      if (S.view === "home" && S.find === null) drawHome();
    }
  }
  function reply(id, who, text, wait = 900) {
    later(() => {
      if (showing("chat", id) && !$(".wait", now())) { const log = $(".log", now()); log.insertAdjacentHTML("beforeend", typing(first(who))); toEnd(log); }
      later(() => post(id, who, text), 1200);
    }, wait);
  }
  function someone(id, skip = 0) {
    const all = comm(id).members;
    return all.length ? all[(S.replies++ + skip) % all.length].id : null;
  }

  /* Goal form */
  function drawForm(el = now()) {
    const f = formOf(S.arg);
    $(".form", el).innerHTML = `<header><input data-set="form.name" value="${esc(f.name)}" placeholder="Goal Name" aria-label="Goal name" maxlength="40" autocomplete="off"><button type="button" class="ask" data-act="ask-ai">${ic("spark", "")}Ask Ai</button></header>
      <div class="inner"><ul class="points">${pointInputs(f.points, "form")}</ul>
      <div class="extras"></div><button class="cta">Announce</button></div>`;
    drawExtras(el);
    lightAsk(el);
  }
  const lightAsk = (el = now()) => $(".ask", el)?.classList.toggle("on", !!formOf(S.arg).name.trim());
  function drawExtras(el = now()) {
    const f = formOf(S.arg), box = $(".extras", el);
    if (!box) return;
    box.innerHTML = S.recording
      ? `<button type="button" class="rec" data-act="voice" aria-label="Stop recording">${ic("wave")}<span>Recording <span class="t">0:00</span>. Tap to stop</span></button>`
      : (f.voice ? `${player(f.voice, "form")}<button type="button" class="more" data-act="voice-remove">Remove</button>` : `<button type="button" data-act="voice">${ic("wave")}Add a voice note</button>`)
        + (f.points.length < 8 && !f.voice ? `<button type="button" class="more" data-act="add-point">Add checkpoint</button>` : "");
  }
  let recTimer;
  function stopRecording() {
    if (!S.recording) return 0;
    clearInterval(recTimer);
    const sec = Math.max(1, Math.round((Date.now() - S.recording) / 1000));
    S.recording = 0;
    return sec;
  }

  /* AI chat */
  function drawAi(el = now()) {
    const c = comm(S.arg), list = S.ai[c.id] || [], log = $(".log", el);
    log.innerHTML = list.map(m => aiMessage(m, c)).join("") || `<div class="empty">${ic("spark", "")}<p>Tell me your goal and how long you have. I'll break it into checkpoints.</p></div>`;
    drawChips(el);
    toEnd(log, false);
  }
  function drawChips(el = now()) {
    const c = comm(S.arg), list = S.ai[c.id] || [];
    $(".chips", el).innerHTML = (list.some(m => m.plan) ? D.followUps : topicChips(c)).map(t => `<button type="button" data-act="chip">${esc(t)}</button>`).join("");
  }
  function ask(id, text, options = {}) {
    const c = comm(id), list = S.ai[id] ||= [];
    const add = m => {
      list.push(m);
      if (!showing("aichat", id)) return;
      const log = $(".log", now());
      $(".empty", log)?.remove();
      $(".wait", log)?.remove();
      log.insertAdjacentHTML("beforeend", aiMessage(m, c) + (m.from === "you" ? typing("Ai") : ""));
      drawChips();
      const plan = log.lastElementChild;   /* a tall plan is read from its top */
      if (m.plan && plan.offsetHeight > log.clientHeight) log.scrollTo({ top: plan.offsetTop - log.offsetTop - 12, behavior: reduced.matches ? "auto" : "smooth" });
      else toEnd(log);
    };
    list.forEach(m => { m.editing = false; });
    add({ id: ++uid, from: "you", text });
    const last = options.title ? null : list.findLast(m => m.plan)?.plan;
    later(() => add({ id: ++uid, from: "ai", ...answer(text, last, { topic: c.topic, ...options }) }), 1300);
  }

  /* ---------- Sheets ---------- */
  let opener;
  function openSheet(name, html, under = false) {
    closeSheet(true);
    opener = document.activeElement;
    S.sheet = name;
    now().inert = true;
    views.insertAdjacentHTML("beforeend", `<div class="veil${under ? " under" : ""}" data-act="veil"><div class="sheet ${name}" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`);
    $(".sheet").focus({ preventScroll: true });
    track();
  }
  function closeSheet(quiet) {
    if (!S.sheet) return;
    S.sheet = null;
    $(".veil")?.remove();
    now().inert = false;
    if (!quiet) { opener?.isConnected && opener.focus({ preventScroll: true }); track(); }
  }
  const shut = `<button type="button" class="shut" data-act="shut" aria-label="Close">${ic("close")}</button>`;
  function createSheet() {
    S.draft = { name: "", about: "", color: 0, find: "", members: [] };
    openSheet("create", `<header><h2 class="med">New Community</h2>${shut}</header>
      <div class="about"><button type="button" class="logo" data-act="recolor" aria-label="Change the picture's color"></button><div><input data-set="draft.name" placeholder="Community name" aria-label="Community name" maxlength="32" autocomplete="off"><input data-set="draft.about" placeholder="Description" aria-label="Description" maxlength="60" autocomplete="off"></div></div>
      <h3>Add members</h3><input class="find" data-set="draft.find" placeholder="Search members" aria-label="Search members" autocomplete="off"><div class="pick"></div>
      <button type="button" class="cta" data-act="create-done">Create</button>`, true);
    drawDraft();
  }
  function drawDraft() {
    const d = S.draft, q = d.find.trim().toLowerCase(), pic = $(".create .logo");
    pic.style.setProperty("--c", COLORS[d.color]);
    pic.textContent = badge(d.name);
    const people = Object.keys(D.people).filter(id => id !== "you" && D.people[id].toLowerCase().includes(q));
    $(".pick").innerHTML = people.map(id => { const on = d.members.includes(id); return `<button type="button" data-act="pick" data-m="${id}" aria-pressed="${on}" aria-label="${esc(D.people[id])}"><span>${face(id)}<em>${ic(on ? "minus" : "plus")}</em></span><small>${esc(D.people[id])}</small></button>`; }).join("") || `<p>No one called “${esc(d.find.trim())}”.</p>`;
  }

  /* ---------- Taps ---------- */
  const fail = (input, text) => { toast(text); input?.classList.add("bad"); input?.setAttribute("aria-invalid", "true"); input?.focus(); };
  const acts = {
    skip: () => go("signup"), next: () => slideTo(S.slide + 1),
    "to-login": () => go("login", null, "fade"), "to-signup": () => go("signup", null, "fade"),
    enter: () => go("home"), home: () => { S.tab = "community"; go("home", null, "back"); },
    tab: b => { S.tab = b.dataset.tab; drawHome(); $(".list", now()).scrollTop = 0; },
    find: () => { S.find = ""; drawHome(); $(".top input").focus(); },
    "find-close": () => { S.find = null; drawHome(); $("[data-act=find]").focus(); },
    open: b => { S.find = null; go("chat", b.dataset.c); },
    "open-ai": b => { S.find = null; S.aiFrom = "list"; go("aichat", b.dataset.c); },
    "ai-back": () => { if (S.aiFrom === "form") return go("goal", S.arg, "back"); S.tab = "ai"; go("home", null, "back"); },
    shut: () => closeSheet(), veil: (b, e) => { if (e.target === b) closeSheet(); },

    create: createSheet,
    recolor: () => { S.draft.color = (S.draft.color + 1) % COLORS.length; drawDraft(); },
    pick: b => { const d = S.draft, id = b.dataset.m; d.members = d.members.includes(id) ? d.members.filter(x => x !== id) : [...d.members, id]; drawDraft(); $(`.pick [data-m=${id}]`).focus({ preventScroll: true }); },
    "create-done": () => {
      const d = S.draft, name = d.name.trim();
      if (!name) return fail($(".about input"), "Give your community a name.");
      if (!d.members.length) return toast("Add at least one person to keep you accountable.");
      const c = { id: "c" + ++uid, name, about: d.about.trim(), color: COLORS[d.color], active: true, members: d.members.map(id => ({ id })), messages: [] };
      S.communities.unshift(c);
      go("chat", c.id);
      toast(`${name} created`);
      reply(c.id, c.members[0].id, D.replies.welcome, 1200);
    },

    alerts: () => {
      openSheet("alerts", `<header><h2 class="med">Notifications</h2>${shut}</header><ul>${S.alerts.slice(0, 8).map(a => `<li><button type="button" data-act="open" data-c="${a.c}">${face(a.who)}<span><b>${esc(first(a.who))}</b> ${esc(a.text)}</span></button></li>`).join("")}</ul>`);
      S.unread = false;
      $(".top .dot")?.remove();
    },
    person: b => {
      const c = comm(b.dataset.c), m = c.members.find(x => x.id === b.dataset.m);
      openSheet("person", `${shut}${face(m.id)}<h2>${esc(D.people[m.id])}</h2><p>${m.ring ? `${esc(m.due)} is ${m.ring === "red" ? "overdue" : "due tomorrow"}` : `On track in ${esc(c.name)}`}</p>
        <button type="button" class="cta" data-act="${m.ring ? "remind" : "open"}" data-c="${c.id}" data-m="${m.id}">${m.ring ? "Send a reminder" : "Open the chat"}</button>`);
    },
    remind: b => {
      const { c: id, m: who } = b.dataset, m = comm(id).members.find(x => x.id === who), step = m.due;
      m.ring = null;
      closeSheet();
      drawHome();
      post(id, "you", `Hey ${first(who)}, how is ${step} going? You've got this.`);
      reply(id, who, D.replies.reminder.replace("{step}", step), 1500);
      toast(`Reminder sent to ${first(who)}`);
    },

    "new-goal": () => go("goal", S.arg, "fade"),
    "close-goal": () => go("chat", S.arg, "back"),
    "add-point": () => { formOf(S.arg).points.push(point()); drawForm(); const all = now().querySelectorAll(".pn"); all[all.length - 1].focus(); },
    unit: b => { const p = find(b.dataset.where).points[b.dataset.i]; p.unit = p.unit === "day" ? "week" : "day"; label(b, p); },
    voice: () => {
      if (S.recording) { formOf(S.arg).voice = stopRecording(); return drawExtras(); }
      S.recording = Date.now();
      drawExtras();
      recTimer = setInterval(() => {
        const sec = (Date.now() - S.recording) / 1000, t = $(".rec .t");
        if (t) t.textContent = clock(sec);
        if (sec >= 60) acts.voice();
      }, 250);
    },
    "voice-remove": () => { formOf(S.arg).voice = 0; drawExtras(); },
    "ask-ai": () => {
      const name = formOf(S.arg).name.trim();
      if (!name) return fail($(".goal header input"), "Name your goal first.");
      S.aiFrom = "form";
      go("aichat", S.arg);
      ask(S.arg, `How to break down this goal: ${name}`, { title: name });
    },
    "to-goal": b => { const m = comm(S.arg).messages.findLast(x => x.goal && x.from === b.dataset.m); $(`.msg[data-id="${m.id}"]`).scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "nearest" }); },
    tick: b => {
      const c = comm(S.arg), m = c.messages.find(x => x.id === +b.dataset.id), p = m.goal.points[b.dataset.i];
      p.done = !p.done;
      const card = b.closest(".goal"), i = b.dataset.i;
      card.outerHTML = goalCard(m);
      $(`.msg[data-id="${m.id}"] [data-i="${i}"]`).focus({ preventScroll: true });
      /* People react to a checkpoint once, not each time it is ticked and unticked */
      if (!p.done || p.seen) return;
      p.seen = true;
      const who = someone(c.id);
      if (who) reply(c.id, who, m.goal.points.every(x => x.done) ? D.replies.finished.replace("{goal}", () => m.goal.name) : D.replies.step[S.replies % 2].replace("{step}", () => p.name), 500);
    },
    play: b => play(b.closest(".player")),

    chip: b => ask(S.arg, b.textContent),
    speak: b => {
      if (b.classList.contains("on")) return;
      const id = S.arg, input = $(".write input", now());
      b.classList.add("on");
      input.placeholder = "Listening…";
      later(() => { b.classList.remove("on"); input.placeholder = "Message"; if (input.isConnected && !input.value) { input.value = topicChips(comm(id))[0]; input.focus(); } }, 1600);
    },
    edit: b => {
      const m = S.ai[S.arg].find(x => x.id === +b.dataset.id);
      m.editing = !m.editing;
      if (!m.editing) m.plan.points = m.plan.points.filter(p => p.name.trim() || p.desc.trim());
      b.closest(".plan").outerHTML = planCard(m, comm(S.arg));
      $(m.editing ? `.msg[data-id="${m.id}"] .plan input` : `.msg[data-id="${m.id}"] [data-act=edit]`).focus();
    },
    export: b => {
      const plan = S.ai[S.arg].find(x => x.id === +b.dataset.id).plan, f = formOf(S.arg);
      f.name = plan.title.trim() || f.name;
      f.points = plan.points.map(({ name, desc, n, unit }) => ({ name, desc, n, unit }));
      go("goal", S.arg);
      toast("Plan added. Announce it when you are ready.");
    }
  };

  /* ---------- Forms ---------- */
  const oops = (form, text, input) => { const e = $(".err", form); e.textContent = text; e.hidden = false; input?.focus(); };
  const submits = {
    signup: f => checkAccount(f) && go("otp"),
    login: f => checkAccount(f) && go("home"),
    otp: f => { const boxes = [...f.querySelectorAll(".otp input")], gap = boxes.find(b => !/^\d$/.test(b.value)); gap ? oops(f, "Enter all six digits.", gap) : go("home"); },
    send: f => {
      const input = $("input", f), text = input.value.trim(), id = S.arg;
      if (!text) return;
      input.value = "";
      post(id, "you", text);
      const who = someone(id);
      if (who) reply(id, who, D.replies.message[(S.replies - 1) % D.replies.message.length]);
    },
    ask: f => { const input = $("input", f), text = input.value.trim(); if (!text) return; input.value = ""; ask(S.arg, text); },
    announce: f => {
      const id = S.arg, g = formOf(id), name = g.name.trim(), points = g.points.filter(p => p.name.trim());
      if (!name) return fail($("header input", f), "Name your goal first.");
      if (!points.length) return fail($(".pn", f), "Add at least one checkpoint.");
      const voice = stopRecording() || g.voice;
      delete S.forms[id];
      comm(id).active = true;
      go("chat", id, "fade");
      post(id, "you", "", { goal: { name, voice, points: points.map(p => ({ ...p, name: p.name.trim(), desc: p.desc.trim(), n: p.n || 1 })) } });
      const fill = t => t.replace("{step}", () => points[0].name.trim()).replace("{goal}", () => name);
      const a = someone(id), b = comm(id).members.length > 1 ? someone(id) : null;
      if (a) reply(id, a, fill(D.replies.goal[0]), 1200);
      if (b) reply(id, b, fill(D.replies.goal[1]), 4200);
    }
  };
  function checkAccount(f) {
    const { name, email, pass } = f.elements;
    if (name && !name.value.trim()) return oops(f, "Enter your name.", name);
    if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) return oops(f, "Enter an email like alex@example.com.", email);
    if (!pass.value) return oops(f, "Enter a password. Anything works here.", pass);
    return true;
  }

  /* data-set="form.points.0.name" → the object that holds it */
  function find(where) {
    if (where === "form") return formOf(S.arg);
    if (where === "draft") return S.draft;
    const [, c, id] = where.split(":");
    return S.ai[c].find(m => m.id === +id).plan;
  }
  const label = (b, p) => { const text = plural(p.n, p.unit); b.textContent = text; b.setAttribute("aria-label", `${text}, switch between days and weeks`); };
  app.addEventListener("input", e => {
    const el = e.target, path = el.dataset.set;
    el.classList.remove("bad"); el.removeAttribute("aria-invalid");
    if (el.closest(".otp")) { el.value = el.value.replace(/\D/g, ""); if (el.value) el.nextElementSibling?.focus(); return; }
    if (!path) return;
    if (path === "find") { S.find = el.value; return drawList(); }
    const [where, ...keys] = path.split("."), key = keys.pop(), obj = keys.reduce((o, k) => o[k], find(where));
    if (key === "n") {
      el.value = el.value.replace(/\D/g, "");
      obj.n = Math.min(365, Math.max(1, Number(el.value) || 1));
      return label(el.parentElement.querySelector("button"), obj);
    }
    obj[key] = el.value;
    if (path === "form.name") lightAsk();
    if (where === "draft") drawDraft();
  });
  app.addEventListener("change", e => { if (/\.n$/.test(e.target.dataset.set || "")) e.target.value = Math.min(365, Math.max(1, Number(e.target.value) || 1)); });
  app.addEventListener("submit", e => { e.preventDefault(); submits[e.target.dataset.submit]?.(e.target); });

  app.addEventListener("click", e => {
    const b = e.target.closest("[data-act]");
    const before = document.activeElement;
    if (b) acts[b.dataset.act]?.(b, e);
    /* A tap anywhere but a field puts the keyboard away, unless the tap itself moved to another field */
    if (kbOpen && document.activeElement === before && !e.composedPath().includes(kb) && !e.target.closest("input,[data-submit=send],[data-submit=ask]")) before?.blur?.();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && S.sheet) closeSheet();
    else if (e.key === "Escape" && S.find !== null && S.view === "home") acts["find-close"]();
    /* Enter in the goal form moves on to the next field: announcing is a deliberate tap */
    else if (e.key === "Enter" && e.target.matches?.("#app .form input, #app .create input, #app .plan input")) { e.preventDefault(); nextField(e.target); }
    else if (e.key === "Backspace" && e.target.matches?.(".otp input") && !e.target.value) e.target.previousElementSibling?.focus();
  });
  function nextField(el) {
    const all = [...el.closest(".form,.create,.plan").querySelectorAll("input")], next = all[all.indexOf(el) + 1];
    next ? next.focus() : el.blur();
  }

  /* ---------- Voice notes (simulated: the bars and the time move, there is no sound) ---------- */
  let playing;
  function play(box) {
    const same = playing?.box === box;
    if (playing) { clearInterval(playing.timer); paint(playing.box, 0, false); playing = null; }
    if (same) return;
    const sec = +box.dataset.sec, from = Date.now();
    paint(box, 0, true);
    playing = { box, timer: setInterval(() => {
      const t = (Date.now() - from) / 1000;
      if (t >= sec || !box.isConnected) { clearInterval(playing.timer); playing = null; paint(box, 0, false); }
      else paint(box, t, true);
    }, 100) };
  }
  function paint(box, t, on) {
    const sec = +box.dataset.sec, bars = box.querySelectorAll(".wave i"), b = $("button", box);
    bars.forEach((bar, i) => bar.classList.toggle("on", on && i / bars.length < t / sec));
    $(".t", box).textContent = clock(on ? t : sec);
    $("use", b).setAttribute("href", on ? "#i-pause" : "#i-play");
    b.setAttribute("aria-label", on ? "Stop voice note" : `Play voice note, ${sec} seconds`);
  }

  let toastTimer;
  function toast(text) {
    toastBox.textContent = text;
    toastBox.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBox.classList.remove("on"), 2600);
  }

  /* ---------- On-screen keyboard ---------- */
  const mouse = matchMedia("(hover:hover) and (pointer:fine) and (min-width:821px)");
  let kbOpen = false, numbers = false, shift = false;
  const isField = el => el?.matches?.("#app input");
  function drawKb() {
    const key = k => `<button type="button" tabindex="-1" data-key="${esc(k)}">${esc(k)}</button>`;
    const rows = numbers ? ["1234567890", "-/:;()&@\"", ".,?!'+="] : ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
    kb.innerHTML = `<div>${[...rows[0]].map(key).join("")}</div><div>${[...rows[1]].map(key).join("")}</div>
      <div><button type="button" tabindex="-1" class="side gap-r${shift ? " lock" : ""}" data-key="shift">${ic("shift")}</button>${[...rows[2]].map(key).join("")}<button type="button" tabindex="-1" class="side gray gap-l" data-key="erase">${ic("erase")}</button></div>
      <div><button type="button" tabindex="-1" class="wide gray" data-key="mode">${numbers ? "ABC" : "123"}</button><button type="button" tabindex="-1" class="space" data-key=" ">space</button><button type="button" tabindex="-1" class="wide gray" data-key="go">Go</button></div>`;
  }
  function showKb(on) {
    if (on === kbOpen) return;
    kbOpen = on;
    kb.hidden = !on;
    app.classList.toggle("kbd", on);
    now()?.classList.toggle("kbd", on);
    const log = $(".log", now());
    if (log) toEnd(log, false);
  }
  app.addEventListener("focusin", e => {
    if (!isField(e.target) || !mouse.matches) return;
    numbers = e.target.inputMode === "numeric";
    shift = !e.target.value && e.target.type !== "password" && e.target.inputMode !== "email";
    drawKb();
    showKb(true);
    e.target.scrollIntoView({ block: "nearest" });
  });
  app.addEventListener("focusout", () => setTimeout(() => { if (!isField(document.activeElement)) showKb(false); }));
  /* Keep the field focused while something else is pressed, so the layout doesn't move before the click lands */
  app.addEventListener("mousedown", e => { if (kbOpen && !e.target.closest("input")) e.preventDefault(); });
  /* Keys answer on press, not on release, so fast typing never drops a letter */
  kb.addEventListener("pointerdown", e => {
    const k = e.target.closest("[data-key]")?.dataset.key, el = document.activeElement;
    if (!k || !isField(el)) return;
    if (k === "mode") { numbers = !numbers; return drawKb(); }
    if (k === "shift") { shift = !shift; return drawKb(); }
    if (k === "go") {
      if (el.closest(".form,.create,.plan")) return nextField(el);
      return el.form ? el.form.requestSubmit() : el.blur();
    }
    let from = el.selectionStart, to = el.selectionEnd, text = k === "erase" ? "" : shift ? k : k.toLowerCase();
    if (k === "erase" && from === to) from = Math.max(0, from - 1);
    if (text && el.maxLength > 0 && el.value.length - (to - from) >= el.maxLength) return;
    el.setRangeText(text, from, to, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    if (shift && k !== "erase") { shift = false; drawKb(); }
  });

  /* ---------- Beside the phone ---------- */
  const theme = document.getElementById("theme"), hint = document.querySelector(".hint");
  const STEP = { splash: "onboarding", intro: "onboarding", signup: "signup", login: "signup", otp: "signup", home: "home", chat: "chat", goal: "goal", aichat: "ask-ai" };
  function track() {
    const at = S.sheet === "create" ? "new-community" : STEP[S.view];
    document.querySelectorAll(".steps a").forEach(a => a.hash === "#" + at ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current"));
    if (hint.textContent !== HINTS[at]) hint.textContent = HINTS[at];
  }
  const jumps = {
    onboarding: () => { S.slide = 0; go("intro", null, "fade"); },
    signup: () => go("signup", null, "fade"),
    home: () => { S.tab = "community"; S.find = null; go("home", null, "fade"); },
    "new-community": () => { jumps.home(); createSheet(); },
    chat: () => go("chat", "uiux", "fade"),
    goal: () => go("goal", S.view === "chat" || S.view === "aichat" ? S.arg : "uiux", "fade"),
    "ask-ai": () => { S.aiFrom = "list"; go("aichat", S.view === "chat" || S.view === "goal" ? S.arg : "uiux", "fade"); }
  };
  document.querySelector(".steps").addEventListener("click", e => {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    jumps[a.hash.slice(1)]();
  });
  theme.addEventListener("click", () => theme.setAttribute("aria-pressed", app.classList.toggle("dark")));
  document.getElementById("restart").addEventListener("click", () => { closeSheet(true); stopRecording(); reset(); go("splash", null, "fade"); });

  /* Fit the phone to the window, and the app to what the real keyboard leaves on phones */
  const phone = document.querySelector(".phone"), narrow = matchMedia("(max-width:820px)");
  function fit() {
    phone.style.zoom = narrow.matches ? "" : Math.max(.5, Math.min(1, (innerHeight - 32) / 874));
    if (narrow.matches && window.visualViewport) document.documentElement.style.setProperty("--vh", visualViewport.height + "px");
    else document.documentElement.style.removeProperty("--vh");
  }
  addEventListener("resize", fit);
  window.visualViewport?.addEventListener("resize", fit);
  const tick = () => { $(".clock").textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""); };
  setInterval(tick, 10000);

  fit();
  tick();
  reset();
  const start = jumps[location.hash.slice(1)];   /* index.html#chat opens on that screen */
  start ? start() : go("splash", null, "fade");
  addEventListener("hashchange", () => jumps[location.hash.slice(1)]?.());
})();
