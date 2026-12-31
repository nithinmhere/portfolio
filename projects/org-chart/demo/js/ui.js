"use strict";

/* ═════════════════════════════ State ═════════════════════════════
   db: the organization, saved in this browser. ui: what is on screen, not saved. */

const STORAGE_KEY = "medtech-org-chart-v1";
let db = loadData();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (["departments", "titles", "users", "positions", "assignments"].every(key => Array.isArray(saved?.[key]))) return saved;
  } catch { /* no storage, or damaged data: start fresh */ }
  return newData();
}
function saveData() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch { /* private window: keep working in memory */ }
}

const newUi = role => ({
  role,
  tab: 0,                                   // index among the visible tabs
  loaded: new Set(),                        // tabs whose loading state has been shown
  positions: { q: "", titleId: "" },
  assignments: { q: "", posId: "" },
  roles: { posId: null, draft: null, q: "", roleQ: "", only: "", open: new Set() },
  chart: { deptId: "", format: "" },
});
let ui = newUi("super");

/* ═════════════════════════════ Small helpers ═════════════════════════════
   Functions returning html escape every value that comes from data. */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const nameOf = (list, id) => Logic.find(db[list], id)?.name ?? "";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dateText(day) {
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const AVATAR_TONES = ["violet", "blue", "green", "orange", "teal", "pink"];
function avatar(name, size = "") {
  const initials = name.split(" ").map(word => word[0]).slice(0, 2).join("");
  const sum = [...name].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  return `<span class="avatar ${size} av-${AVATAR_TONES[sum % AVATAR_TONES.length]}" aria-hidden="true">${esc(initials)}</span>`;
}

const chip = (text, tone = "") => `<span class="chip ${tone}">${esc(text)}</span>`;
const codeChip = code => `<span class="code">${esc(code)}</span>`;

function button(label, act, { kind = "", iconName = "", data = {}, disabled = false, type = "button" } = {}) {
  const attrs = Object.entries(data).map(([key, value]) => ` data-${key}="${esc(value)}"`).join("");
  return `<button type="${type}" class="btn ${kind}"${act ? ` data-act="${act}"` : ""}${attrs}${disabled ? " disabled" : ""}>${iconName ? icon(iconName) : ""}${esc(label)}</button>`;
}
function iconButton(label, act, iconName, id, cls = "") {
  return `<button type="button" class="icon-btn ${cls}" data-act="${act}" data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}">${icon(iconName)}</button>`;
}
function searchField(id, label, value) {
  return `<label class="search">${icon("search")}<span class="sr">${esc(label)}</span><input class="input" type="search" id="${id}" placeholder="${esc(label)}" value="${esc(value)}" autocomplete="off"></label>`;
}
// items: [{ id, name }]
function options(items, value, first = null) {
  return (first === null ? "" : `<option value="">${esc(first)}</option>`)
    + items.map(item => `<option value="${esc(item.id)}"${String(item.id) === String(value ?? "") ? " selected" : ""}>${esc(item.name)}</option>`).join("");
}
function field(name, label, control, { required = false, hint = "", cls = "" } = {}) {
  return `<div class="field ${cls}" data-field="${name}"><label for="f-${name}">${esc(label)}${required ? '<span class="req" aria-hidden="true"> *</span>' : ""}</label>${control}<p class="error" id="e-${name}" hidden></p>${hint ? `<p class="hint">${esc(hint)}</p>` : ""}</div>`;
}
function emptyState(title, action = "") {
  return `<div class="empty"><img src="assets/img/empty-state.svg" alt="" width="96" height="77"><p>${esc(title)}</p>${action}</div>`;
}
function skeleton(rows = 6) {
  return `<div class="skeleton" role="status"><span class="sr">Loading</span>${"<i></i>".repeat(rows)}</div>`;
}

// Replaces html but keeps the focused control, its caret and the scroll position of [data-scroll] areas.
function swap(root, html) {
  const active = root.contains(document.activeElement) && document.activeElement.id ? document.activeElement : null;
  const id = active?.id;
  let caret = null;
  try { caret = active?.selectionStart ?? null; } catch { /* not a text field */ }
  const scrolls = $$("[data-scroll]", root).map(el => [el.dataset.scroll, el.scrollTop]);
  root.innerHTML = html;
  scrolls.forEach(([key, top]) => { const el = $(`[data-scroll="${key}"]`, root); if (el) el.scrollTop = top; });
  const next = id && document.getElementById(id);
  if (next) {
    next.focus({ preventScroll: true });
    if (caret !== null) try { next.setSelectionRange(caret, caret); } catch { /* not a text field */ }
  }
}

/* ═════════════════════════════ Toasts ═════════════════════════════ */

let toastTimer;
function toast(message, tone = "ok") {
  const root = $("#toast-root");
  root.innerHTML = `<div class="toast ${tone}">${icon(tone === "ok" ? "checkCircle" : "alert")}<span>${esc(message)}</span></div>`;
  placeToasts();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { root.innerHTML = ""; }, tone === "ok" ? 3500 : 6000);
}
// An open dialog covers the page, so messages move inside it.
function placeToasts() {
  const root = $("#toast-root");
  const host = $$("dialog[open]").at(-1) ?? document.body;
  if (root.parentElement !== host) host.append(root);
}

