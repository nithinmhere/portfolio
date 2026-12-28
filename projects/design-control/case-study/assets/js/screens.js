/* ==========================================================
   Gate page screens drawn in HTML/CSS, so they stay sharp at any size.
   One entry per screen, keyed by its "file" name in data.js without
   the extension. Drawn at 760 × 475 and scaled to the frame by main.js;
   styles are under "Gate screens" in styles.css.
   Illustrative only: people, products and document numbers are fictional
   and match the demo (../../demo/assets/js/data.js).
   ========================================================== */
(() => {
  "use strict";

  const I = {
    grid: '<rect x="2.5" y="2.5" width="4" height="4" rx="1"/><rect x="9.5" y="2.5" width="4" height="4" rx="1"/><rect x="2.5" y="9.5" width="4" height="4" rx="1"/><rect x="9.5" y="9.5" width="4" height="4" rx="1"/>',
    cal: '<rect x="2.5" y="3.5" width="11" height="10" rx="1.5"/><path d="M2.5 6.5h11M5.5 2v2.5M10.5 2v2.5"/>',
    inp: '<path d="M8 2.5h4a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H8M2.5 8h7M7 5.5L9.5 8 7 10.5"/>',
    box: '<path d="M8 2l5.5 3v6L8 14l-5.5-3V5zM2.5 5L8 8l5.5-3M8 8v6"/>',
    ver: '<rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M5.5 8l2 2 3-4"/>',
    val: '<circle cx="6.5" cy="5.5" r="2.5"/><path d="M2 13.5c.5-2.5 2.3-4 4.5-4s4 1.5 4.5 4M10.5 7.5l1.5 1.5 2.5-3"/>',
    truck: '<path d="M1.5 4h8v7h-8zM9.5 6.5h3l2 2.5v2h-5z"/><circle cx="4.5" cy="12" r="1.3"/><circle cx="11.5" cy="12" r="1.3"/>',
    pulse: '<path d="M1.5 8.5h3L6.5 4l3 8 2-3.5h3"/>',
    lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
    check: '<path d="M3.5 8.5l3 3 6-7"/>',
    arrow: '<path d="M3 8h10M9 4l4 4-4 4"/>',
    plus: '<path d="M8 3.5v9M3.5 8h9"/>',
    pen: '<path d="M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3z"/>',
    info: '<circle cx="8" cy="8" r="5.5"/><path d="M8 7.5v3M8 5.3v.1"/>',
    search: '<circle cx="7" cy="7" r="4"/><path d="M10 10l3.5 3.5"/>',
    trace: '<circle cx="4" cy="3.5" r="1.5"/><circle cx="12" cy="3.5" r="1.5"/><circle cx="8" cy="12.5" r="1.5"/><path d="M4 5v1.5a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V5M8 8.5V11"/>',
    risk: '<path d="M8 2.5l6 10.5H2zM8 6.5v3M8 11.2v.1"/>',
    flag: '<path d="M4 14V2.5h8l-2 3 2 3H4"/>',
    link: '<path d="M6.5 9.5l3-3M7 4.5l1.3-1.3a2.8 2.8 0 0 1 4 4L11 8.5M9 11.5l-1.3 1.3a2.8 2.8 0 0 1-4-4L5 7.5"/>',
    loop: '<path d="M13 6.5A5.3 5.3 0 0 0 3.5 5M3 9.5A5.3 5.3 0 0 0 12.5 11M3.3 2.3V5H6M12.7 13.7V11H10"/>',
    doc: '<path d="M4 2h5l3.5 3.5V14H4zM9 2v3.5h3.5M6.3 8.5h4M6.3 11h4"/>',
    down: '<path d="M8 2.5v7.5M5 7.5l3 3 3-3M3 13.5h10"/>',
    data: '<ellipse cx="8" cy="4" rx="5" ry="2"/><path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/>',
    bell: '<path d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3zM6.8 14h2.4"/>'
  };
  const ic = (n) => `<svg viewBox="0 0 16 16" aria-hidden="true">${I[n]}</svg>`;

  const PEOPLE = {
    PN: ["Priya Nair", "#6b5cf6"], TB: ["Tom Becker", "#2f6bdc"], LO: ["Lena Ortiz", "#1f8a4c"],
    SO: ["Sam Okafor", "#a5670f"], MC: ["Mei Chen", "#c2561f"], DW: ["Daniel Weiss", "#c93c3c"], JM: ["Jonas Meyer", "#7c3aed"],
    AC: ["Ana Costa", "#0e7490"], RK: ["Ravi Kumar", "#3b3b42"]
  };
  const av = (k) => `<i class="gs-av" style="background:${PEOPLE[k][1]}">${k}</i>`;
  const person = (k) => `<span class="gs-chip">${av(k)}${PEOPLE[k][0]}</span>`;
  const quality = `<span class="gs-chip q">${ic("lock")}${av("LO")}${PEOPLE.LO[0]}</span>`;

  /* Frame: icon-only sidebar with the current stage marked, then the page */
  const NAV = ["grid", "cal", "inp", "box", "ver", "val", "truck", "pulse", "", "trace", "risk"];
  const frame = (label, stage, main) => `
    <div class="mock-fit" data-w="760">
      <div class="ui gs" role="img" aria-label="${label}">
        <div class="gs-side"><b>DC</b>${NAV.map((n) => (n ? `<span class="${n === stage ? "on" : ""}">${ic(n)}</span>` : "<hr>")).join("")}</div>
        ${main}
      </div>
    </div>`;
  const top = (title, status, meta, actions = "") => `
    <div class="gs-top"><div><div class="gs-h">${title}${status}</div><div class="gs-meta">${meta}</div></div><div class="gs-row">${actions}</div></div>`;

  /* ---------- Design Planning ---------- */
  const rail = (state, name, note = "") => `<li class="${state}"><i>${state === "ok" ? ic("check") : "!"}</i><div>${name}${note ? `<small>${note}</small>` : ""}</div></li>`;
  const milestone = (name, k, date, cls, status) => `<tr><td>${name}</td><td><span class="gs-who">${av(k)}${PEOPLE[k][0]}</span></td><td>${date}</td><td><span class="gs-st ${cls}">${status}</span></td></tr>`;

  const planOverview = frame(
    "Design and development plan in progress. A completeness rail on the right shows five of seven required items done. Review points and risk acceptance criteria are missing, so Route for approval is disabled.",
    "cal",
    `<div class="gs-main">
      ${top("Design and development plan", '<span class="gs-st wip">In Progress</span>', "<b>DP-2026-0014</b> · VP-200 Infusion pump · Plan v1", `<span class="gs-btn off">${ic("arrow")}Route for approval</span>`)}
      <div class="gs-split">
        <div class="gs-stack">
          <div class="gs-card">
            <div class="gs-ct">Project plan</div>
            <dl class="gs-dl">
              <dt>Objectives</dt><dd>Bring a volumetric infusion pump with wireless pairing to US and EU markets.</dd>
              <dt>Markets</dt><dd class="gs-row"><span class="gs-tag">US · 510(k)</span><span class="gs-tag">EU · MDR IIb</span><span class="gs-tag">UKCA</span></dd>
            </dl>
          </div>
          <div class="gs-card miss">
            <div class="gs-ct">Risk planning<em>2 items missing</em></div>
            <div class="gs-2">
              <div class="gs-f">Review points<span class="gs-in err">Select at least one</span></div>
              <div class="gs-f">Risk acceptance criteria<span class="gs-in err">Not defined yet</span></div>
            </div>
          </div>
          <div class="gs-card">
            <div class="gs-ct">Milestones</div>
            <table class="gs-t"><tbody>
              ${milestone("Inputs approved", "TB", "26 Jan 2027", "wip", "In Progress")}
              ${milestone("Design freeze", "MC", "12 Mar 2027", "", "Planned")}
              ${milestone("Verification done", "TB", "26 Apr 2027", "", "Planned")}
            </tbody></table>
          </div>
        </div>
        <div class="gs-card gs-rail">
          <div class="gs-ct">Completeness<span>5 of 7</span></div>
          <div class="gs-bar"><i style="width:71%"></i></div>
          <ul>
            ${rail("ok", "Project plan")}
            ${rail("ok", "Milestones")}
            ${rail("ok", "Responsibilities")}
            ${rail("bad on", "Review points", "Choose when design is reviewed")}
            ${rail("bad", "Risk acceptance criteria", "Say which risks are acceptable")}
            ${rail("ok", "Stage approvers")}
            ${rail("ok", "Governing plans")}
          </ul>
          <div class="gs-note">${ic("info")}Complete 2 items to route the plan.</div>
        </div>
      </div>
    </div>`
  );

  const stageRow = (name, approvers, invitees, open = "") => `
    <tr><td>${name}</td><td><div class="gs-row">${quality}${approvers.map(person).join("")}</div></td>
      <td class="gs-inv"><div class="gs-row">${invitees.map(person).join("")}<span class="gs-add${open ? " on" : ""}">${ic("plus")}</span></div>${open}</td></tr>`;
  const position = (role, k, on = "") => `<li class="${on}">${av(k)}<div>${role}<small>${PEOPLE[k][0]}</small></div></li>`;
  const picker = `<div class="gs-pop"><div class="gs-find">${ic("search")}Find a position</div><ul>${position("Regulatory Lead", "SO", "on")}${position("Risk Manager", "DW")}</ul></div>`;

  const approvers = frame(
    "Stage approvers, one row per stage. Quality is locked on every active row. A picker adds an invitee by org chart position. Design Validation is waived, with its justification shown in the row.",
    "cal",
    `<div class="gs-main">
      ${top("Stage approvers", "", "<b>DP-2026-0021</b> · VP-200S Infusion pump · Line extension", '<span class="gs-btn ghost">Waive a stage</span>')}
      <div class="gs-banner">${ic("lock")}Quality approves every stage and can't be removed.</div>
      <div class="gs-card gs-flush">
        <table class="gs-t gs-stages">
          <thead><tr><th>Stage</th><th>Approvers</th><th>Invitees</th></tr></thead>
          <tbody>
            ${stageRow("Design Planning", ["SO", "MC"], [])}
            ${stageRow("Design Inputs", ["TB"], [], picker)}
            ${stageRow("Design Outputs", ["TB"], [])}
            ${stageRow("Design Verification", ["TB"], [])}
            <tr class="waived"><td>Design Validation<span class="gs-st rev">Waived</span></td><td colspan="2"><p><b>Justification</b> Same intended use and user interface as VP-200, so its validation still applies.</p><small>Priya Nair · Quality approves this with the plan</small></td></tr>
            ${stageRow("Design Transfer", ["TB", "JM"], ["SO"])}
          </tbody>
        </table>
      </div>
    </div>`
  );

  const signer = (k, role, state, sub) => `<li class="${state}">${av(k)}<div>${PEOPLE[k][0]}<small>${role}${sub ? ` · ${sub}` : ""}</small></div><span class="gs-st ${state === "ok" ? "ok" : "wip"}">${state === "ok" ? "Signed" : "Your turn"}</span></li>`;
  const signoff = frame(
    "Plan under review with the sign-off panel open. Quality and Regulatory have signed. The R and D Lead sees the meaning of the signature, re-enters a password and signs. The last signature closes Design Planning without a gate meeting.",
    "cal",
    `<div class="gs-main gs-doc">
      ${top("Development plan", '<span class="gs-st rev">Under Review</span>', "<b>DP-2026-0014</b> · VP-200 Infusion pump · Plan v1")}
      <div class="gs-stack">
        <div class="gs-card">
          <div class="gs-ct">Project plan</div>
          <dl class="gs-dl">
            <dt>Objectives</dt><dd>Bring a volumetric infusion pump with wireless pairing to US and EU markets.</dd>
            <dt>Scope</dt><dd>Pump hardware, firmware, pairing service, labeling and IFU.</dd>
          </dl>
        </div>
        <div class="gs-card">
          <div class="gs-ct">Risk planning</div>
          <dl class="gs-dl">
            <dt>Reviews</dt><dd>At the close of every stage</dd>
            <dt>Criteria</dt><dd>Defined in DOC-0301 rev C</dd>
          </dl>
        </div>
        <div class="gs-card">
          <div class="gs-ct">Responsibilities</div>
          <div class="gs-row">${["PN", "TB", "DW", "JM"].map(person).join("")}</div>
        </div>
      </div>
    </div>
    <div class="gs-panel">
      <div class="gs-ct">Approval and signature<span>2 of 3</span></div>
      <div class="gs-bar"><i style="width:67%"></i></div>
      <ul class="gs-signers">
        ${signer("LO", "Quality", "ok", "14 Dec 2026")}
        ${signer("SO", "Regulatory", "ok", "15 Dec 2026")}
        ${signer("MC", "R&amp;D Lead", "turn", "")}
      </ul>
      <div class="gs-sign">
        <div class="gs-f">Meaning of signature<span class="gs-in sel">Approval: I approve this record</span></div>
        <div class="gs-f">Password<span class="gs-in focus">••••••••••</span></div>
        <div class="gs-row"><span class="gs-btn ghost">Return</span><span class="gs-btn">${ic("pen")}Sign plan</span></div>
      </div>
      <div class="gs-note">${ic("info")}The last signature closes Design Planning. No gate meeting.</div>
    </div>`
  );

  /* ---------- Shared pieces for the stage screens ---------- */
  const PROJ = "<b>DP-2026-0014</b> · VP-200 Infusion pump";
  const st = (cls, text) => `<span class="gs-st ${cls}">${text}</span>`;
  const btn = (text, icon = "", cls = "") => `<span class="gs-btn ${cls}">${icon ? ic(icon) : ""}${text}</span>`;
  const id = (x) => `<span class="gs-id${x.startsWith("HAZ") ? " haz" : ""}">${x}</span>`;
  const ids = (list) => `<div class="gs-ids">${list.split(" ").map(id).join("")}</div>`;
  const two = (a, b) => `${a}<small>${b}</small>`;
  const card = (title, body, end = "", cls = "") => `<div class="gs-card ${cls}">${title ? `<div class="gs-ct">${title}${end}</div>` : ""}${body}</div>`;
  const field = (label, value, cls = "") => `<div class="gs-f">${label}<span class="gs-in ${cls}">${value}</span></div>`;
  const locked = (label, value) => `<div class="gs-f">${label}<span class="gs-in ro">${ic("lock")}${value}</span></div>`;
  const note = (text, icon = "info") => `<div class="gs-note">${ic(icon)}<span>${text}</span></div>`;
  const banner = (cls, icon, text, action = "") => `<div class="gs-banner ${cls}">${ic(icon)}<span>${text}</span>${action}</div>`;
  const seg = (options, on, cls = "") => `<div class="gs-seg ${cls}">${options.map((o, i) => `<span class="${i === on ? "on" : ""}">${o}</span>`).join("")}</div>`;
  const file = (name, sub, icon = "doc") => `<div class="gs-file">${ic(icon)}<div>${two(name, sub)}</div></div>`;
  /* rows: arrays of cells, or [class, cells] for a styled row, or ready-made markup */
  const table = (heads, rows, cls = "") => `<div class="gs-card gs-flush"><table class="gs-t gs-list ${cls}"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => {
    if (typeof r === "string") return r;
    const [c, cells] = Array.isArray(r[1]) ? r : ["", r];
    return `<tr class="${c}">${cells.map((x) => `<td>${x}</td>`).join("")}</tr>`;
  }).join("")}</tbody></table></div>`;
  const page = (label, nav, head, body) => frame(label, nav, `<div class="gs-main">${head}${body}</div>`);
  const withPanel = (label, nav, head, body, panel) => frame(label, nav, `<div class="gs-main gs-doc">${head}<div class="gs-stack">${body}</div></div><div class="gs-panel">${panel}</div>`);
  const msg = (k, date, text) => `<li>${av(k)}<div><b>${PEOPLE[k][0]}</b> <small>${date}</small><p>${text}</p></div></li>`;

  /* ---------- Design Input ---------- */
  const inputsRegister = page(
    "Design inputs register. Each row shows a requirement with its acceptance criteria, source, risk link and status. A new row can't be saved because its acceptance criteria are missing.",
    "inp",
    top("Design inputs", st("wip", "In Progress"), `${PROJ} · 12 requirements`, btn("Add input", "plus")),
    `<div class="gs-row gs-filters"><span class="on">All 12</span><span>Category</span><span>Risk-related 6</span><span>Flagged 1</span></div>
    ${table(["ID", "Requirement and criteria", "Source", "Risk", "Status"], [
      [id("REQ-001"), two("Deliver programmed flow rate", "±5% over 72 h at 1–999 mL/h"), "UN-001", id("HAZ-001"), st("ok", "Approved")],
      [id("REQ-002"), two("Detect downstream occlusion", "Alarm within 30 s at 15 psi"), "Risk file", id("HAZ-002"), st("rev", "Under Review")],
      [id("REQ-003"), two("Rate readable at bedside", "Legible at 1 m, 100–1000 lux"), "UN-002", "—", st("rev", "Under Review")],
      [id("REQ-005"), two("Withstand hospital disinfectants", "No cracking after 500 wipe cycles"), "UN-003", id("HAZ-003"), `${st("rev", "Under Review")} <span class="gs-flag">${ic("flag")}1</span>`],
      ["new", [id("REQ-013"), '<span class="gs-in">Alarm volume adjustable</span><span class="gs-in err">Acceptance criteria are required</span>', '<span class="gs-in sel">UN-004&nbsp;</span>', "—", btn("Save", "", "off")]]
    ])}`
  );

  const category = (name, count, cls = "") => `<li class="${cls}"><div>${name}${cls.includes("must") ? "<small>Mandatory</small>" : ""}</div><b>${count}</b></li>`;
  const inputsCoverage = page(
    "Coverage of twelve requirement categories. The four mandatory ones are marked and Regulatory shows a warning. Usability is selected and filters the table below. A form records why Packaging and sterilization doesn't apply.",
    "inp",
    top("Category coverage", "", `${PROJ} · 10 of 12 categories settled`, btn("Add input", "plus")),
    `<ul class="gs-cats">
      ${category("Regulatory", "!", "must warn")}${category("Risk-derived", 1, "must ok")}${category("Usability", 2, "must ok on")}${category("Security", 1, "must ok")}
      ${category("Performance", 3)}${category("User needs", 1)}${category("Environmental", 1)}${category("Biocompatibility", 1)}
      ${category("Labeling", 1)}${category("Functional", 2)}${category("Interfaces", 1)}${category("Packaging", "—", "edit")}
    </ul>
    <div class="gs-split wide">
      <div class="gs-stack">
        ${banner("bad", "info", "Regulatory needs a requirement or a justification.")}
        ${table(["ID", "Usability · 2 inputs", "Status"], [
          [id("REQ-003"), two("Rate readable at bedside", "Legible at 1 m"), st("ok", "Approved")],
          [id("REQ-010"), two("Clear decimal point on rate", "Leading zero on every screen"), st("rev", "Under Review")]
        ])}
      </div>
      ${card("Mark as not applicable", `<div class="gs-stack">
        ${field("Category", "Packaging and sterilization", "sel")}
        ${field("Justification", "The pump is reusable and supplied non-sterile.", "area")}
        <div class="gs-by">${av("TB")}<small>Tom Becker · 14 Jan 2027</small></div>
        ${btn("Save justification")}</div>`)}
    </div>`
  );

  const inputsFlag = withPanel(
    "Requirement REQ-005 carries a review flag marked conflicting. The panel shows the reviewer's comment, the author's reply and a resolution field. The open flag is listed as an approval blocker.",
    "inp",
    top("Design inputs", st("rev", "Under Review"), PROJ),
    `${table(["ID", "Requirement", ""], [
      [id("REQ-003"), two("Rate readable at bedside", "Legible at 1 m"), ""],
      [id("REQ-004"), two("Run on battery in transport", "≥ 6 h at 25 mL/h"), ""],
      ["sel", [id("REQ-005"), two("Withstand disinfectants", "No cracking after 500 cycles"), `<span class="gs-flag">${ic("flag")}1</span>`]],
      [id("REQ-006"), two("Authenticated pairing only", "Rejects unsigned requests"), ""]
    ])}
    ${card("Blocking approval", `<div class="gs-by">${id("FLG-001")}<span>Conflicting criteria on REQ-005</span></div>`, st("bad", "1 open"), "miss")}`,
    `<div class="gs-ct">Flag on REQ-005${st("bad", "Open")}</div>
    ${seg(["Ambiguous", "Conflicting"], 1)}
    <ul class="gs-thread">
      ${msg("AC", "18 Jan", "500 cycles conflicts with daily cleaning over a 5-year service life.")}
      ${msg("TB", "19 Jan", "Agreed. Proposing 2,000 cycles, which covers 5 years with margin.")}
    </ul>
    <div class="gs-sign">
      ${field("Resolution", "Criteria updated to 2,000 cycles, matching the IFU.", "area")}
      <div class="gs-row">${btn("Reply", "", "ghost")}${btn("Resolve", "check")}</div>
    </div>
    ${note("The resolution stays on the flag as part of the record.")}`
  );

  /* ---------- Design Output ---------- */
  const derived = (ref, cls, text) => `<div class="gs-ro">${two(ref, `<em class="${cls}">${text}</em>`)}</div>`;
  const type = (t) => `<span class="gs-tag">${t}</span>`;
  const outputsRegister = page(
    "Design outputs register with documents, software builds and labels together. Builds show a version and hash. The verification and validation columns are read-only and filled from linked protocols.",
    "box",
    top("Design outputs", st("wip", "In Progress"), `${PROJ} · 9 outputs`, btn("Add output", "plus")),
    `<div class="gs-row gs-filters"><span class="on">All 9</span><span>Documents 5</span><span>Builds 3</span><span>Labels 1</span></div>
    ${table(["ID", "Output", "Type", "Inputs", `<span class="gs-lk">${ic("lock")}Verification</span>`, `<span class="gs-lk">${ic("lock")}Validation</span>`], [
      [id("OUT-001"), two("Flow control algorithm", "DOC-0388 · rev B"), type("Specification"), ids("REQ-001"), derived("VER-001", "ok", "Passed"), derived("VAL-001", "", "In progress")],
      [id("OUT-002"), two("Pump housing assembly", "DOC-0412 · rev D"), type("Drawing"), ids("REQ-005"), derived("VER-003", "ok", "Passed"), derived("VAL-003", "ok", "Passed")],
      [id("OUT-003"), two("Pump firmware", "<code>v2.4.1 · 9f3c2a1</code>"), type("Build"), `${id("REQ-001")} <small class="gs-in-line">+2</small>`, derived("VER-008", "ok", "Passed"), derived("VAL-001", "", "In progress")],
      [id("OUT-005"), two("Front panel label", "DOC-0470 · rev B"), type("Label"), `${id("REQ-008")} <small class="gs-in-line">+3</small>`, derived("VER-006", "ok", "Passed"), derived("VAL-002", "", "In progress")],
      [id("OUT-007"), two("Pairing service", "<code>v1.3.0 · 41be09d</code>"), type("Build"), ids("REQ-006"), derived("VER-005", "ok", "Passed"), derived("VAL-005", "", "Not started")]
    ])}
    ${note("Verification and validation fill in from linked protocols.")}`
  );

  const pick = (ref, name, on = "") => `<li class="${on}"><i>${on ? ic("check") : ""}</i>${id(ref)}<span>${name}</span></li>`;
  const outputsLinking = withPanel(
    "Input to output linking. The list shows the two inputs that have no output yet, one with a justification field open. The panel links REQ-011 to the Door interlock module.",
    "box",
    top("Link inputs", "", PROJ),
    `${seg(["From inputs", "From outputs"], 0)}
    ${banner("bad", "info", "2 of 12 inputs have no output. This blocks the gate.")}
    <div class="gs-row gs-filters"><span class="on">Unlinked 2</span><span>Linked 10</span><span>All 12</span></div>
    ${card("", `<div class="gs-by">${id("REQ-011")}<div>${two("Stop infusion when the door opens", "Flow stops within 1 s")}</div></div>`, "", "sel")}
    ${card("", `<div class="gs-stack"><div class="gs-by">${id("REQ-012")}<div>${two("Carry a unique device identifier", "Readable on two scanner models")}</div></div>
      ${field("Or justify why there is no output", "Add a reason", "hint")}</div>`)}`,
    `<div class="gs-ct">Link REQ-011 to outputs</div>
    <span class="gs-in hint">${ic("search")}Find an output</span>
    <ul class="gs-pick">
      ${pick("OUT-009", "Door interlock module", "on")}
      ${pick("OUT-003", "Pump firmware")}
      ${pick("OUT-001", "Flow control algorithm")}
      ${pick("OUT-002", "Pump housing assembly")}
      ${pick("OUT-005", "Front panel label")}
    </ul>
    <div class="gs-row gs-end">${btn("Cancel", "", "ghost")}${btn("Link 1 output", "link")}</div>
    ${note("The link also shows on OUT-009. Unlinked inputs drop to 1.")}`
  );

  const kv = (pairs) => `<dl class="gs-dl">${pairs.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
  const outputsLocked = page(
    "Approved output OUT-002, Pump housing assembly. A banner says the record is locked and offers Raise design change. Details, links and version history are shown below.",
    "box",
    top("Pump housing assembly", st("ok", "Approved"), `<b>OUT-002</b> · Drawing · DOC-0412 rev D`),
    `${banner("tall", "lock", "<b>This record is locked.</b> It was approved on 12 Mar 2027. Changes go through change control.", btn("Raise design change", "loop"))}
    <div class="gs-split wide">
      <div class="gs-stack">
        ${card("Record", kv([["Document", "DOC-0412 rev D, released"], ["Criteria", "Dimensions and material per drawing. Wall at least 2.2 mm at the battery door boss."], ["Essential", "Yes. The housing seals the electronics from fluid ingress."]]))}
        ${card("Links", kv([["Input", ids("REQ-005")], ["Mitigates", ids("HAZ-003")], ["Verified by", ids("VER-003")]]))}
      </div>
      ${card("Version history", `<ul class="gs-vers">
        <li class="on"><b>Rev D</b>${st("ok", "Current")}<small>Approved 12 Mar 2027</small></li>
        <li><b>Rev C</b><small>Superseded 02 Mar 2027</small></li>
        <li><b>Rev B</b><small>Superseded 15 Feb 2027</small></li>
        <li><b>Rev A</b><small>Superseded 01 Feb 2027</small></li></ul>
        <div class="gs-link">Compare versions</div>`)}
    </div>`
  );

  /* ---------- Design Verification ---------- */
  const verProtocol = page(
    "Verification protocol VER-003. Method and environment come first. Acceptance criteria are inherited from REQ-005 and locked, with an option to override with a justification. Sampling is switched on and shows its fields.",
    "ver",
    top("Disinfectant wipe resistance", st("wip", "In Progress"), "<b>VER-003</b> · Verification protocol", btn("Submit for review", "arrow")),
    `<div class="gs-split even">
      ${card("Plan", `<div class="gs-stack">
        ${field("Method", "Test", "sel")}
        ${field("Test environment", "Lab B · 23 ± 2 °C · 50% RH")}
        ${field("Procedure", "Wipe housings with three hospital disinfectants in rotation. Inspect every 100 cycles.", "area")}
        <div class="gs-f">Linked inputs<div class="gs-row gs-linked">${id("REQ-005")}<span class="gs-add">${ic("plus")}</span></div></div></div>`)}
      <div class="gs-stack">
        ${card("Acceptance criteria", `<span class="gs-in ro">${ic("lock")}No cracking after 2,000 wipe cycles</span>
          <div class="gs-inherit"><span>Inherited from ${id("REQ-005")}</span><span class="gs-link">Override</span></div>
          ${note("An override needs a recorded justification.")}`)}
        ${card("Sampling", `<div class="gs-stack"><div class="gs-2">${field("Sample size", "14 housings")}${field("Confidence / reliability", "95% / 80%")}</div>
          ${field("Statistical rationale", "Attribute test with zero failures allowed. 14 samples show 80% reliability.", "area")}</div>`, '<span class="gs-switch"></span>')}
      </div>
    </div>`
  );

  const run = (n, cls, label, date, who, product, text, files, last = "") => `<li class="${cls}"><i>${cls === "ok" ? ic("check") : "!"}</i><div class="gs-card">
    <div class="gs-ct"><div>Run ${n}<small>${date} · ${PEOPLE[who][0]} · ${product}</small></div><div class="gs-row">${last}${st(cls, label)}</div></div><p>${text}</p><div class="gs-files">${files}</div></div></li>`;
  const verRuns = page(
    "Run timeline for VER-003. Run 2 passed and sets the protocol status. Run 1 failed and stays on record with its nonconformance link. Each run has a signed report and an immutable raw data file.",
    "ver",
    top("Disinfectant wipe resistance", st("ok", "Passed"), "<b>VER-003</b> · 2 runs · Status set by run 2", btn("Record run", "plus")),
    `<ul class="gs-runs">
      ${run(2, "ok", "Pass", "22 Apr 2027", "RK", "Housing lot 2", "14 of 14 housings passed 2,000 cycles with no cracking.", file("DOC-0502", "Signed report") + file("wipe-run2.csv", "Raw data, can't be changed", "lock"), st("", "Latest"))}
      ${run(1, "bad", "Fail", "06 Apr 2027", "RK", "Housing lot 1", `2 of 14 housings cracked near the battery door boss. Closed under ${id("NC-0117")}`, file("DOC-0491", "Signed report") + file("wipe-run1.csv", "Raw data, can't be changed", "lock"))}
    </ul>
    ${note("Every run is kept, including failed ones.", "lock")}`
  );

  const option = (t, on = "") => `<li class="${on}"><i></i>${t}</li>`;
  const verFail = withPanel(
    "Recording a failed run on VER-003. A CAPA or nonconformance link is required before saving. The disposition is chosen from four options, and the gate checklist gains an item for it.",
    "ver",
    top("Record run 1", "", "<b>VER-003</b> · Disinfectant wipe resistance"),
    `${card("", `<div class="gs-stack">
      <div class="gs-f">Outcome${seg(["Pass", "Fail", "Conditional"], 1, "bad")}</div>
      ${field("Observed", "2 of 14 housings cracked near the battery door boss.", "area")}
      ${field("CAPA or nonconformance *", "Link a record to save this run", "err")}</div>`)}
    ${card("Disposition", `<ul class="gs-opts">${option("Deviation")}${option("Rerun")}${option("Design change")}${option("CAPA or nonconformance", "on")}</ul>`)}
    <div class="gs-row gs-end">${btn("Cancel", "", "ghost")}${btn("Save run", "", "off")}</div>`,
    `<div class="gs-ct">V&amp;V gate checklist<span>3 of 5</span></div>
    <div class="gs-bar"><i style="width:60%"></i></div>
    <div class="gs-rail"><ul>
      ${rail("ok", "Every input has a protocol")}
      ${rail("ok", "Sampling rationale recorded")}
      ${rail("ok", "Signed reports attached")}
      ${rail("bad on", "Disposition for VER-003 run 1", "Added by this failed run")}
      ${rail("bad", "All protocols passed", "VER-003 needs a passing run")}
    </ul></div>
    ${note("The gate stays blocked until the failed run has a disposition.")}`
  );

  /* ---------- Design Validation ---------- */
  const pips = (list) => `<span class="gs-pips">${list.split("").map((c) => `<i class="${{ p: "ok", f: "bad", c: "rev" }[c]}">${{ p: ic("check"), f: "!", c: "~" }[c]}</i>`).join("") || "<small>No runs yet</small>"}</span>`;
  const valTabs = page(
    "Verification and Validation stage with two tabs. Verification asks did we build it right and has 10 of 10 protocols passed. Validation, now open, asks did we build the right thing and has 3 of 5.",
    "val",
    top("Verification and validation", st("wip", "In Progress"), PROJ, btn("Add protocol", "plus")),
    `<div class="gs-bigtabs">
      <div><b>Verification</b><span>Did we build it right?</span><div class="gs-bar"><i class="ok" style="width:100%"></i></div><small>10 of 10 passed</small></div>
      <div class="on"><b>Validation</b><span>Did we build the right thing?</span><div class="gs-bar"><i style="width:60%"></i></div><small>3 of 5 passed</small></div>
    </div>
    ${table(["ID", "Protocol", "User needs", "Runs", "Status"], [
      [id("VAL-001"), "Simulated-use flow delivery", ids("UN-001"), pips("p"), st("ok", "Passed")],
      [id("VAL-002"), "Summative usability study", ids("UN-002 UN-004"), pips("cp"), st("ok", "Passed")],
      [id("VAL-003"), "Cleaning and disinfection in use", ids("UN-003"), pips("p"), st("ok", "Passed")],
      [id("VAL-004"), "Transport battery runtime", ids("UN-006"), pips(""), st("wip", "In Progress")],
      [id("VAL-005"), "Remote access abuse cases", ids("UN-005"), pips(""), st("", "Planned")]
    ])}`
  );

  const valProtocol = page(
    "Validation protocol VAL-002. The link picker lists user needs only. Product basis is a required choice. The run outcome is Conditional, which needs a CAPA link.",
    "val",
    top("Summative usability study", st("wip", "In Progress"), "<b>VAL-002</b> · Validation protocol", btn("Submit for review", "arrow")),
    `<div class="gs-split even">
      <div class="gs-stack">
        ${card("Study", `<div class="gs-stack">${field("Method", "Usability", "sel")}
          <div class="gs-f">Product basis *<ul class="gs-opts one">${option("Representative product", "on")}${option("Initial production units")}</ul></div></div>`)}
        ${card("Run 1 outcome", `<div class="gs-stack">${seg(["Pass", "Conditional", "Fail"], 1, "rev")}
          <p>2 of 15 nurses misread the decimal rate.</p>
          ${field("CAPA or nonconformance *", `${ic("link")}CAPA-0042`)}</div>`)}
      </div>
      ${card("User needs", `<span class="gs-in hint">${ic("search")}Find a user need</span>
        <ul class="gs-pick">
          ${pick("UN-001", "Deliver therapy accurately")}
          ${pick("UN-002", "Read pump state at bedside", "on")}
          ${pick("UN-003", "Survive hospital cleaning")}
          ${pick("UN-004", "Notice an interruption", "on")}
          ${pick("UN-005", "Prevent unauthorized change")}
          ${pick("UN-006", "Keep running in transport")}
        </ul>
        ${note("Only user needs are listed. Requirements are tested in verification.")}`, "<span>2 linked</span>")}
    </div>`
  );

  const chain = (list) => `<div class="gs-chain">${list.split(" ").map(id).join(ic("arrow"))}</div>`;
  const valCoverage = page(
    "User-needs coverage. UN-005 has no evidence and UN-006 is in progress, so both are at the top. Four needs are validated, and UN-003 is open to show its chain from need to validation.",
    "val",
    top("User-needs coverage", "", PROJ, seg(["All 6", "Gaps 2"], 0)),
    `${banner("bad", "info", "2 needs are not validated yet. This blocks the V&amp;V and Transfer gates.")}
    ${table(["ID", "User need", "Validated by", "Status"], [
      ["miss", [id("UN-005"), "Prevent unauthorized therapy changes", id("VAL-005"), st("bad", "No evidence")]],
      [id("UN-006"), "Keep running during patient transport", id("VAL-004"), st("wip", "In Progress")],
      [id("UN-001"), "Deliver the prescribed therapy accurately", id("VAL-001"), st("ok", "Validated")],
      [id("UN-002"), "Read pump state at the bedside", id("VAL-002"), st("ok", "Validated")],
      ["open", [id("UN-003"), "Survive routine hospital cleaning", id("VAL-003"), st("ok", "Validated")]],
      `<tr class="gs-sub"><td colspan="4">${chain("UN-003 REQ-005 OUT-002 VER-003 VAL-003")}</td></tr>`,
      [id("UN-004"), "Notice a delivery interruption quickly", id("VAL-002"), st("ok", "Validated")]
    ])}`
  );

  /* ---------- Risk Management ---------- */
  const riskCapture = page(
    "Adding a risk entry from the REQ-006 row in the design inputs register. Stage and source record are filled in and locked. The hazard and hazardous situation are plain text, with no scoring fields.",
    "inp",
    top("Design inputs", st("wip", "In Progress"), PROJ, btn("Add input", "plus")),
    `<div class="gs-anchor">${table(["ID", "Requirement", "Risk", "Status"], [
      [id("REQ-004"), two("Run on battery during transport", "≥ 6 h at 25 mL/h"), id("HAZ-005"), st("ok", "Approved")],
      [id("REQ-005"), two("Withstand hospital disinfectants", "No cracking after 2,000 cycles"), id("HAZ-003"), st("rev", "Under Review")],
      ["sel", [id("REQ-006"), two("Authenticated pairing only", "Rejects unsigned requests"), `<div class="gs-ids">${id("HAZ-004")}<span class="gs-add on">${ic("plus")}</span></div>`, st("wip", "In Progress")]],
      [id("REQ-007"), two("Fluid path is biocompatible", "Passes ISO 10993-5, -10, -23"), "—", st("wip", "In Progress")],
      [id("REQ-008"), two("Units shown with every value", "100% of dose screens"), "—", st("wip", "In Progress")],
      [id("REQ-009"), two("Alarm audible across a bay", "≥ 65 dB(A) at 1 m"), id("HAZ-002"), st("wip", "In Progress")],
      [id("REQ-010"), two("Clear decimal point on rate", "Leading zero on every screen"), "—", st("wip", "In Progress")]
    ], "capture")}
    <div class="gs-pop form"><div class="gs-ct">New risk entry${id("HAZ-006")}</div><div class="gs-stack">
      <div class="gs-2">${locked("Stage", "Inputs")}${locked("Source", "REQ-006")}</div>
      ${field("Hazard", "Replay of a captured pairing token", "area")}
      ${field("Hazardous situation", "Attacker re-pairs and changes the rate", "area focus-ring")}
      <div class="gs-row gs-end">${btn("Cancel", "", "ghost")}${btn("Add entry")}</div></div></div></div>`
  );

  const group = (name, n) => `<tr class="group"><td colspan="4">${name}<span>${n}</span></td></tr>`;
  const riskLog = page(
    "Project risk log grouped by originating stage, showing six entries from Design Inputs and two from Design Outputs. Each entry lists its source and the outputs that mitigate it. One has no mitigation yet.",
    "risk",
    top("Risk log", "", `${PROJ} · 8 entries, 7 mitigated`, `${st("ok", "Synced to risk module")}${btn("Export", "down", "ghost")}`),
    table(["ID", "Hazard", "Source", "Mitigated by"], [
      group("Design Inputs", 6),
      [id("HAZ-001"), "Flow rate drift", id("REQ-001"), ids("OUT-001 OUT-003")],
      [id("HAZ-002"), "Undetected downstream occlusion", id("REQ-002"), ids("OUT-003 OUT-006")],
      [id("HAZ-003"), "Housing cracks under disinfectants", id("REQ-005"), ids("OUT-002")],
      [id("HAZ-004"), "Unauthorized device pairing", id("REQ-006"), ids("OUT-007")],
      [id("HAZ-005"), "Battery depletes in transport", id("REQ-004"), st("bad", "None yet")],
      [id("HAZ-006"), "Replay of a captured pairing token", id("REQ-006"), ids("OUT-007")],
      group("Design Outputs", 2),
      [id("HAZ-007"), "Units misread on display", id("OUT-005"), ids("OUT-005")],
      [id("HAZ-008"), "Watchdog reset during delivery", id("OUT-003"), ids("OUT-003")]
    ], "tight")
  );

  const attendee = (k, role, tag = "") => `<li>${av(k)}<div>${two(PEOPLE[k][0], role)}</div>${tag}</li>`;
  const riskSignoff = withPanel(
    "Design Inputs gate review with a risk checkpoint. The Risk Manager was added automatically because six records carry risk entries. Signing is disabled until the reviewer confirms the risk file is current.",
    "inp",
    top("Inputs gate review", st("rev", "Under Review"), PROJ),
    `${card("Reviewers", `<ul class="gs-signers">${attendee("LO", "Quality")}${attendee("TB", "Design Lead")}${attendee("DW", "Risk Manager", st("risk", "Added automatically"))}</ul>`)}
    ${card("Risk-linked records in scope", `${ids("REQ-001 REQ-002 REQ-004 REQ-005 REQ-006 REQ-009")}`, "<span>6 of 12</span>")}`,
    `<div class="gs-ct">Risk checkpoint${st("rev", "Not confirmed")}</div>
    ${file("Risk management file", "DOC-0301 · rev C · Released", "risk")}
    <div class="gs-confirm"><i></i><div>I confirm the risk file has been reviewed and is current.<small>Daniel Weiss, Risk Manager</small></div></div>
    <div class="gs-sign">
      ${field("Meaning of signature", "Approval: I approve this record", "sel")}
      <div class="gs-row">${btn("Return", "", "ghost")}${btn("Sign review", "lock", "off")}</div>
    </div>
    ${note("Confirm the risk file to enable signing.")}`
  );

  /* ---------- Design Transfer ---------- */
  const approved = (name, date) => `<li>${ic("lock")}<div><b>${name}</b><small>Approved ${date}</small></div></li>`;
  const ready = (name, done, total) => `<li><span>${name}</span><div class="gs-bar"><i class="${done === total ? "ok" : ""}" style="width:${Math.round((done / total) * 100)}%"></i></div><small>${done} of ${total}</small></li>`;
  const transferOverview = page(
    "Transfer record TR-001. A locked strip shows approval dates for Planning, Inputs, Outputs and V and V. Readiness is at 9 of 14 lines with open items listed. The outcome, set to Pending, sits apart from the checklist.",
    "truck",
    top("Release to Line 3", st("wip", "In Progress"), "<b>TR-001</b> · VP-200 Infusion pump · Site A", btn("Send to gate review", "arrow", "off")),
    `<ul class="gs-strip">${approved("Planning", "16 Dec 2026")}${approved("Inputs", "26 Jan 2027")}${approved("Outputs", "12 Mar 2027")}${approved("V&amp;V", "28 May 2027")}</ul>
    <div class="gs-split even">
      ${card("Manufacturing readiness", `<ul class="gs-ready">${ready("Equipment", 2, 2)}${ready("Process validation", 2, 3)}${ready("Materials", 2, 2)}${ready("SOPs and labels", 2, 4)}${ready("Training", 1, 3)}</ul>`, "<span>9 of 14</span>")}
      ${card("Open items", `<ul class="gs-open">
        <li>${two("PQ report", "Waiting for verification")}${av("LO")}</li>
        <li>${two("Packaging SOP-230", "Link the current revision")}${av("RK")}</li>
        <li>${two("Night shift training", "Session not held yet")}${av("RK")}</li></ul>`, "<span>3 of 5 shown</span>")}
    </div>
    ${card("Transfer outcome", `<div class="gs-outcome">${seg(["Ready", "Pending", "Hold"], 1, "rev")}<small>Set by the project manager, separately from the checklist.</small></div>`)}`
  );

  const line = (name, sub, k, evidence, cls, status) => [two(name, sub), `<span class="gs-who">${av(k)}${PEOPLE[k][0]}</span>`, evidence, st(cls, status)];
  const evid = (x) => `<span class="gs-evid">${ic("link")}${x}</span>`;
  const transferReadiness = page(
    "Manufacturing readiness checklist. Lines for equipment, IQ, OQ and PQ, materials and SOPs each show an owner, linked evidence and status. Training records are tracked in their own table.",
    "truck",
    top("Readiness checklist", "", "<b>TR-001</b> · 9 of 14 lines verified", btn("Add line", "plus")),
    `${table(["Line", "Owner", "Evidence", "Status"], [
      line("Test equipment calibrated", "Equipment", "RK", evid("EQ-0118"), "ok", "Verified"),
      line("Installation qualification", "Process validation · IQ", "TB", evid("DOC-0530"), "ok", "Verified"),
      line("Operational qualification", "Process validation · OQ", "TB", evid("DOC-0531"), "ok", "Verified"),
      line("Performance qualification", "Process validation · PQ", "TB", evid("DOC-0532"), "rev", "To verify"),
      line("Packaging SOP released", "SOPs", "RK", '<span class="gs-link">Link document</span>', "wip", "In Progress")
    ], "snug")}
    ${table(["Training records", "Owner", "Evidence", "Status"], [
      line("Day shift operators", "SOP-224", "RK", evid("TRN-221"), "ok", "Verified"),
      line("Night shift operators", "SOP-224", "RK", "—", "bad", "Blocked")
    ], "snug")}`
  );

  const pack = (ref, name, ver) => `<li>${id(ref)}<span>${name}</span><code>${ver}</code></li>`;
  const transferFreeze = withPanel(
    "Freeze preview for TR-001. It lists the nine outputs and versions manufacturing will receive. The panel shows the outcome set to Ready and three approvers, none of whom has signed yet.",
    "truck",
    top("Freeze preview", "", "<b>TR-001</b> · Release to Line 3"),
    card("Production specification package", `<ul class="gs-pack">
      ${pack("OUT-001", "Flow control algorithm", "rev B")}${pack("OUT-002", "Pump housing assembly", "rev D")}${pack("OUT-003", "Pump firmware", "v2.4.1")}
      ${pack("OUT-004", "Main board BOM", "rev A")}${pack("OUT-005", "Front panel label", "rev B")}${pack("OUT-006", "Occlusion test method", "rev A")}
      ${pack("OUT-007", "Pairing service", "v1.3.0")}${pack("OUT-008", "Fluid path materials", "rev A")}${pack("OUT-009", "Door interlock module", "v1.0.0")}</ul>`, "<span>9 outputs</span>"),
    `<div class="gs-ct">Outcome and approval<span>0 of 3 signed</span></div>
    ${seg(["Ready", "Pending", "Hold"], 0, "ok")}
    ${note("Hold needs a CAPA or nonconformance link.")}
    <ul class="gs-signers">
      ${attendee("LO", "Quality", st("wip", "Your turn"))}
      ${attendee("TB", "Design Lead", st("", "Waiting"))}
      ${attendee("PN", "Project Manager", st("", "Waiting"))}
    </ul>
    <div class="gs-sign">
      ${field("Password", "••••••••••", "focus")}
      ${btn("Sign package", "pen")}
    </div>
    ${note("The last signature freezes these versions. Later changes go through change control.")}`
  );

  /* ---------- Traceability ---------- */
  const TIERS = ["User need", "Input", "Risk", "Output", "Verification", "Validation"];
  const trace = (cls, cells, s) => [cls, [...cells.map((c) => (c ? ids(c) : "<span>—</span>")), s]];
  const done = st("ok", "Complete");
  const traceMatrix = page(
    "Live traceability matrix with six tiers: user need, input, risk, output, verification and validation. Each row is one chain, with several links stacked in a cell. The UN-003 row is highlighted and the others are dimmed.",
    "trace",
    top("Traceability matrix", "", `${PROJ} · Generated from links`, `${seg(["All chains", "Gaps 1"], 0)}`),
    table([...TIERS, "Status"], [
      trace("dim", ["UN-001", "REQ-001", "HAZ-001", "OUT-001 OUT-003", "VER-001 VER-008", "VAL-001"], done),
      trace("dim", ["UN-002", "REQ-003 REQ-010", "HAZ-007", "OUT-005", "VER-006", "VAL-002"], done),
      trace("sel", ["UN-003", "REQ-005", "HAZ-003", "OUT-002", "VER-003", "VAL-003"], done),
      trace("dim", ["UN-004", "REQ-002 REQ-009", "HAZ-002", "OUT-003 OUT-006", "VER-002 VER-008", "VAL-002"], done),
      trace("dim", ["UN-005", "REQ-006", "HAZ-004 HAZ-006", "OUT-007", "VER-005", ""], st("bad", "Gap")),
      trace("dim", ["UN-006", "REQ-004", "HAZ-005", "OUT-004", "VER-004", "VAL-004"], done)
    ], "matrix")
  );

  const gap = (path, missing, title, gate, action) => `<li class="gs-card"><div class="gs-ct"><div>${title}<small>Blocks the ${gate} gate</small></div>${btn(action, "arrow", "ghost")}</div>
    <div class="gs-chain">${path.split(" ").map(id).join(ic("arrow"))}${ic("arrow")}<span class="gs-hole">${missing}</span></div></li>`;
  const traceGaps = page(
    "Traceability matrix in gap mode, showing three broken chains. Each names the missing link, the gate it blocks and a button that opens the record to fix.",
    "trace",
    top("Traceability matrix", "", `${PROJ} · Updated just now`, seg(["All chains", "Gaps 3"], 1)),
    `${banner("bad", "info", "3 chains are broken. The count updates as you add links.")}
    <ul class="gs-gaps">
      ${gap("UN-004 REQ-011", "No output", "REQ-011 has no output", "Outputs", "Open REQ-011")}
      ${gap("UN-006 REQ-004 HAZ-005 OUT-004", "No verification", "OUT-004 is not verified", "V&amp;V", "Open OUT-004")}
      ${gap("UN-005 REQ-006 HAZ-004 OUT-007 VER-005", "No validation", "UN-005 is not validated", "Transfer", "Open UN-005")}
    </ul>`
  );

  const printRow = (cells) => `<tr>${cells.map((c) => `<td>${c.replace(/ /g, "<br>")}</td>`).join("")}</tr>`;
  const traceExport = withPanel(
    "Print layout of the traceability matrix beside the export panel. The panel offers print and export, and lists the matrix snapshots stored with each Design History File version.",
    "trace",
    top("Print and snapshot", "", PROJ),
    `<div class="gs-paper"><div class="gs-paper-h"><b>Traceability matrix</b><span>DP-2026-0014<br>DHF version 4</span></div>
      <table><thead><tr>${["Need", "Input", "Risk", "Output", "Verif.", "Valid."].map((t) => `<th>${t}</th>`).join("")}</tr></thead><tbody>
      ${printRow(["UN-001", "REQ-001", "HAZ-001", "OUT-001 OUT-003", "VER-001", "VAL-001"])}
      ${printRow(["UN-002", "REQ-003 REQ-010", "HAZ-007", "OUT-005", "VER-006", "VAL-002"])}
      ${printRow(["UN-003", "REQ-005", "HAZ-003", "OUT-002", "VER-003", "VAL-003"])}
      ${printRow(["UN-004", "REQ-002 REQ-009", "HAZ-002", "OUT-003 OUT-006", "VER-002", "VAL-002"])}
      ${printRow(["UN-005", "REQ-006", "HAZ-004 HAZ-006", "OUT-007", "VER-005", "VAL-005"])}
      ${printRow(["UN-006", "REQ-004", "HAZ-005", "OUT-004", "VER-004", "VAL-004"])}
      </tbody></table><div class="gs-paper-f"><span>Generated 18 Jun 2027</span><span>Page 1 of 1</span></div></div>`,
    `<div class="gs-ct">Export</div>
    <div class="gs-stack">${field("Format", "PDF for submission", "sel")}
    <div class="gs-row gs-fill">${btn("Print", "", "ghost")}${btn("Export", "down")}</div></div>
    <div class="gs-ct gs-gapt">DHF snapshots</div>
    <ul class="gs-vers">
      <li class="on"><b>Version 4</b>${st("ok", "Current")}<small>18 Jun 2027 · 6 chains, no gaps</small></li>
      <li><b>Version 3</b><small>28 May 2027 · 6 chains, no gaps</small></li>
      <li><b>Version 2</b><small>12 Mar 2027 · Before V&amp;V</small></li>
    </ul>
    ${note("Snapshots are frozen with their DHF version.", "lock")}`
  );

  /* ---------- Post-Market Surveillance ---------- */
  const TO_JUNE = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const TO_MARCH = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
  /* One series per chart. Bars over the trigger turn red, and the trigger line is labelled. */
  const bars = (months, values, max, trigger, h = 74) => `<div class="gs-plot" style="height:${h}px">
      ${trigger ? `<div class="gs-trig" style="bottom:${(trigger / max) * 100}%"><span>Trigger ${trigger.toFixed(2)}</span></div>` : ""}
      ${values.map((v) => `<i class="${trigger && v > trigger ? "hi" : ""}" style="height:${(v / max) * 100}%"></i>`).join("")}</div>
    <div class="gs-x">${months.map((m) => `<span>${m}</span>`).join("")}</div>`;
  const trend = (title, value, unit, chart, source, tag) => `<div class="gs-card gs-trend"><div class="gs-ct">${title}${tag}</div><div class="gs-big">${value}<small>${unit}</small></div>${chart}<div class="gs-src">${ic("data")}<small>${source}<br>Refreshed 31 Mar 2028</small></div></div>`;
  const pmsOverview = page(
    "Post-market monitoring for part number VP-200-US. Three cards show monthly complaints, CAPAs and vigilance reports with their source module and last refresh. The refresh cadence is every three months, with a manual refresh button.",
    "pulse",
    top("Post-market monitoring", st("wip", "Ongoing"), `${PROJ} · No gate review`, btn("Refresh now", "loop")),
    `<div class="gs-bar-row"><div class="gs-row">${field("Part number", "VP-200-US", "sel")}</div><div class="gs-f">Automatic refresh${seg(["Every 3 months", "Every 6 months"], 0)}</div></div>
    <div class="gs-3">
      ${trend("Complaints", "0.10", "occlusion alarms per 1,000 units", bars(TO_MARCH, [0.04, 0.05, 0.05, 0.06, 0.08, 0.1], 0.2, 0.15), "Complaints module", st("ok", "Within"))}
      ${trend("CAPA", "1", "design-related, this month", bars(TO_MARCH, [0, 1, 0, 1, 0, 1], 3), "CAPA module", st("ok", "Within"))}
      ${trend("Vigilance", "0", "reportable events, this month", bars(TO_MARCH, [0, 0, 0, 0, 0, 0], 3), "PMS module", st("ok", "Within"))}
    </div>
    ${card("", `<div class="gs-by">${ic("doc")}<div>${two("PMS report and PSUR", "Linked from Document Control")}</div>${id("DOC-0612")}</div>`)}`
  );

  const pmsFlag = page(
    "A red design flag banner on the project says occlusion alarms passed the trigger. A chart shows June at 0.18 against a trigger of 0.15. A draft design change is linked to the signal, and three people were notified in the app and by email.",
    "pulse",
    top("Post-market monitoring", st("wip", "Ongoing"), PROJ),
    `${banner("bad tall", "flag", "<b>Design flag: re-evaluation required.</b> Occlusion alarms passed the trigger in June.", btn("Start design change", "loop"))}
    <div class="gs-split wide">
      ${card("Occlusion alarms", `<div class="gs-big">0.18<small>per 1,000 units in June</small></div>${bars(TO_JUNE, [0.06, 0.08, 0.1, 0.12, 0.15, 0.18], 0.2, 0.15, 150)}
        <div class="gs-src">${ic("data")}<small>Complaints module · Refreshed 30 Jun 2028</small></div>`, st("bad", "Above trigger"))}
      <div class="gs-stack">
        ${card("The change will include", kv([["Reason", "Trend signal"], ["Signal", ids("FLG-004")], ["Affects", ids("OUT-003 HAZ-002")]]))}
        ${card("Team notified", `<ul class="gs-signers compact">${attendee("PN", "Project Manager")}${attendee("TB", "Design Lead")}${attendee("DW", "Risk Manager")}</ul>${note("Sent in the app and by email.", "bell")}`)}
      </div>
    </div>`
  );

  const evidence = (name, sub, n, cls = "") => `<li><div>${two(name, sub)}</div><b class="${cls}">${n}</b></li>`;
  const pmsReview = withPanel(
    "Periodic risk and PMS review, pre-filled with complaints, vigilance reports, trends and PMCF findings since the last review. The outcome is Update required. Signing will draft a linked design change.",
    "pulse",
    top("Periodic review", st("rev", "Under Review"), "<b>PMR-002</b> · Jan to Jun 2028"),
    `${card("Since the last review", `<ul class="gs-evi">
      ${evidence("Complaints", "Occlusion alarms lead the list", 14)}
      ${evidence("Vigilance reports", "None reportable", 0)}
      ${evidence("Trends above trigger", "Occlusion alarms, June", 1, "bad")}
      ${evidence("PMCF findings", "Alarm wording unclear to new staff", 1)}</ul>`, "<span>Filled in automatically</span>")}
    ${card("Risk file", `<div class="gs-by">${id("HAZ-002")}<div>${two("Undetected downstream occlusion", "Affected by this trend")}</div></div>`)}`,
    `<div class="gs-ct">Outcome and signature</div>
    <ul class="gs-opts one">${option("No change")}${option("Update required", "on")}</ul>
    <div class="gs-draft">${ic("loop")}<div>${two("Design change DCH-003", "Drafted when you sign, linked to this review")}</div></div>
    <div class="gs-sign">
      ${field("Meaning of signature", "Approval: I approve this record", "sel")}
      ${field("Password", "••••••••••", "focus")}
      ${btn("Sign review", "pen")}
    </div>
    ${note("21 CFR Part 11 electronic signature.")}`
  );

  window.CASE_SCREENS = {
    "planning-plan-overview": planOverview,
    "planning-approvers": approvers,
    "planning-signoff": signoff,
    "inputs-register": inputsRegister,
    "inputs-coverage": inputsCoverage,
    "inputs-review-flag": inputsFlag,
    "outputs-register": outputsRegister,
    "outputs-linking": outputsLinking,
    "outputs-locked": outputsLocked,
    "verification-protocol": verProtocol,
    "verification-runs": verRuns,
    "verification-fail": verFail,
    "validation-tabs": valTabs,
    "validation-protocol": valProtocol,
    "validation-coverage": valCoverage,
    "risk-inline-capture": riskCapture,
    "risk-log": riskLog,
    "risk-signoff": riskSignoff,
    "transfer-overview": transferOverview,
    "transfer-readiness": transferReadiness,
    "transfer-freeze": transferFreeze,
    "traceability-matrix": traceMatrix,
    "traceability-gaps": traceGaps,
    "traceability-export": traceExport,
    "pms-overview": pmsOverview,
    "pms-design-flag": pmsFlag,
    "pms-periodic-review": pmsReview
  };
})();
