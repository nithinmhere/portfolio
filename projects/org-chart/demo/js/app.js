"use strict";

/* ═════════════════════════════ Tabs and page ═════════════════════════════ */

const TABS = [
  { key: "positions", label: "Position Setup", note: "Define positions & departments", roles: ["super"],
    title: "Position setup", sub: "Every position, its place in the organization and who holds it.", toolbar: positionsToolbar, body: positionsBody },
  { key: "roles", label: "Role Assignment", note: "Assign module roles per position", roles: ["super"],
    title: "Role assignment", sub: "People get the roles of the positions they hold.", body: rolesBody },
  { key: "assignments", label: "User Assignment", note: "Map users to positions", roles: ["super"],
    title: "User assignment", sub: "One primary position per user, and any number of secondary ones.", toolbar: assignmentsToolbar, body: assignmentsBody },
  { key: "chart", label: "Org Chart View", note: "Visual hierarchy & reporting", roles: ["super", "admin"],
    title: "Org chart", sub: "Rows follow the approval level, lines follow who reports to whom.", toolbar: chartToolbar, body: chartBody, mounted: mountChart },
];
const visibleTabs = () => TABS.filter(tab => tab.roles.includes(ui.role));
const currentTab = () => visibleTabs()[ui.tab] ?? visibleTabs()[0];

const RAIL = ["dashboard", "inbox", "wrench", "fileText", "layers", "graduation", "org", "|", "gear"];

function renderChrome() {
  $("#rail-root").innerHTML = RAIL.map(name => (name === "|" ? '<i class="grow"></i>' : `<span class="${name === "org" ? "on" : ""}">${icon(name)}</span>`)).join("");
  const account = ACCOUNTS.find(a => a.role === ui.role);
  const name = nameOf("users", account.userId);
  $("#topbar-root").innerHTML = `
    <div class="brand"><img src="assets/medtech-mark.svg" alt="" width="30" height="30"><div><b>Medtech</b><small>Organization</small></div></div>
    <p class="path"><span>Organization Settings</span>${currentTab() ? `<i>/</i><b>${currentTab().label}</b>` : ""}</p>
    <button type="button" class="account" data-act="account" aria-haspopup="true" aria-label="Acting as ${esc(name)}, ${esc(account.label)}. Switch person or reset the demo.">
      <span class="account-text"><small>Acting as ${esc(account.label.toLowerCase())}</small><b>${esc(name)}</b></span>${avatar(name)}${icon("chevronDown")}</button>`;
}

function renderCounts() {
  const m = Logic.metrics(db);
  const ready = ui.loaded.size > 0; // hidden until the counts load
  return `<dl class="counts${ready ? "" : " loading"}">${[["Total", m.total], ["Filled", m.filled], ["Vacant", m.vacant], ["Utilization", `${m.utilization}%`]]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function render() {
  renderChrome();
  const tab = currentTab();
  const main = $("#main-root");
  document.title = `${tab?.label ?? "Home"} · Organizational Charts`;
  if (!tab) {
    main.innerHTML = `<div class="blocked">${icon("info", "big")}<h1>You do not have access to this page</h1>
      <p>Organizational Charts is open to admins only. In the full product, ${esc(nameOf("users", ACCOUNTS.find(a => a.role === ui.role).userId))} would be sent to the home page.</p>
      ${button("Act as super admin", "act-as", { kind: "primary", data: { role: "super" } })}</div>`;
    return;
  }
  const tabs = visibleTabs();
  swap(main, `
    <header class="hero"><div><h1>Organizational Charts</h1><p>Positions, roles and reporting lines for an ISO 13485:2016 quality system.</p></div>${renderCounts()}</header>
    <nav class="tabs" aria-label="Organization settings">${tabs.map((t, i) => `<a href="#n=${i}" id="tab-${t.key}"${t === tab ? ' aria-current="page"' : ""}><b>${t.label}</b><small>${esc(t.note)}</small></a>`).join("")}</nav>
    ${tabs.length > 1 ? `<label class="tab-select"><span class="sr">Section</span><select class="input" id="tab-select">${tabs.map((t, i) => `<option value="${i}"${t === tab ? " selected" : ""}>${t.label}</option>`).join("")}</select></label>` : ""}
    <section class="tab" aria-labelledby="tab-title">
      <header class="tab-head"><div><h2 id="tab-title">${tab.title}</h2><p>${tab.sub}</p></div>${tab.toolbar ? `<div class="toolbar" id="toolbar"></div>` : ""}</header>
      <div id="tab-body"></div>
    </section>`);
  renderToolbar();
  renderBody();
}
function renderToolbar() {
  const tab = currentTab();
  if (tab?.toolbar) swap($("#toolbar"), tab.toolbar());
}
function renderBody() {
  const tab = currentTab();
  const body = $("#tab-body");
  if (!ui.loaded.has(tab.key)) {
    // The demo has no server. A short pause shows the loading state once per tab.
    body.innerHTML = tab.key === "chart" ? '<div class="canvas wait" role="status"><i class="spinner"></i><span class="sr">Loading</span></div>' : skeleton();
    const at = ui;
    setTimeout(() => {
      if (ui !== at) return;
      ui.loaded.add(tab.key);
      if (currentTab() !== tab) return;
      $(".counts")?.classList.remove("loading");
      renderBody();
    }, 350);
    return;
  }
  swap(body, tab.body());
  tab.mounted?.();
}

// After every change: save, redraw everything that could have changed, tell the user.
function changed(message) {
  if (!Logic.position(db, ui.assignments.posId)) ui.assignments.posId = "";
  // Role ticks that were not saved survive changes made elsewhere; saved ones are read again.
  const { r, p } = rolesState();
  if (p && !rolesChanged()) r.draft = null;
  saveData();
  render();
  syncHash();
  toast(message);
}

/* ═════════════════════════════ Address ═════════════════════════════
   index.html#n=2&pid=p5 is the demo's version of /organization-settings?n=2&pid=...
   After # it also works when the page is opened from disk. */

function readHash() {
  const params = new URLSearchParams(location.hash.slice(1) || location.search);
  ui.tab = Math.max(0, Math.min(Number.parseInt(params.get("n"), 10) || 0, visibleTabs().length - 1));
  if (params.has("pid")) ui.assignments.posId = nameOf("positions", params.get("pid")) ? params.get("pid") : "";
  if (params.has("jt")) ui.positions.titleId = nameOf("titles", params.get("jt")) ? params.get("jt") : "";
}
function hashFor() {
  const params = new URLSearchParams({ n: ui.tab });
  const key = currentTab()?.key;
  if (key === "assignments" && ui.assignments.posId) params.set("pid", ui.assignments.posId);
  if (key === "positions" && ui.positions.titleId) params.set("jt", ui.positions.titleId);
  return `#${params}`;
}
const syncHash = () => history.replaceState(null, "", hashFor());