/* ═════════════════════════════ Menus ═════════════════════════════ */

function openMenu(anchor, html, label) {
  const menu = document.createElement("div");
  menu.className = "menu";
  menu.popover = "auto"; // closes on Escape and on a click outside
  menu.setAttribute("role", "group");
  menu.setAttribute("aria-label", label);
  menu.innerHTML = html;
  anchor.after(menu); // next in tab order
  menu.addEventListener("toggle", event => { if (event.newState === "closed") menu.remove(); });
  menu.showPopover();
  const at = anchor.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = menu;
  menu.style.left = `${Math.max(8, Math.min(at.left, innerWidth - w - 8))}px`;
  menu.style.top = `${at.bottom + h + 8 > innerHeight ? Math.max(8, at.top - h - 6) : at.bottom + 6}px`;
  return menu;
}
const closeMenus = () => $$(".menu").forEach(menu => menu.hidePopover());

/* ═════════════════════════════ Dialogs ═════════════════════════════
   render(ctx) returns { title, body, foot, sub? }. ctx stays on the element, so actions can read it. */

function openDialog(render, ctx = {}, { wide = false, onClose } = {}) {
  closeMenus();
  const dlg = document.createElement("dialog");
  dlg.className = `dialog${wide ? " wide" : ""}`;
  dlg.setAttribute("aria-labelledby", `d-title-${++openDialog.count}`);
  Object.assign(dlg, { ctx, render, titleId: `d-title-${openDialog.count}` });
  dlg.addEventListener("close", () => {
    document.body.append($("#toast-root"));
    dlg.remove();
    placeToasts();
    onClose?.(dlg.returnValue);
  });
  document.body.append(dlg);
  refreshDialog(dlg);
  dlg.showModal();
  ($("[autofocus]", dlg) ?? $("h2", dlg)).focus();
  return dlg;
}
openDialog.count = 0;

function refreshDialog(dlg) {
  const { title, sub = "", body, foot, form } = dlg.render(dlg.ctx);
  const tag = form ? `form data-form="${form}" novalidate` : "div";
  const hadToasts = dlg.contains($("#toast-root"));
  if (hadToasts) document.body.append($("#toast-root"));
  swap(dlg, `<${tag} class="dialog-in">
    <header><div><h2 id="${dlg.titleId}" tabindex="-1">${esc(title)}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
      <button type="button" class="icon-btn plain" data-act="close" aria-label="Close">${icon("x")}</button></header>
    <div class="dialog-body" data-scroll="dialog">${body}</div>
    <footer>${foot}</footer></${form ? "form" : "div"}>`);
  if (hadToasts) placeToasts();
}

function confirmBox({ title, text, ok, danger = false, cancel = "Cancel" }) {
  return new Promise(resolve => {
    openDialog(() => ({
      title,
      body: `<p>${esc(text)}</p>`,
      foot: button(cancel, "close") + button(ok, "confirm-ok", { kind: danger ? "danger" : "primary" }),
    }), {}, { onClose: value => resolve(value === "ok") });
  });
}

// A message goes away as soon as its field is changed. The assign dialog manages its own "primary" message.
function clearError(target) {
  const el = target.closest(".field");
  const control = el && $("[aria-invalid]", el);
  if (!control) return;
  control.removeAttribute("aria-invalid");
  control.removeAttribute("aria-describedby");
  $(".error", el).hidden = true;
}

// Shows messages under the fields, or a toast when the change was refused. Returns true when saved.
function showResult(result, form) {
  $$(".field", form).forEach(el => {
    const message = result.errors?.[el.dataset.field];
    const note = $(".error", el);
    const control = $(`#f-${el.dataset.field}`, el);
    if (!note || !control) return;
    note.hidden = !message;
    note.textContent = message ?? "";
    control.toggleAttribute("aria-invalid", Boolean(message));
    if (message) control.setAttribute("aria-describedby", note.id);
    else control.removeAttribute("aria-describedby");
  });
  if (result.errors) $("[aria-invalid]", form)?.focus();
  if (result.error) toast(result.error, "bad");
  return Boolean(result.ok);
}

/* ═════════════════════════════ Registries ═════════════════════════════
   act: data-act clicks. submit: data-form forms. Each screen file adds its own. */

const act = {};
const submit = {};
