"use strict";

/* ═════════════════════════════ The app ═════════════════════════════
   State, panels and events. Each part of the page is drawn by one function from the state below. */

(() => {
  const L = Logic, $ = id => document.getElementById(id);
  const esc = text => String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bodies = { female: Surface.create(BODY_DATA, "female"), male: Surface.create(BODY_DATA, "male") };

  /* ───────────── State ───────────── */

  const KEY = "pinpoint-demo-1";
  const state = { patients: [], patient: "", visit: "", mark: null, tab: "pain", search: "", picking: false, talk: -1, people: false };
  const usable = list => Array.isArray(list) && list.length && list.every(p => p.id && p.name && bodies[p.body] && Array.isArray(p.visits) && p.visits.length
    && p.visits.every(v => /^\d{4}-\d\d-\d\d$/.test(v.date) && Array.isArray(v.marks) && v.marks.every(m => bodies[p.body].valid(m.at) && (!m.spread || bodies[p.body].valid(m.spread)))));
  function restore() {
    try {
      const kept = JSON.parse(sessionStorage.getItem(KEY));
      if (kept?.day === L.day() && usable(kept.patients)) return kept.patients;
    } catch { /* nothing kept, or not allowed to look */ }
    return Data.samples(bodies);
  }
  /* Kept for this tab only: closing it forgets everything */
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ day: L.day(), patients: state.patients })); } catch { /* the demo works without it */ } };

  const patient = () => state.patients.find(p => p.id === state.patient);
  const visit = () => patient().visits.find(v => v.id === state.visit);
  const mark = () => visit().marks.find(m => m.id === state.mark);
  const editable = () => L.isOpen(patient(), visit());
  const nameOf = (place, body) => L.placeName(L.locate(place, body.joints));
  const where = (p, ref) => nameOf(bodies[p.body].at(ref), bodies[p.body]);
  const wherePlain = (p, ref) => { const b = bodies[p.body]; return L.shortName(L.locate(b.at(ref), b.joints)); };

  /* ───────────── Small helpers ───────────── */

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const short = d => { const [, m, n] = d.split("-").map(Number); return `${n} ${MONTHS[m - 1]}`; };
  const long = d => { const [y, m, n] = d.split("-").map(Number); return `${n} ${LONG[m - 1]} ${y}`; };
  const dayName = d => d === L.day() ? "Today" : short(d);
  const lv = level => `lv-${level ?? "x"}`;
  const icon = path => `<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="${path}"/></svg>`;
  const I = {
    plus: icon("M10 4v12M4 10h12"), minus: icon("M4 10h12"), close: icon("M5 5l10 10M15 5L5 15"), back: icon("M12 4l-6 6 6 6"), next: icon("M8 4l6 6-6 6"),
    lock: icon("M5.500 9h9v7h-9zM7.500 9V6.500a2.500 2.500 0 0 1 5 0V9"), print: icon("M6 7V3.500h8V7M6 14H3.500V7h13v7H14M6 11.500h8v5H6z"), people: icon("M3 5h14M3 10h14M3 15h14"),
    down: icon("M10 4v11M5.500 10.500L10 15l4.500-4.500"), up: icon("M10 16V5M5.500 9.500L10 5l4.500 4.500"), show: icon("M3 4.500h14v9H3zM7 17h6M10 13.500V17")
  };
  let toastTimer, undo = null;
  function toast(text, action) {
    undo = action || null;
    $("toast").innerHTML = `<span>${esc(text)}</span>${action ? `<button type="button" data-act="undo">Undo</button>` : ""}`;
    $("toast").classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $("toast").classList.remove("on"); undo = null; }, action ? 7000 : 3500);
  }

  /* ───────────── Patients ───────────── */

  function drawPeople() {
    const q = state.search.trim().toLowerCase();
    const list = state.patients.filter(p => !q || (p.name + " " + p.reason).toLowerCase().includes(q));
    $("people").innerHTML = `
      <div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><circle class="dot" cx="16" cy="16" r="5"/></svg><b>Pinpoint</b>
        <button type="button" class="icon only-small" data-act="people" aria-label="Close the patient list">${I.close}</button></div>
      <label class="search"><span class="sr">Search patients</span><input id="search" type="search" placeholder="Search patients" value="${esc(state.search)}" autocomplete="off"></label>
      <ul class="list" id="list">${listOf(list)}</ul>
      <button type="button" class="btn wide" data-act="new">${I.plus}New patient</button>
      <p class="demo-note">Everyone here is made up. Please don’t enter real patient details. <button type="button" class="link" data-act="reset">Reset the demo</button></p>`;
  }
  const listOf = list => list.map(p => {
    const v = L.lastVisit(p), most = L.worst(v);
    return `<li><button type="button" class="person" data-act="patient" data-id="${esc(p.id)}"${p.id === state.patient ? ` aria-current="true"` : ""}>
      <span><b>${esc(p.name)}</b><small>${esc(p.reason || "No reason noted")}</small></span>
      ${v.marks.length && most != null ? `<span class="num ${lv(most)}" title="Strongest pain at the last visit">${most}</span>` : `<span class="num none" title="No marks yet">–</span>`}</button></li>`;
  }).join("") || `<li class="none-found">No patients match “${esc(state.search)}”.</li>`;

  /* ───────────── Top of the stage: who, and which visit ───────────── */

  function drawWho() {
    const p = patient(), open = L.lastVisit(p).date === L.day();
    $("who").innerHTML = `
      <button type="button" class="icon only-small" data-act="people" aria-label="Open the patient list">${I.people}</button>
      <div class="who-name"><h1>${esc(p.name)}</h1><p>${L.age(p)} years${p.reason ? ` · ${esc(p.reason)}` : ""} · <button type="button" class="link" data-act="edit">Edit</button></p></div>
      <nav class="visits" aria-label="Visits">${p.visits.map(v => `<button type="button" data-act="visit" data-id="${esc(v.id)}" aria-pressed="${v.id === state.visit}">${dayName(v.date)}</button>`).join("")}
        ${open ? "" : `<button type="button" class="start" data-act="start">${I.plus}Today’s visit</button>`}</nav>`;
  }

  function drawTools(on = "") {
    const flat = stage?.flat;
    $("tools").innerHTML = `
      <div class="seg" role="group" aria-label="Turn the body">${[["front", "Front"], ["back", "Back"], ["left", "Left"], ["right", "Right"]].map(([id, name]) => `<button type="button" data-act="view" data-id="${id}" aria-pressed="${on === id}"${flat ? " disabled" : ""}${id === "left" || id === "right" ? ` aria-label="Patient’s ${id} side"` : ""}>${name}</button>`).join("")}</div>
      <div class="seg" role="group" aria-label="Kind of chart"><button type="button" data-act="solid" aria-pressed="${!flat}">3D</button><button type="button" data-act="flat" aria-pressed="${!!flat}">Flat</button></div>
      <div class="seg zoom" role="group" aria-label="Zoom"><button type="button" data-act="out" aria-label="Zoom out"${flat ? " disabled" : ""}>${I.minus}</button><button type="button" data-act="in" aria-label="Zoom in"${flat ? " disabled" : ""}>${I.plus}</button></div>`;
  }

  function drawHint() {
    const touch = matchMedia("(pointer: coarse)").matches, click = touch ? "Tap" : "Click";
    $("hint").textContent = state.talk >= 0 ? "" : state.picking ? `${click} where the pain spreads to` : !editable() ? "" : !visit().marks.length ? `${click} the place that hurts. Drag to turn the body.` : "";
    $("hint").classList.toggle("on", !!$("hint").textContent);
    $("stage").classList.toggle("picking", state.picking);
  }

  /* ───────────── The visit panel ───────────── */

  const summary = m => {
    const was = L.before(patient(), visit(), m.id), change = L.change(was?.level, m.level);
    return `${m.level == null ? `Not rated yet${was ? `, was ${was.level}` : ""}` : `${L.levelWord(m.level)}, ${m.level} of 10`}${change ? ` · ${change}` : ""}`;
  };

  function drawPanel() {
    const p = patient(), v = visit(), can = editable(), rated = v.marks.length > 0;
    const names = Data.keys().map(k => where(p, Data.find(bodies[p.body], k)));
    const scroll = $("panel").querySelector(".marks")?.scrollTop ?? 0;
    $("panel").innerHTML = `
      <header><h2>${v.date === L.day() ? "Today’s visit" : `Visit on ${short(v.date)}`}</h2>
        ${can ? "" : `<p class="closed">${I.lock}Closed. Its marks can’t be changed.</p>`}</header>
      ${can ? `<label class="add"><span class="sr">Add a mark by name</span><input id="add" list="places" placeholder="Add by name, e.g. left knee" autocomplete="off"></label>
        <datalist id="places">${[...new Set(names)].sort().map(n => `<option value="${esc(n)}">`).join("")}</datalist>` : ""}
      ${rated ? `<div class="marks"><ol>${v.marks.map(markItem).join("")}</ol>${gone(p, v)}</div>`
        : `<div class="empty"><h3>No marks ${can ? "yet" : "at this visit"}</h3>${can ? `<p>Ask where it hurts, then pick that place on the body. Or type its name above.</p>` : ""}</div>`}
      <footer>
        <button type="button" class="btn main" data-act="talk"${rated ? "" : " disabled"}>${I.show}Show the patient</button>
        <button type="button" class="btn" data-act="sheet"${rated ? "" : " disabled"}>${I.print}Summary</button>
      </footer>`;
    const marks = $("panel").querySelector(".marks");
    if (marks) marks.scrollTop = scroll;
  }

  /* Pain that was there last time and isn't any more is progress: say so */
  function gone(p, v) {
    const last = p.visits[p.visits.indexOf(v) - 1], list = (last?.marks || []).filter(m => m.level && !v.marks.some(n => n.id === m.id));
    return list.length ? `<p class="gone"><b>Gone since ${dayName(last.date)}</b>${list.map(m => `${esc(where(p, m.at))}, was ${m.level}`).join("<br>")}</p>` : "";
  }

  function markItem(m, i) {
    const on = m.id === state.mark;
    return `<li class="mark${on ? " on" : ""}" data-id="${esc(m.id)}">
      <button type="button" class="mark-head" data-act="mark" data-id="${esc(m.id)}" aria-expanded="${on}"><span class="num ${lv(m.level)}">${i + 1}</span><span><b>${esc(where(patient(), m.at))}</b><small>${esc(summary(m))}</small></span></button>
      ${on ? editor(m) : ""}</li>`;
  }

  function editor(m) {
    const off = editable() ? "" : " disabled", pain = state.tab === "pain";
    const past = L.history(patient(), visit(), m.id);
    const finding = Data.FINDINGS.find(f => f.name === m.finding);
    const field = (name, label, rows, hint = "") => `<label class="field"><span>${label}</span><textarea name="${name}" rows="${rows}" maxlength="400"${hint ? ` placeholder="${hint}"` : ""}>${esc(m[name])}</textarea></label>`;
    return `<div class="edit">
      <div class="tabs" role="group" aria-label="Part of the mark"><button type="button" data-act="tab" data-id="pain" aria-pressed="${pain}">The pain</button><button type="button" data-act="tab" data-id="explain" aria-pressed="${!pain}">The explanation</button></div>
      <fieldset${off}><legend class="sr">${pain ? "The pain" : "The explanation"}</legend>
      ${pain ? `
        <div class="field"><span id="l-level">Pain now <output id="level-word">${L.levelWord(m.level)}</output></span>
          <div class="scale" role="radiogroup" aria-labelledby="l-level">${L.RAMP.map((_, n) => `<label class="lv-${n}"><input type="radio" name="level" value="${n}"${m.level === n ? " checked" : ""}><span>${n}</span></label>`).join("")}</div>
          ${past.length > 1 ? `<p class="past">${past.map(h => `<span><i class="num ${lv(h.level)}">${h.level}</i>${dayName(h.date)}</span>`).join(I.next)}</p>` : ""}</div>
        <div class="field" role="group" aria-labelledby="l-feels"><span id="l-feels">Feels like</span>
          <div class="chips">${Data.FEELS.map(f => `<label><input type="checkbox" name="feels" value="${f.name}"${m.feels.includes(f.name) ? " checked" : ""}><span><i class="draw ${f.draw}"></i>${f.name}</span></label>`).join("")}</div></div>
        <div class="field" role="radiogroup" aria-labelledby="l-depth"><span id="l-depth">How deep</span>
          <div class="chips four">${Data.DEPTHS.map(d => `<label><input type="radio" name="depth" value="${d.id}"${m.depth === d.id ? " checked" : ""}><span>${d.name}</span></label>`).join("")}</div></div>
        <label class="field"><span>Size <output id="size-word">${Math.round(m.size * 200)} cm across</output></span><input type="range" name="size" min="0.012" max="0.09" step="0.002" value="${m.size}"></label>
        <div class="field"><span>Spreads to</span>${m.spread ? `<p class="spread"><b>${esc(where(patient(), m.spread))}</b><button type="button" class="link" data-act="unspread">Remove</button></p>`
          : `<button type="button" class="btn small" data-act="spread" aria-pressed="${state.picking}">${state.picking ? "Cancel" : "Pick on the body"}</button>`}</div>
        ${field("story", "What happened", 2, "In the patient’s words")}`
      : `
        <label class="field"><span>What it is</span><select name="finding"><option value="">Choose a finding</option>${Data.FINDINGS.map(f => `<option${f.name === m.finding ? " selected" : ""} value="${esc(f.name)}">${esc(f.name)} (${esc(f.term.toLowerCase())})</option>`).join("")}</select></label>
        ${field("explain", "In plain words", 4, "How you would say it out loud")}
        ${field("next", "What we do next", 2)}
        <div class="private">${field("note", `${I.lock}Private note`, 3)}<p>Never shown to the patient or printed.</p></div>`}
      </fieldset>
      ${editable() ? `<button type="button" class="link danger" data-act="delete">Remove this mark</button>` : ""}
    </div>`;
  }

  /* ───────────── The patient's view ───────────── */

  function drawTalk(first) {
    const p = patient(), v = visit(), m = v.marks[state.talk], t = L.forPatient(m, where(p, m.at), L.before(p, v, m.id), m.spread && wherePlain(p, m.spread));
    const last = state.talk === v.marks.length - 1;
    const part = (title, text, lead = "") => text || lead ? `<div class="say"><h3>${title}</h3>${lead ? `<p class="lead">${esc(lead)}</p>` : ""}${text ? `<p>${esc(text)}</p>` : ""}</div>` : "";
    $("talk").innerHTML = `
      <div class="talk-top"><p>${v.marks.length > 1 ? `${state.talk + 1} of ${v.marks.length}` : ""}</p><button type="button" class="btn" data-act="done">Done</button></div>
      <div class="talk-body" tabindex="-1">
        <h2>${esc(t.where)}</h2>
        ${t.level == null ? "" : `<div class="meter"><p><span class="num ${lv(t.level)}">${t.level}</span><span><b>${L.levelWord(t.level)}${t.level ? " pain" : ""}</b>${t.change ? `<small class="${t.was > t.level ? "better" : ""}">${t.was > t.level ? I.down : t.was < t.level ? I.up : ""}${esc(t.change)}${t.was === t.level ? "" : " last time"}</small>` : `<small>out of 10</small>`}</span></p>
          <ol aria-hidden="true">${L.RAMP.slice(1).map((_, i) => `<li class="${i < t.level ? lv(t.level) : ""}${t.was === i + 1 ? " was" : ""}"></li>`).join("")}</ol></div>`}
        ${part("How it feels", t.feel)}${part("What happened", t.story)}${part("What it is", t.explain, t.finding)}${part("What we do next", t.next)}
      </div>
      <div class="talk-foot">${state.talk ? `<button type="button" class="btn big" data-act="talk-back">${I.back}Back</button>` : ""}
        <button type="button" class="btn big main" data-act="${last ? "done" : "talk-next"}">${last ? "Finish" : `Next${I.next}`}</button></div>`;
    if (first !== false) $("talk").querySelector(".talk-body").focus({ preventScroll: true });
  }
  /* How many metres of body to show: more if the pain spreads far, so that both ends are in the picture */
  function around(m, least) {
    if (!m.spread) return least;
    const body = bodies[patient().body], a = body.at(m.at).point, b = body.at(m.spread).point;
    return Math.max(least, 2 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  function talk(at) {
    const on = at >= 0;
    state.talk = at; state.picking = false;
    if (stage.flat) { stage.setFlat(false); drawTools(); }
    if (on) state.mark = visit().marks[at].id;
    $("app").classList.toggle("talking", on);
    /* The other patients' names leave the page, not just the screen */
    $("people").hidden = $("panel").hidden = on; $("talk").hidden = !on;
    if (on) { $("people").innerHTML = ""; $("panel").innerHTML = ""; $("who").innerHTML = ""; drawTalk(); } else { $("talk").innerHTML = ""; drawPeople(); drawWho(); drawPanel(); }
    drawHint(); layout(); show();
    if (on) stage.focus(mark().at, { wide: around(mark(), .8) }); else { face(); $("panel").querySelector("[data-act=talk]")?.focus(); }
  }

  /* ───────────── The printed summary ───────────── */

  function sheet() {
    const p = patient(), v = visit(), list = v.marks.map(m => ({ ...m }));
    const picture = back => stage.snapshot({ of: p.body, back, list, w: 520, h: 940 });
    const front = picture(false), back = picture(true);
    open(`<div class="sheet"><header><div><h2>${esc(p.name)}</h2><p>Visit on ${long(v.date)}</p></div><p class="sheet-brand">Pinpoint</p></header>
      <div class="sheet-main"><div class="charts"><figure><img src="${front}" alt="Front of the body with numbered marks"><figcaption><span>Right</span>Front<span>Left</span></figcaption></figure><figure><img src="${back}" alt="Back of the body with numbered marks"><figcaption><span>Left</span>Back<span>Right</span></figcaption></figure></div>
      <ol>${v.marks.map((m, i) => { const t = L.forPatient(m, where(p, m.at), L.before(p, v, m.id), m.spread && wherePlain(p, m.spread));
        return `<li><h3><span class="num ink">${i + 1}</span>${esc(t.where)}</h3><p>${t.level == null ? "" : `<b>${t.level} of 10${t.change ? `, ${esc(t.change.toLowerCase())}` : ""}.</b> `}${esc(t.feel)}</p>
          ${t.finding || t.explain ? `<p>${t.finding ? `<b>${esc(t.finding)}.</b> ` : ""}${esc(t.explain)}</p>` : ""}${t.next ? `<p><b>Next:</b> ${esc(t.next)}</p>` : ""}</li>`; }).join("")}</ol></div>
      <p class="sheet-foot">Demo with made-up data. Not medical advice.</p></div>
      <div class="dialog-foot"><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn main" data-act="print">${I.print}Print</button></div>`, "wide", `Summary for ${p.name}`);
  }

  /* ───────────── Dialogs ───────────── */

  function open(html, kind = "", label = "") {
    const d = $("dialog");
    d.className = "dialog " + kind; d.innerHTML = html;
    label ? d.setAttribute("aria-label", label) : d.removeAttribute("aria-label");
    d.showModal();
  }
  let thumbs;
  function patientForm(p) {
    thumbs ??= { female: stage.snapshot({ of: "female", solid: true, w: 260, h: 420 }), male: stage.snapshot({ of: "male", solid: true, w: 260, h: 420 }) };
    open(`<form method="dialog" id="form" novalidate data-id="${esc(p?.id || "")}">
      <h2>${p ? "Edit details" : "New patient"}</h2>
      <label class="field"><span>Name</span><input name="name" value="${esc(p?.name)}" autocomplete="off" maxlength="60"><em data-for="name"></em></label>
      <label class="field"><span>Year of birth</span><input name="born" value="${esc(p?.born)}" inputmode="numeric" maxlength="4" autocomplete="off"><em data-for="born"></em></label>
      <div class="field" role="radiogroup" aria-labelledby="l-body"><span id="l-body">Body to mark on</span>
        <div class="pick-body">${["female", "male"].map(b => `<label><input type="radio" name="body" value="${b}"${p?.body === b ? " checked" : ""}><span><img src="${thumbs[b]}" alt="">${b === "female" ? "Female" : "Male"}</span></label>`).join("")}</div><em data-for="body"></em></div>
      <label class="field"><span>Reason for the visit</span><input name="reason" value="${esc(p?.reason)}" maxlength="120" autocomplete="off"></label>
      <div class="dialog-foot"><button type="button" class="btn" data-act="close">Cancel</button><button type="submit" class="btn main">${p ? "Save" : "Add patient"}</button></div></form>`, "", p ? "Edit details" : "New patient");
  }
  function submit(form) {
    const result = L.checkPatient(Object.fromEntries(new FormData(form)));
    form.querySelectorAll("[data-for]").forEach(e => {
      e.textContent = result.errors?.[e.dataset.for] || "";
      form.querySelectorAll(`[name=${e.dataset.for}]`).forEach(i => i.setAttribute("aria-invalid", !!e.textContent));
    });
    if (result.errors) { form.querySelector("[aria-invalid=true]")?.focus(); return; }
    const old = state.patients.find(p => p.id === form.dataset.id);
    if (old) Object.assign(old, result.patient);
    else state.patients.unshift({ id: L.id("p"), ...result.patient, visits: [{ id: L.id("v"), date: L.day(), marks: [] }] });
    $("dialog").close();
    old ? all() : choose(state.patients[0].id);
    save();
  }

  /* ───────────── Stage ───────────── */

  const firstDraw = m => Data.FEELS.find(f => f.name === m.feels[0])?.draw || "solid";
  let stage;
  try {
    stage = Stage.create({
      host: $("stage"), canvas: $("body"), pins: $("pins"), tip: $("tip"), bodies, draws: firstDraw,
      tags: { left: $("tag-left"), right: $("tag-right"), left2: $("tag-left2"), right2: $("tag-right2") },
      nameOf, onView: name => drawTools(name),
      onPlace(ref) {
        if (state.picking) { mark().spread = ref; state.picking = false; }
        else addMark(ref);
        changed();
      },
      onSelect(id) {
        if (state.talk >= 0) { const at = visit().marks.findIndex(m => m.id === id); if (at >= 0) { talk(at); } return; }
        if (state.picking) return;
        state.mark = id; drawPanel(); show(); scrollToMark();
      },
      onMove(id, ref) { visit().marks.find(m => m.id === id).at = ref; state.mark = id; changed(); }
    });
  } catch (error) {
    console.error(error);
    $("stage").innerHTML = `<p class="no-3d">The 3D body can’t be shown: this browser has WebGL turned off.</p>`;
    return;
  }

  function addMark(ref) {
    if (visit().marks.length >= 10) { toast("Ten marks is the most one visit can hold."); return; }
    const m = L.newMark(ref);
    visit().marks.push(m);
    state.mark = m.id; state.tab = "pain";
  }
  function show() {
    const p = patient(), v = visit();
    stage.setBody(p.body);
    stage.show({ marks: v.marks.map(m => ({ ...m, name: where(p, m.at) })), selected: state.mark, editable: editable() && state.talk < 0 });
  }
  const small = matchMedia("(max-width: 820px)");
  const layout = () => stage.setInset(state.talk >= 0 ? { top: 24, bottom: 84 } : small.matches ? { top: 62, bottom: 62 } : { top: 92, bottom: 88 });
  const scrollToMark = () => $("panel").querySelector(".mark.on")?.scrollIntoView({ block: "nearest" });
  function all() { drawPeople(); drawWho(); drawPanel(); drawHint(); show(); }
  function changed() { save(); drawPanel(); drawHint(); show(); refreshList(); scrollToMark(); }
  const refreshList = () => { const q = state.search.trim().toLowerCase(); $("list").innerHTML = listOf(state.patients.filter(p => !q || (p.name + " " + p.reason).toLowerCase().includes(q))); };

  function choose(id, visitId) {
    const p = state.patients.find(p => p.id === id) || state.patients[0], v = p.visits.find(v => v.id === visitId) || L.lastVisit(p);
    Object.assign(state, { patient: p.id, visit: v.id, mark: null, picking: false, tab: "pain", people: false });
    $("app").classList.remove("people-open");
    all();
  }

  /* The whole body, from the side where it hurts most */
  function face(quick) {
    const m = [...visit().marks].sort((a, b) => (b.level ?? 0) - (a.level ?? 0))[0];
    stage.view(m && bodies[patient().body].at(m.at).normal[2] < -.1 ? "back" : "front", { turn: .3, quick });
  }

  /* ───────────── Events ───────────── */

  const act = {
    patient: el => { choose(el.dataset.id); face(); },
    visit: el => { const keep = state.mark; choose(state.patient, el.dataset.id); if (visit().marks.some(m => m.id === keep)) { state.mark = keep; drawPanel(); show(); } $("who").querySelector("[aria-pressed=true]")?.focus(); },
    start: () => { const v = L.startVisit(patient()); save(); choose(state.patient, v.id); if (v.marks.length) toast("Marks carried over from the last visit. Ask about each one again."); },
    mark: el => { state.mark = state.mark === el.dataset.id ? null : el.dataset.id; state.picking = false; drawPanel(); drawHint(); show(); if (mark()) stage.focus(mark().at, { wide: around(mark(), 1) }); $("panel").querySelector(`.mark-head[data-id="${el.dataset.id}"]`)?.focus(); },
    tab: el => { state.tab = el.dataset.id; state.picking = false; drawPanel(); drawHint(); $("panel").querySelector(".tabs [aria-pressed=true]")?.focus(); },
    spread: () => { state.picking = !state.picking; drawPanel(); drawHint(); $("panel").querySelector("[data-act=spread]")?.focus(); },
    unspread: () => { mark().spread = null; changed(); },
    delete: () => {
      const v = visit(), at = v.marks.indexOf(mark()), [gone] = v.marks.splice(at, 1);
      state.mark = null; changed();
      toast("Mark removed.", () => { v.marks.splice(at, 0, gone); if (visit() === v) state.mark = gone.id; changed(); });
    },
    undo: () => { const u = undo; $("toast").classList.remove("on"); undo = null; u?.(); },
    view: el => stage.view(el.dataset.id), in: () => stage.zoom(.72), out: () => stage.zoom(1.38),
    flat: () => { stage.setFlat(true); drawTools(); }, solid: () => { stage.setFlat(false); drawTools(); face(); },
    talk: () => { if (visit().marks.length) talk(Math.max(0, visit().marks.findIndex(m => m.id === state.mark))); }, done: () => talk(-1),
    "talk-next": () => talk(Math.min(visit().marks.length - 1, state.talk + 1)), "talk-back": () => talk(Math.max(0, state.talk - 1)),
    sheet, print: () => print(), close: () => $("dialog").close(),
    new: () => patientForm(), edit: () => patientForm(patient()),
    reset: () => { state.patients = Data.samples(bodies); state.search = ""; save(); choose(state.patients[0].id); face(); toast("The demo is back to its sample patients."); },
    people: () => { $("app").classList.toggle("people-open"); }
  };
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]");
    if (el && !el.disabled) act[el.dataset.act]?.(el);
    else if (e.target === $("dialog")) $("dialog").close();
    else if (!e.target.closest(".people") && !e.target.closest("[data-act]")) $("app").classList.remove("people-open");
  });
  document.addEventListener("submit", e => { e.preventDefault(); submit(e.target); });
  document.addEventListener("keydown", e => {
    if ($("dialog").open) return;
    if (e.key === "Escape") { if (state.picking) { state.picking = false; drawPanel(); drawHint(); } else if (state.talk >= 0) talk(-1); else $("app").classList.remove("people-open"); }
    if (state.talk >= 0 && e.key === "ArrowRight" && state.talk < visit().marks.length - 1) talk(state.talk + 1);
    if (state.talk >= 0 && e.key === "ArrowLeft" && state.talk > 0) talk(state.talk - 1);
    if ((e.key === "Delete" || e.key === "Backspace") && e.target.classList?.contains("pin") && editable() && state.talk < 0) { state.mark = e.target.dataset.id; act.delete(); }
  });

  /* Typing changes the state and only what depends on it, so the field being typed in is never redrawn */
  document.addEventListener("input", e => {
    const { name, value, id } = e.target;
    if (id === "search") { state.search = value; refreshList(); return; }
    if (id === "add") { place(value); return; }
    const m = e.target.closest(".edit") && mark();
    if (!m || !editable()) return;
    if (name === "level") { m.level = Number(value); $("level-word").textContent = L.levelWord(m.level); }
    else if (name === "feels") m.feels = Data.FEELS.map(f => f.name).filter(f => e.target.closest(".chips").querySelector(`[value="${f}"]`).checked);
    else if (name === "size") { m.size = Number(value); $("size-word").textContent = `${Math.round(m.size * 200)} cm across`; }
    else if (name === "finding") {
      const old = Data.FINDINGS.find(f => f.name === m.finding), now = Data.FINDINGS.find(f => f.name === value);
      m.finding = value;
      if (!m.explain.trim() || m.explain === old?.text) { m.explain = now?.text || ""; e.target.closest(".edit").querySelector("[name=explain]").value = m.explain; }   // words the doctor wrote are kept
    }
    else if (name in m) m[name] = value;
    save(); show();
    const li = e.target.closest(".mark"), i = visit().marks.indexOf(m);
    li.querySelector(".mark-head").innerHTML = `<span class="num ${lv(m.level)}">${i + 1}</span><span><b>${esc(where(patient(), m.at))}</b><small>${esc(summary(m))}</small></span>`;
    if (name === "level") refreshList();
  });
  /* A name from the list becomes a mark as soon as it is complete */
  function place(text) {
    const p = patient(), key = Data.keys().find(k => where(p, Data.find(bodies[p.body], k)).toLowerCase() === text.trim().toLowerCase());
    if (!key) return;
    addMark(Data.find(bodies[p.body], key)); changed();
    if (mark()) stage.focus(mark().at, { wide: 1 });
    $("panel").querySelector("[name=level]")?.focus();
  }
  small.addEventListener("change", layout);

  /* ───────────── Start ───────────── */

  state.patients = restore();
  const [who, how] = location.hash.slice(1).split("/");   // #p2 opens a patient, #p2/show their explanation
  choose(who);
  drawTools("front"); layout(); face(true);
  if (how === "show" && visit().marks.length) talk(0);
  window.pinpoint = { stage, state };   // for the console, and for taking screenshots
})();