function go(key) {
  ui.tab = Math.max(0, visibleTabs().findIndex(tab => tab.key === key));
  history.pushState(null, "", hashFor());
  render();
  scrollTo(0, 0);
}
addEventListener("hashchange", () => {
  $$("dialog").forEach(dlg => dlg.close());
  readHash();
  syncHash();
  render();
});

/* ═════════════════════════════ Acting as, and demo data ═════════════════════════════ */

act.account = el => openMenu(el, `<p class="menu-title">Act as</p>
  ${ACCOUNTS.map(a => `<button type="button" class="menu-item" data-act="act-as" data-role="${a.role}"${a.role === ui.role ? ' aria-current="true"' : ""}>${avatar(nameOf("users", a.userId), "sm")}<span><b>${a.label}</b><small>${esc(nameOf("users", a.userId))}. ${a.note}.</small></span>${a.role === ui.role ? icon("check") : ""}</button>`).join("")}
  <p class="menu-title line">Demo data</p>
  <button type="button" class="menu-item" data-act="demo-data" data-kind="sample"><span><b>Reset to sample data</b><small>16 positions, 16 users</small></span></button>
  <button type="button" class="menu-item" data-act="demo-data" data-kind="empty"><span><b>Start with an empty organization</b><small>Departments, users and roles only</small></span></button>`, "Account and demo options");

function restart(role) {
  const { loaded } = ui;
  ui = Object.assign(newUi(role), { loaded });
  syncHash();
  render();
  scrollTo(0, 0);
}
const leaveRoles = async () => !rolesChanged() || confirmBox({ title: "Discard unsaved changes?", text: `The role changes for ${nameOf("positions", ui.roles.posId)} have not been saved.`, ok: "Discard changes", cancel: "Keep editing", danger: true });

act["act-as"] = async el => {
  const { role } = el.dataset;
  closeMenus();
  if (role === ui.role || !await leaveRoles()) return;
  restart(role);
};
act["demo-data"] = async el => {
  const empty = el.dataset.kind === "empty";
  if (!await confirmBox({ title: empty ? "Start with an empty organization?" : "Reset to sample data?", text: "This replaces every change you made in this demo.", ok: empty ? "Start empty" : "Reset", danger: true })) return;
  db = newData(empty);
  saveData();
  ui.loaded.clear();
  restart(ui.role);
  toast(empty ? "The organization is empty. Add a position to begin." : "Sample data restored.");
};

/* ═════════════════════════════ Events ═════════════════════════════ */

act.skip = () => $("#main-root").focus();
act.close = (el, dlg) => dlg.close();
act["confirm-ok"] = (el, dlg) => dlg.close("ok");

document.addEventListener("click", event => {
  const el = event.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const menu = event.target.closest(".menu");
  if (menu && !menu.contains(el)) return; // a menu inside a clickable row
  if (el.matches("a")) event.preventDefault();
  act[el.dataset.act](el, el.closest("dialog"));
});
document.addEventListener("submit", event => {
  event.preventDefault();
  submit[event.target.dataset.form](event.target, event.target.closest("dialog"));
});

document.addEventListener("input", event => {
  if (event.target.id !== "f-titleId") clearError(event.target); // a job title counts once it is picked
});

const onInput = {
  "pos-search": value => { ui.positions.q = value; renderBody(); },
  "pos-title": value => { ui.positions.titleId = value; syncHash(); renderBody(); },
  "asg-search": value => { ui.assignments.q = value; renderBody(); },
  "asg-pos": value => { ui.assignments.posId = value; syncHash(); renderBody(); },
  "tab-select": value => { location.hash = `n=${value}`; },
  "chart-format": value => { ui.chart.format = value; $("#chart-export").disabled = !value; },
  "chart-dept": value => { ui.chart.deptId = value; renderToolbar(); renderBody(); $("#canvas")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); },
};
$("#main-root").addEventListener("input", event => {
  const { id, value } = event.target;
  if (onInput[id]) onInput[id](value);
  else if (currentTab()?.key === "roles") rolesInput(event.target);
});

// The chart's detail panel closes on Escape and on a click outside it.
document.addEventListener("pointerdown", event => { if (!event.target.closest(".panel, .card")) closePanel(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && !$("dialog[open]")) closePanel(true); });

readHash();
syncHash();
render();
