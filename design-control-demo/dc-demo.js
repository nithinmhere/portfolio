/* Design Control walkthrough
   A scripted, cursor-free "screen recording" of the Design Control app, built in HTML.
   Usage: <link rel="stylesheet" href="dc-demo.css">
          <div data-dc-demo></div>
          <script src="dc-demo.js"></script>
   Every [data-dc-demo] element on the page gets its own player. */
(function () {
  "use strict";

  const W = 1200;
  let uid = 0;

  /* Demo data, taken from the Design Control screens */
  const REQ = [
    ["REQ-001", "Performance & safety", "Deliver programmed flow rate", "±5% over 72 h at 1–999 mL/h", "Customer", "1111"],
    ["REQ-002", "Risk-derived", "Detect downstream occlusion", "Alarm within 30 s at 15 psi", "Risk file", "1111"],
    ["REQ-003", "Usability", "Rate readable at bedside", "Legible at 1 m, 100–1000 lux", "Customer", "1110"],
    ["REQ-004", "Security", "Authenticated pairing only", "Rejects unsigned and replayed pairing requests", "Regulatory", "1101"],
    ["REQ-005", "Environmental", "Withstand hospital disinfectants", "No cracking after 2,000 wipe cycles", "Standards", "1100"],
    ["REQ-006", "Labeling", "Units shown with every value", "100% of dose screens show units", "Standards", "1000"]
  ];
  const FIXED_C1 = "±5% over 72 h at 1–999 mL/h, per test TM-014";
  const AUD = [
    ["09:12", "PN", "#1d1d1f", "<b>Priya Nair</b> sent Design Inputs to review", "Review"],
    ["09:40", "AR", "#0a84ff", "<b>Arjun Rao</b> raised a flag on REQ-001", "Flag"],
    ["10:05", "DC", "#c26a00", "<b>4 of 4 reviews in</b>, gate blocked by 1 open flag", "Blocked"],
    ["10:20", "PN", "#1d1d1f", "<b>Priya Nair</b> reopened Design Inputs for editing", "Reopen"],
    ["10:34", "PN", "#1d1d1f", "<b>Priya Nair</b> resolved the flag on REQ-001", "Resolve"],
    ["11:02", "DC", "#22a861", "<b>Gate passed</b> for Design Inputs, 4 of 4", "Gate"]
  ];
  const ROLES = {
    pm: ["PN", "Priya Nair", "Project manager · Design owner", "#1d1d1f"],
    rv: ["AR", "Arjun Rao", "Reviewer · Quality", "#0a84ff"]
  };

  function template(id) {
    const phases = ["Design Planning", "Design Inputs", "Design Outputs", "Design Verification", "Design Validation", "Design Transfer", "PMS"];
    const st = i => i === 0 ? '<b class="st done" style="--n:0"></b>'
      : i === 1 ? '<b class="st badge st-in" style="--n:1">1</b>'
      : `<b class="st ring${i === 2 ? " st-out" : ""}" style="--n:${i}"></b>`;
    /* Sidebar line icons, 16×16, drawn with the text colour */
    const ICONS = {
      "Dashboard": '<rect x="2" y="2" width="5" height="5" rx="1.2"/><rect x="9" y="2" width="5" height="5" rx="1.2"/><rect x="2" y="9" width="5" height="5" rx="1.2"/><rect x="9" y="9" width="5" height="5" rx="1.2"/>',
      "Design Planning": '<rect x="3" y="3" width="10" height="11" rx="1.5"/><path d="M6 1.8h4v2.4H6zM5.5 8h5M5.5 11h3"/>',
      "Design Inputs": '<path d="M8 2v7M5 6l3 3 3-3M2.5 10v2.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V10"/>',
      "Design Outputs": '<path d="M8 9V2M5 5l3-3 3 3M2.5 10v2.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V10"/>',
      "Design Verification": '<path d="M8 1.8 13 3.6v4c0 3-2.2 5.2-5 6.6-2.8-1.4-5-3.6-5-6.6v-4zM5.8 8l1.6 1.6 3-3"/>',
      "Design Validation": '<circle cx="6.5" cy="5" r="2.5"/><path d="M2 13.5c0-2.5 2-4 4.5-4 1 0 1.9.2 2.6.7M10 12l1.5 1.5 3-3"/>',
      "Design Transfer": '<path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13"/>',
      "PMS": '<path d="M1.5 8.5h3l1.5-4 3 8 1.5-4h4"/>',
      "Traceability Matrix": '<circle cx="4" cy="4" r="1.8"/><circle cx="12" cy="8" r="1.8"/><circle cx="4" cy="12" r="1.8"/><path d="M5.6 4.8l4.8 2.4M5.6 11.2l4.8-2.4"/>',
      "Design History File": '<path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.8l1.4 1.5h4.8A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z"/>',
      "Design Changes": '<path d="M10.5 2.5l3 3L6 13H3v-3zM9 4l3 3"/>',
      "Risk log": '<path d="M8 2.2l6.3 11.1H1.7zM8 6.5v3M8 11.4v.1"/>',
      "Audit log": '<circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/>'
    };
    const ic = name => `<svg class="ic" viewBox="0 0 16 16">${ICONS[name]}</svg>`;
    let n = 0;
    return `
<div class="mac">
<div class="mac-lid">
<i class="mac-cam" aria-hidden="true"></i>
<div class="frame">
  <div class="screen" role="img" aria-label="Animated walkthrough of the Design Control app, one feature at a time">
    <div class="app" data-view="inputs" aria-hidden="true">
      <aside class="sb">
        <div class="brand"><i>DC</i>Design Control</div>
        <div class="proj"><i></i><div><b>VP-200 Infusion pump</b><small>DP-2026-0014</small></div></div>
        <div class="nv">${ic("Dashboard")}<span>Dashboard</span></div>
        <div class="phases">${phases.map((p, i) => `<div class="nv"${i === 1 ? ' data-k="inputs"' : ""}>${ic(p)}<span>${p}</span>${st(i)}</div>`).join("")}</div>
        <div class="grp">Common</div>
        <div class="nv" data-k="matrix">${ic("Traceability Matrix")}<span>Traceability Matrix</span><b class="badge soft">17</b></div>
        <div class="nv">${ic("Design History File")}<span>Design History File</span></div>
        <div class="nv">${ic("Design Changes")}<span>Design Changes</span></div>
        <div class="nv">${ic("Risk log")}<span>Risk log</span></div>
        <div class="nv" data-k="audit">${ic("Audit log")}<span>Audit log</span></div>
        <div class="act"><span class="av act-av">PN</span><div><small>Acting as</small><b class="act-name">Priya Nair</b><em class="act-role">Project manager · Design owner</em></div></div>
      </aside>
      <div class="mn">
        <div class="view v-inputs">
          <div class="hd">
            <div><div class="h4">Design Inputs <span class="pill-s">In progress</span></div><div class="sub">DP-2026-0014 · 6 records · <span class="apc">0 approved</span></div></div>
            <div class="tools">
              <span class="tb sq"><i class="srch"></i></span>
              <div class="seg"><span data-f="all" class="on">All <em>6</em></span><span data-f="risk">Risk-related <em>1</em></span><span data-f="flag">Flagged <i class="fc">1</i></span></div>
              <span class="tb">Coverage</span>
              <span class="tb submit">Submit for review</span>
              <span class="tb gate">Gate review <b class="gc">0/4</b><i class="gf"></i></span>
            </div>
          </div>
          <div class="bn"><i class="bd"></i><span class="bnt"></span><span class="tb reopen">Reopen for editing</span><span class="rvs"><i class="rv">PN</i><i class="rv">AR</i><i class="rv">MK</i><i class="rv">SL</i></span></div>
          <div class="tbl">
            <div class="tr th"><span>ID</span><span>Category</span><span>Statement</span><span>Acceptance criteria</span><span>Source</span><span>My review</span></div>
            ${REQ.map((r, i) => `
            <div class="tr r r${i + 1}" style="--n:${i}">
              <span><span class="id">${r[0]}<i class="lk"></i></span></span>
              <span><span class="cat">${r[1]}</span></span>
              <span>${r[2]}${i === 0 ? '<span class="flg"><span class="fa">Flag</span><span class="fb">Resolved</span></span>' : ""}</span>
              <span><span class="crit c${i + 1}">${r[3]}</span></span>
              <span>${r[4]}</span>
              <span class="mr"><span class="nr">Not a reviewer</span><span class="cf">Confirm</span><span class="okc">Confirmed</span></span>
            </div>`).join("")}
          </div>
          <div class="dr">
            <div class="dr-h">Flag on REQ-001<span class="dr-st"><span class="a">Open</span><span class="b">Resolved</span></span></div>
            <div class="dr-c"><span class="av" style="background:#0a84ff">AR</span><div><b>Arjun Rao</b><small>Reviewer · Quality</small></div></div>
            <p class="dr-t">Acceptance criteria needs a reference test method before sign-off.</p>
            <div class="dr-f">
              <p class="dr-note">Only the design owner can resolve flags. Reviewers comment and confirm.</p>
              <span class="dr-btn">Resolve flag</span>
              <p class="dr-done">Resolved by Priya Nair</p>
            </div>
          </div>
        </div>
        <div class="view v-matrix">
          <div class="hd">
            <div><div class="h4">Traceability Matrix <span class="pill-s soft">17 links</span></div><div class="sub">Requirements linked to outputs, verification, validation and risk controls</div></div>
            <div class="covw"><span>Trace coverage</span><div class="cov"><i></i></div><b class="cov-t">0%</b></div>
          </div>
          <div class="mxg">
            <div class="mxr mxh"><span>Requirement</span><span>Design output</span><span>Verification</span><span>Validation</span><span>Risk control</span></div>
            ${REQ.map(r => `<div class="mxr"><span><span class="mono">${r[0]}</span>${r[2]}</span>${[...r[5]].map(l =>
              `<span class="c">${l === "1" ? `<i class="lnk" style="--n:${n++}"></i>` : '<i class="gap"></i>'}</span>`).join("")}</div>`).join("")}
          </div>
        </div>
        <div class="view v-audit">
          <div class="hd"><div><div class="h4">Audit log</div><div class="sub">Who changed what, and when</div></div><span class="tb">Export</span></div>
          <div class="al">${AUD.map((a, i) => `<div class="ae" style="--n:${i}"><time>${a[0]}</time><span class="av" style="background:${a[2]}">${a[1]}</span><span>${a[3]}</span><em>${a[4]}</em></div>`).join("")}</div>
        </div>
        <span class="demo">Demo data</span>
      </div>
      <div class="hl"></div>
      <svg class="ov" viewBox="0 0 1200 700"><defs><marker id="dcah${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ef4a12"/></marker></defs><path class="ln" pathLength="1" marker-end="url(#dcah${id})"/></svg>
      <div class="dot"></div>
      <div class="tip"><small></small><b></b><p></p></div>
    </div>
  </div>
</div>
</div>
<div class="mac-base" aria-hidden="true"></div>
</div>
<div class="ctrl">
  <button class="pp" type="button" aria-label="Pause walkthrough"><i></i></button>
  <ol class="chs"></ol>
</div>
<p class="cap"><b></b> <span></span></p>`;
  }

  function mount(root) {
    if (root.dcDemo) return root.dcDemo;
    root.classList.add("dcd");
    root.innerHTML = template(++uid);

    const app = root.querySelector(".app");
    const screen = root.querySelector(".screen");
    const chs = root.querySelector(".chs");
    const pp = root.querySelector(".pp");
    const q = s => app.querySelector(s);
    const setT = (s, v) => { const e = q(s); if (e) e.textContent = v; };
    const add = c => app.classList.add(c);
    const rm = c => app.classList.remove(c);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* State helpers */
    let inst = false, gen = 0, timers = [];
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const nav = k => app.querySelectorAll(".nv").forEach(e => e.classList.toggle("on", e.dataset.k === k));
    const view = k => { app.dataset.view = k; };
    const seg = f => app.querySelectorAll(".seg span").forEach(e => e.classList.toggle("on", e.dataset.f === f));
    const pill = (s, t) => { const p = q(".pill-s"); p.dataset.s = s; p.textContent = t; };
    const banner = k => `In review. Records are locked. ${k} of 4 reviewers confirmed.`;

    function press(s) {
      if (inst) return;
      const e = q(s);
      e.classList.add("press");
      later(200, () => e.classList.remove("press"));
    }
    function role(k) {
      const r = ROLES[k];
      const set = () => { setT(".act-av", r[0]); setT(".act-name", r[1]); setT(".act-role", r[2]); q(".act-av").style.background = r[3]; };
      if (inst) return set();
      const a = q(".act");
      a.classList.add("swap");
      later(280, () => { set(); a.classList.remove("swap"); });
    }
    function gate(k) {
      setT(".gc", k + "/4");
      setT(".bnt", banner(k));
      app.querySelectorAll(".rv").forEach((e, i) => e.classList.toggle("ok", i < k));
      if (!inst && k > 0) { const g = q(".gate"); g.classList.add("bump"); later(240, () => g.classList.remove("bump")); }
    }
    function submit() { add("review"); pill("review", "In review"); gate(0); }
    function block() { add("blocked"); setT(".bnt", "4 of 4 reviews in. 1 open flag is blocking the gate."); }
    function reopen() { rm("review"); rm("blocked"); rm("conf"); pill("", "In progress"); gate(0); }
    function fixInput() {
      const c = q(".c1");
      c.textContent = FIXED_C1;
      c.classList.remove("ed");
      if (!inst) { void c.offsetWidth; c.classList.add("ed"); }
    }
    function approve() {
      add("approved");
      pill("ok", "Approved");
      setT(".bnt", "Gate passed. Design Inputs approved by 4 of 4 reviewers.");
      setT(".apc", "6 approved");
      const s = q(".st-in"); s.className = "st done st-in"; s.textContent = "";
      q(".st-out").className = "st prog st-out";
    }
    function cov() {
      q(".cov i").style.width = "71%";
      if (inst) return setT(".cov-t", "71%");
      const g = gen, t0 = performance.now();
      const step = now => {
        if (g !== gen) return;
        const p = Math.min(1, Math.max(0, (now - t0 - 300) / 1600));
        setT(".cov-t", Math.round(71 * (1 - (1 - p) ** 3)) + "%");
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    function reset() {
      ["st-on", "rows-on", "review", "reviewer", "conf", "flag", "drawer", "blocked", "f-flag", "resolved", "approved", "mx", "au"].forEach(rm);
      view("inputs"); nav("inputs"); seg("all");
      pill("", "In progress");
      gate(0); setT(".apc", "0 approved");
      const s = q(".st-in"); s.className = "st badge st-in"; s.textContent = "1";
      q(".st-out").className = "st ring st-out";
      role("pm");
      const c = q(".c1"); c.textContent = REQ[0][3]; c.classList.remove("ed");
      q(".cov i").style.width = "0"; setT(".cov-t", "0%");
    }

    /* Callout: highlight box, dot, arrow and card, in stage pixels */
    const hl = q(".hl"), dot = q(".dot"), ln = q(".ln"), tip = q(".tip");
    const hide = () => [hl, dot, ln, tip].forEach(e => e.classList.remove("on"));
    function call(sel, side, x, y) {
      const t = q(sel);
      if (!t) return;
      const a = app.getBoundingClientRect(), r = t.getBoundingClientRect(), k = a.width / W;
      if (!r.width) return;
      const R = { x: (r.left - a.left) / k - 6, y: (r.top - a.top) / k - 6, w: r.width / k + 12, h: r.height / k + 12 };
      [dot, ln, tip].forEach(e => e.classList.remove("on"));
      void app.offsetWidth;
      Object.assign(hl.style, { left: R.x + "px", top: R.y + "px", width: R.w + "px", height: R.h + "px" });
      const N = { r: [1, 0], l: [-1, 0], b: [0, 1], t: [0, -1] }[side];
      const px = side === "r" ? R.x + R.w : side === "l" ? R.x : R.x + R.w / 2;
      const py = side === "b" ? R.y + R.h : side === "t" ? R.y : R.y + R.h / 2;
      Object.assign(dot.style, { left: px + "px", top: py + "px" });
      const c = C[ci];
      tip.querySelector("small").textContent = `Step ${ci + 1} of ${C.length}`;
      tip.querySelector("b").textContent = c.t;
      tip.querySelector("p").textContent = c.d;
      Object.assign(tip.style, { left: x + "px", top: y + "px" });
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const cl = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      let s, M;
      if (px < x - 10) { s = [x, cl(py, y + 16, y + h - 16)]; M = [-1, 0]; }
      else if (px > x + w + 10) { s = [x + w, cl(py, y + 16, y + h - 16)]; M = [1, 0]; }
      else if (py < y) { s = [cl(px, x + 24, x + w - 24), y]; M = [0, -1]; }
      else { s = [cl(px, x + 24, x + w - 24), y + h]; M = [0, 1]; }
      const e = [px + N[0] * 12, py + N[1] * 12];
      const d = Math.hypot(e[0] - s[0], e[1] - s[1]) * 0.45;
      ln.setAttribute("d", `M${s[0]} ${s[1]} C${s[0] + M[0] * d} ${s[1] + M[1] * d} ${e[0] + N[0] * d} ${e[1] + N[1] * d} ${e[0]} ${e[1]}`);
      void app.offsetWidth;
      [hl, dot, ln, tip].forEach(el => el.classList.add("on"));
    }

    /* The story, chapter by chapter: [time in ms, action] */
    const C = [
      { l: "Phases", t: "Seven phases, one sidebar", d: "Every design-control phase shows its status at a glance. Finished phases get a green check.", dur: 5000, s: [
        [150, () => add("st-on")],
        [1300, () => call(".phases", "r", 300, 250)]
      ]},
      { l: "Requirements", t: "Structured requirements", d: "Each design input carries a category, a statement, acceptance criteria and its source.", dur: 5200, s: [
        [100, () => add("rows-on")],
        [1400, () => call(".r2 .cat", "b", 470, 470)]
      ]},
      { l: "Submit", t: "Submitting locks the records", d: "The design owner submits the inputs for review. Every record locks, so nothing changes while it is being reviewed.", dur: 6200, s: [
        [300, () => call(".submit", "b", 860, 520)],
        [1500, () => press(".submit")],
        [1750, () => submit()],
        [3000, () => call(".bn", "b", 640, 540)]
      ]},
      { l: "Raise a flag", t: "Reviewers raise flags", d: "A reviewer flags what needs fixing and says why. Reviewers can comment and confirm, but they can't resolve a flag.", dur: 7600, s: [
        [200, () => { role("rv"); add("reviewer"); }],
        [800, () => call(".act", "r", 300, 545)],
        [2200, () => add("flag")],
        [2600, () => add("drawer")],
        [3400, () => call(".dr-note", "l", 520, 520)]
      ]},
      { l: "Reviews in", t: "Reviews in, gate blocked", d: "All four reviewers confirm their review. The open flag still blocks the gate.", dur: 7000, s: [
        [200, () => rm("drawer")],
        [600, () => add("conf")],
        [900, () => call(".gate", "b", 860, 530)],
        [1500, () => gate(1)], [2100, () => gate(2)], [2700, () => gate(3)], [3300, () => gate(4)],
        [4000, () => block()],
        [4700, () => call(".bn", "b", 640, 540)]
      ]},
      { l: "Reopen", t: "Reopen for editing", d: "Only the project manager can reopen the gate. Records unlock so the flagged input can be fixed.", dur: 6600, s: [
        [200, () => { role("pm"); rm("reviewer"); }],
        [900, () => call(".reopen", "b", 700, 540)],
        [2600, () => press(".reopen")],
        [2850, () => reopen()],
        [3900, () => call(".pill-s", "r", 600, 520)]
      ]},
      { l: "Resolve", t: "Fix it, then resolve the flag", d: "The design owner filters to the flagged input, updates it and resolves the flag. The flag count drops to zero.", dur: 9200, s: [
        [300, () => { seg("flag"); add("f-flag"); }],
        [800, () => call(".seg", "b", 720, 470)],
        [1900, () => fixInput()],
        [2300, () => call(".c1", "b", 470, 470)],
        [3500, () => add("drawer")],
        [4200, () => call(".dr-btn", "l", 520, 470)],
        [5500, () => press(".dr-btn")],
        [5750, () => add("resolved")],
        [6900, () => { rm("drawer"); seg("all"); rm("f-flag"); }],
        [7500, () => call(".r1 .flg", "b", 470, 500)]
      ]},
      { l: "Gate passed", t: "Resubmit and pass the gate", d: "Back in review with no open flags. Every reviewer confirms, the gate passes and the next phase opens.", dur: 7600, s: [
        [300, () => call(".submit", "b", 860, 520)],
        [1300, () => press(".submit")],
        [1550, () => submit()],
        [2300, () => call(".gate", "b", 860, 530)],
        [2900, () => gate(1)], [3500, () => gate(2)], [4100, () => gate(3)], [4700, () => gate(4)],
        [5400, () => approve()],
        [6200, () => call(".phases", "r", 300, 545)]
      ]},
      { l: "Traceability", t: "End-to-end traceability", d: "Each requirement links forward to outputs, verification, validation and risk controls, so gaps show early.", dur: 6800, s: [
        [100, () => { nav("matrix"); view("matrix"); }],
        [700, () => { add("mx"); cov(); }],
        [2400, () => call(".mxg", "b", 760, 545)]
      ]},
      { l: "Audit log", t: "Every change on record", d: "Each step, from the flag to the final sign-off, is logged with who did it and when.", dur: 7400, s: [
        [100, () => { nav("audit"); view("audit"); }],
        [600, () => add("au")],
        [3000, () => call(".al", "b", 640, 500)]
      ]}
    ];

    root.style.setProperty("--count", C.length);
    chs.innerHTML = C.map((c, i) => `<li><button type="button" data-i="${i}" aria-label="Step ${i + 1}: ${c.l}"><span class="pb"><i></i></span><span class="lb">${c.l}</span></button></li>`).join("");
    const capT = root.querySelector(".cap b"), capD = root.querySelector(".cap span");

    /* Player */
    let ci = 0, el = 0, fired = 0, last = null, playing = !reduce, vis = false, still = false;
    if (reduce) add("instant");

    function runInstant(fn) {
      add("instant"); inst = true;
      fn();
      void app.offsetWidth;
      inst = false;
      if (!reduce) rm("instant");
    }
    function bars() {
      [...chs.children].forEach((li, j) => {
        li.classList.toggle("on", j === ci);
        li.querySelector("i").style.width = (j < ci ? 100 : j > ci ? 0 : Math.min(100, el / C[ci].dur * 100)) + "%";
      });
    }
    function go(i, hold) {
      gen++; timers.forEach(clearTimeout); timers = [];
      ci = i; el = 0; fired = 0; last = null; still = !!hold;
      runInstant(() => {
        reset();
        for (let j = 0; j < i; j++) { ci = j; C[j].s.forEach(s => s[1]()); }
        ci = i;
        if (hold) { C[i].s.forEach(s => s[1]()); fired = C[i].s.length; el = C[i].dur; }
        else hide();
      });
      capT.textContent = C[i].t;
      capD.textContent = C[i].d;
      bars();
    }
    function setBtn() {
      pp.classList.toggle("paused", !playing);
      pp.setAttribute("aria-label", playing ? "Pause walkthrough" : "Play walkthrough");
    }
    function tick(now) {
      if (playing && vis && !still) {
        if (last !== null) el += Math.min(now - last, 100);
        last = now;
        const ch = C[ci];
        while (fired < ch.s.length && ch.s[fired][0] <= el) { ch.s[fired][1](); fired++; }
        if (el >= ch.dur) go((ci + 1) % C.length);
        else bars();
      } else last = null;
      requestAnimationFrame(tick);
    }

    pp.addEventListener("click", () => {
      if (reduce) { go((ci + 1) % C.length, true); return; }
      playing = !playing;
      if (playing && still) go(ci);
      setBtn();
    });
    chs.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (b) go(+b.dataset.i, !playing || reduce);
    });

    const ro = new ResizeObserver(() => {
      const k = screen.clientWidth / W;
      app.style.transform = `scale(${k})`;
      app.classList.toggle("small", k < 0.55);
    });
    ro.observe(screen);
    const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: 0.3 });
    io.observe(root);

    go(0, reduce);
    setBtn();
    requestAnimationFrame(tick);

    const api = {
      show(i) { playing = false; setBtn(); go(i, true); },
      play() { playing = true; setBtn(); if (still) go(ci); },
      pause() { playing = false; setBtn(); }
    };
    root.dcDemo = api;
    return api;
  }

  function mountAll() { document.querySelectorAll("[data-dc-demo]").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountAll);
  else mountAll();

  /* When embedded in an iframe, report the content height so the host page can size the frame */
  if (window.self !== window.top) {
    /* The host page sizes the frame to fit, so the frame itself never needs a scrollbar */
    document.documentElement.style.overflow = "hidden";
    const post = () => window.parent.postMessage({ type: "dc-demo:height", height: Math.ceil(document.body.getBoundingClientRect().height) }, "*");
    const hro = new ResizeObserver(post);
    const start = () => hro.observe(document.body);
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  }

  window.DCDemo = { mount };
})();
