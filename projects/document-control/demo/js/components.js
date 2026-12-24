"use strict";

/* ═════════════════════════════ Shared render pieces ═════════════════════════════
   Small functions returning HTML strings. Every value that comes from data is
   passed through esc(); arguments documented as "html" are expected to be safe. */

function dataAttrs(values = {}) {
  return Object.entries(values).map(([key, value]) => `data-${key}="${esc(value)}"`).join(" ");
}

function typeStyle(type) {
  return TYPE_STYLES[type?.code] ?? { icon: "file", tone: hashTone(type?.code ?? "", TYPE_TONES) };
}

function statusChip(status) {
  const meta = STATUS_META[status] ?? STATUS_META.DRAFT;
  return `<span class="chip tone-${meta.tone}">${icon(meta.icon)}${esc(STATUS_LABELS[status] ?? status)}</span>`;
}

function statusPill(status) {
  const meta = STATUS_META[status] ?? STATUS_META.DRAFT;
  return `<span class="pill solid tone-${meta.tone}">${esc(STATUS_LABELS[status] ?? status)}</span>`;
}

// Document number chip with a lock when the version can no longer be edited.
function idCell(doc, v) {
  const locked = v && v.status !== "DRAFT";
  const lockTitle = v && isControlled(v) ? "Controlled: changes need a change request" : "Locked for editing";
  return `<span class="id-cell"><span class="id-chip">${esc(doc.number)}</span><span class="lock ${locked ? "" : "off"}" ${locked ? `title="${lockTitle}"` : 'aria-hidden="true"'}>${icon("lock", "sm")}</span></span>`;
}

function typeChip(type) {
  return `<span class="type-chip">${icon(typeStyle(type).icon)}${esc(type?.name ?? "—")}</span>`;
}

function versionChip(version) {
  return `<span class="mono-chip">v${esc(version)}</span>`;
}

function avatar(name, size = "") {
  return `<span class="avatar ${size} av-${hashTone(name, AVATAR_TONES)}" aria-hidden="true">${esc(initials(name))}</span>`;
}

function personCell(name, title = "") {
  return `<span class="people-cell" ${title ? `title="${esc(title)}"` : ""}>${avatar(name, "xs")}${esc(name)}</span>`;
}

// Author above approver, in one table cell.
function peopleStack(author, approver) {
  return `<div class="people-stack">${personCell(author, "Author")}${personCell(approver, "Approver")}</div>`;
}

function emptyState(text) {
  return `<div class="empty"><img src="assets/img/empty-state.svg" alt="" width="108" height="86">${esc(text)}</div>`;
}

function dataTable(columns, rows, emptyText, rowClass = () => "") {
  const head = columns.map(col => `<th class="${col.cls ?? ""}" scope="col">${col.h}</th>`).join("");
  const body = rows.length
    ? rows.map(row => `<tr class="${rowClass(row)}">${columns.map(col => `<td class="${col.cls ?? ""}">${col.cell(row)}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${columns.length}">${emptyState(emptyText)}</td></tr>`;
  return `<div class="table-wrap"><table class="table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// sub: optional html shown under the title.
function titleCell(doc, v, action = "open-doc", sub = "") {
  return `<button type="button" class="title-link ${v.title ? "" : "untitled"}" data-act="${action}" data-doc="${doc.id}" data-version="${v.id}">${esc(v.title || "Untitled document")}</button>
    ${sub ? `<div class="sub">${sub}</div>` : ""}`;
}

// crumbs: [{ label (html), act?, data? }]; the last one is the current page.
function renderCrumbs(crumbs) {
  const items = crumbs.map((crumb, index) => {
    const last = index === crumbs.length - 1;
    const item = last
      ? `<span class="current" aria-current="page">${crumb.label}</span>`
      : `<button type="button" data-act="${crumb.act}" ${dataAttrs(crumb.data)}>${index === 0 ? icon("arrowLeft", "sm") : ""}${crumb.label}</button>`;
    return (index ? `<span class="sep" aria-hidden="true">/</span>` : "") + item;
  });
  return `<nav class="crumbs" aria-label="Breadcrumb">${items.join("")}</nav>`;
}

// All arguments are html.
function pageHead({ crumbs = [], title, pill = "", subtitle = "", actions = "" }) {
  return `
    ${crumbs.length ? renderCrumbs(crumbs) : ""}
    <header class="page-head">
      <div class="page-title">
        <div class="title-row"><h1>${title}</h1>${pill}</div>
        ${subtitle ? `<p class="subtitle">${subtitle}</p>` : ""}
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ""}
    </header>`;
}

function subtitle(parts) {
  return parts.filter(Boolean).join('<span class="dot" aria-hidden="true">·</span>');
}

// Status banner, as in Design Control. title/text/hint are plain text; actions is html.
function banner({ tone = "violet", iconName = "info", title = "", text = "", hint = "", actions = "", id = "" }) {
  const heading = /[.!?…]$/.test(title) ? title : `${title}.`;
  return `
    <div class="banner ${tone === "violet" ? "" : `tone-${tone}`}" ${id ? `id="${id}"` : ""}>
      ${icon(iconName)}
      <div class="banner-text">
        ${title ? `<b data-banner-title>${esc(heading)}</b>` : ""} ${esc(text)}
        ${hint ? `<div class="banner-hint">${esc(hint)}</div>` : ""}
      </div>
      ${actions ? `<div class="banner-actions">${actions}</div>` : ""}
    </div>`;
}

function newDocButton(typeId = "") {
  return `<button type="button" class="btn btn-primary" data-act="new-document" ${typeId ? `data-type="${esc(typeId)}"` : ""}>${icon("plus")}New document</button>`;
}

function searchField(filterKey, placeholder) {
  return `<label class="search">${icon("search")}<span class="sr-only">${esc(placeholder)}</span>
    <input class="input" type="search" data-filter="${filterKey}" placeholder="${esc(placeholder)}" value="${esc(ui.filters[filterKey])}"></label>`;
}

// options: [{ value, label (html), count? }]
function segmented(options, value, act) {
  return `<div class="segmented" role="group">${options.map(opt => `
    <button type="button" class="${opt.value === value ? "active" : ""}" aria-pressed="${opt.value === value}" data-act="${act}" data-value="${esc(opt.value)}">
      ${opt.label}${opt.count !== undefined ? `<span class="n">${opt.count}</span>` : ""}
    </button>`).join("")}</div>`;
}

function selectOptions(options, value, placeholder) {
  const first = placeholder ? `<option value="">${esc(placeholder)}</option>` : "";
  return first + options.map(opt => `<option value="${esc(opt.value)}" ${String(opt.value) === String(value) ? "selected" : ""}>${esc(opt.label)}</option>`).join("");
}

function footNote(html) {
  return `<p class="foot-note">${icon("info")}<span>${html}</span></p>`;
}

function fileBadge(name, size = "") {
  const kind = fileKind(name);
  return `<span class="file-badge ${size} k-${esc(kind.toLowerCase())}" aria-hidden="true">${esc(kind)}</span>`;
}

// actions: html of the buttons at the end of the row.
function fileRow(file, actions = "") {
  return `
    <div class="file-row">
      ${fileBadge(file.name)}
      <div class="grow"><div class="file-name">${esc(file.name)}</div><div class="file-meta">${esc(file.size)}</div></div>
      ${actions}
    </div>`;
}

function fileInline(name) {
  return `<span class="file-inline">${fileBadge(name, "sm")}<span>${esc(name)}</span></span>`;
}

function numberCallout(number, label = "Number preview") {
  return `<div class="number-callout"><span class="label">${icon("hash", "sm")}${esc(label)}</span><span class="number-preview">${esc(number)}</span></div>`;
}
