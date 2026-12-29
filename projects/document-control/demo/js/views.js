"use strict";

/* ═════════════════════════════ Chrome: sidebar, acting-as, demo dock ═════════════════════════════ */

// Sidebar order. Only Document Control is part of this demo: it opens to its two pages.
const MODULES = [
  { name: "Dashboard", icon: "dashboard" },
  { name: "CAPA", icon: "refresh" },
  { name: "Document Control", icon: "fileText", current: true },
  { name: "Design Control", icon: "box" },
  { name: "Training", icon: "graduation" },
  { name: "Inbox", icon: "inbox" },
  { name: "Settings", icon: "sliders" },
];

function renderSidebar() {
  const m = metrics();
  const mine = actionCount();
  const onDrafts = state.tab === "drafts";
  const open = ui.navOpen;
  const page = (act, label, active, trailing) => `
    <button type="button" class="nav-item ${active ? "active" : ""}" data-act="${act}" ${active ? 'aria-current="page"' : ""}>
      <span class="label">${label}</span>${trailing}
    </button>`;

  const pages =
    page("go-home", "Controlled Docs", !onDrafts, `<span class="nav-count">${m.controlled}</span>`) +
    page("go-drafts", "Drafts &amp; Redline", onDrafts,
      mine
        ? `<span class="nav-badge" title="${mine} need${mine === 1 ? "s" : ""} you">${mine}</span>`
        : `<span class="nav-count">${m.draft + m.redline}</span>`);

  // While the group is closed, its heading carries the active style so the current module stays visible.
  document.getElementById("nav-root").innerHTML = MODULES.map(mod => mod.current ? `
    <button type="button" class="nav-item nav-module nav-parent ${open ? "" : "active"}" id="nav-parent" data-act="toggle-nav" aria-expanded="${open}" aria-controls="nav-pages">
      ${icon(mod.icon)}<span class="label">${esc(mod.name)}</span>${icon("chevronRight", "chev")}
    </button>
    <div class="nav-sub ${open ? "" : "closed"}" id="nav-pages" role="group" aria-label="${esc(mod.name)}">${pages}</div>` : `
    <button type="button" class="nav-item nav-module" data-act="module" data-name="${esc(mod.name)}">
      ${icon(mod.icon)}<span class="label">${esc(mod.name)}</span>
    </button>`).join("");
}

// Role switcher menu, shared by the sidebar and the top bar.
function rolePopover(cls = "") {
  const options = Object.entries(ROLES).map(([key, option]) => {
    const waiting = actionCount(key);
    const active = key === state.role;
    return `
      <button type="button" class="role-option ${active ? "active" : ""}" data-act="set-role" data-role="${key}" role="menuitemradio" aria-checked="${active}">
        ${avatar(option.person, "sm")}
        <span class="grow"><b>${esc(option.person)}</b><span class="small">${esc(option.label)}</span></span>
        ${waiting ? `<span class="flag" title="${waiting} waiting">${waiting}</span>` : ""}
        ${active ? icon("check", "sm check") : ""}
      </button>`;
  }).join("");
  return `<div class="popover role-pop ${cls}" role="menu" aria-label="Act as"><p class="eyebrow popover-title">Act as</p>${options}</div>`;
}

function renderActingAs() {
  const role = ROLES[state.role];
  const count = actionCount();
  const open = ui.popover === "roles";
  document.getElementById("acting-root").innerHTML = `
    ${open ? rolePopover() : ""}
    <button type="button" class="acting" data-act="toggle-popover" data-popover="roles" aria-haspopup="menu" aria-expanded="${open}">
      <span class="avatar-wrap">${avatar(role.person, "sm")}${count ? `<span class="notif-dot" title="${count} need${count === 1 ? "s" : ""} you">${count}</span>` : ""}</span>
      <span class="acting-text"><span class="eyebrow">Acting as</span><b>${esc(role.person)}</b><span class="role">${esc(role.label)}</span></span>
      ${icon("swap")}
    </button>`;
}

// Top bar: current section, what is waiting on you, and the signed-in person (follows the role switch).
function renderTopbar() {
  const role = ROLES[state.role];
  const count = actionCount();
  const open = ui.popover === "user";
  const waiting = count ? `${count} waiting on you` : "Nothing is waiting on you";
  document.getElementById("topbar-root").innerHTML = `
    <div class="tb-path"><span class="mono">Demo workspace</span><i>/</i><b>${state.tab === "drafts" ? "Drafts &amp; Redline" : "Controlled Docs"}</b></div>
    <button type="button" class="tb-bell" data-act="go-mine" title="${waiting}" aria-label="${waiting}">${icon("bell")}${count ? `<span class="notif-dot">${count}</span>` : ""}</button>
    <button type="button" class="tb-user" data-act="toggle-popover" data-popover="user" title="Switch role" aria-haspopup="menu" aria-expanded="${open}">
      <span class="tb-who"><b>${esc(role.person)}</b><small>${esc(role.label)}</small></span>${avatar(role.person, "sm")}
    </button>
    ${open ? rolePopover("from-top") : ""}`;
}

function renderDemoDock() {
  const open = ui.popover === "demo";
  document.getElementById("demo-root").innerHTML = `
    ${open ? `
      <div class="popover demo-pop" role="dialog" aria-label="Demo data">
        <h3>${icon("database")}Demo data</h3>
        <p>Everything you do here is saved in this browser only. Nothing is sent to a server.</p>
        <ol>
          <li>Pick a role under <b>Acting as</b>, bottom left, or your name, top right. Each role acts as the person assigned to it on every document.</li>
          <li>Open a document in <b>Drafts &amp; Redline</b>. The banner on the page tells you who acts next.</li>
          <li>Released documents appear under <b>Controlled Docs</b>. A Document Controller can raise a change request there.</li>
        </ol>
        <div class="pop-foot">
          <span class="small muted">Sample records only</span>
          <button type="button" class="btn btn-sm btn-danger-ghost" data-act="reset-demo">${icon("rotate", "sm")}Reset demo</button>
        </div>
      </div>` : ""}
    <button type="button" class="demo-pill" data-act="toggle-popover" data-popover="demo" aria-expanded="${open}">${icon("database")}Demo data</button>`;
}

/* ═════════════════════════════ Screen: Controlled Docs ═════════════════════════════ */

function renderControlledHome() {
  const m = metrics();
  const types = data().types;
  const tiles = types.map(type => {
    const style = typeStyle(type);
    const count = data().docs.filter(doc => doc.typeId === type.id).length;
    return `
      <button type="button" class="type-card" data-act="open-type" data-type="${type.id}">
        <span class="type-icon tone-${style.tone}">${icon(style.icon)}</span>
        <span class="grow">
          <span class="type-name">${esc(type.name)}</span>
          <span class="type-meta"><span class="mono">${esc(type.code)}</span><span aria-hidden="true">·</span><span>${count} document${count === 1 ? "" : "s"}</span></span>
        </span>
        ${icon("chevronRight", "sm")}
      </button>`;
  }).join("");

  return `
    ${pageHead({
      title: "Controlled Docs",
      subtitle: subtitle([`<span class="key">Org-wide</span>`, `${m.controlled} released`, `${types.length} document types`]),
      actions: `<button type="button" class="btn" data-act="new-type">${icon("folderPlus")}New document type</button>`
        + (canCreateDocument() ? newDocButton() : ""),
    })}
    <section>
      <div class="section-head"><h2>Document types <span class="count">${types.length}</span></h2></div>
      <div class="type-grid">
        ${tiles}
        <button type="button" class="type-card add" data-act="new-type">
          <span class="type-icon">${icon("plus")}</span>
          <span class="grow"><span class="type-name">New document type</span><span class="type-meta">Numbering, review and signature rules</span></span>
        </button>
      </div>
    </section>
    <section class="section">
      <div class="section-head">
        <h2>Approved documents <span class="count">${m.controlled}</span></h2>
        ${searchField("approved", "Search title or number")}
      </div>
      <div id="approved-table">${approvedTable()}</div>
      ${footNote("Released documents are controlled and locked. Changes go through a Document Change Request, raised by a Document Controller from the versions page.")}
    </section>`;
}

function approvedTable() {
  const query = ui.filters.approved.toLowerCase();
  const rows = data().docs
    .map(doc => ({ doc, v: releasedVersion(doc) }))
    .filter(row => row.v)
    .filter(row => !query || `${row.v.title} ${row.doc.number}`.toLowerCase().includes(query));

  const sub = r => {
    const next = latest(r.doc);
    return esc(deptName(r.doc.dept)) + (next !== r.v ? ` · <span class="note">v${esc(next.version)} in progress</span>` : "");
  };

  return dataTable([
    { h: "Number", cell: r => idCell(r.doc, r.v) },
    { h: "Title", cls: "col-title", cell: r => titleCell(r.doc, r.v, "open-versions", sub(r)) },
    { h: "Type", cell: r => typeChip(typeById(r.doc.typeId)) },
    { h: "Version", cell: r => versionChip(r.v.version) },
    { h: "Author · Approver", cell: r => peopleStack(r.doc.author, r.doc.qm) },
    { h: "Released", cls: "nowrap", cell: r => `<span class="muted">${fmtDate(r.v.releasedAt)}</span>` },
    { h: '<span class="sr-only">Actions</span>', cls: "num", cell: r => `
      <div class="actions">
        <button type="button" class="btn btn-xs btn-icon" data-act="open-doc" data-doc="${r.doc.id}" data-version="${r.v.id}" title="View document" aria-label="View ${esc(r.v.title)}">${icon("eye", "xs")}</button>
        <button type="button" class="btn btn-xs btn-icon" data-act="open-versions" data-doc="${r.doc.id}" title="Version history" aria-label="Version history of ${esc(r.v.title)}">${icon("layers", "xs")}</button>
      </div>` },
  ], rows, query ? "No released documents match your search." : "No released documents yet.");
}

/* ═════════════════════════════ Screen: Document type folder ═════════════════════════════ */

function renderFolder() {
  const type = typeById(state.view.typeId);
  if (!type) return renderControlledHome();
  const scheme = schemeById(type.schemeId);
  const count = data().docs.filter(doc => doc.typeId === type.id).length;

  return `
    ${pageHead({
      crumbs: [{ label: "Controlled Docs", act: "go-home" }, { label: esc(type.name) }],
      title: esc(type.name),
      pill: `<span class="mono-chip">${esc(type.code)}</span>`,
      subtitle: esc(type.description || "No description."),
      actions: `<button type="button" class="btn" data-act="edit-type" data-type="${type.id}">${icon("pen")}Edit type</button>`
        + (canCreateDocument() ? newDocButton(type.id) : ""),
    })}
    <div class="props">
      <div class="prop"><span class="eyebrow">${icon("hash")}Numbering</span><div class="value">${esc(scheme?.name ?? "—")}</div></div>
      <div class="prop"><span class="eyebrow">${icon("fileText")}Number format</span><div class="value">${scheme ? `<span class="id-chip">${esc(buildNumber(scheme, type.code, "QA", 1))}</span>` : "—"}</div></div>
      <div class="prop"><span class="eyebrow">${icon("calendar")}Review period</span><div class="value">${type.reviewPeriod} months</div></div>
      <div class="prop"><span class="eyebrow">${icon("shield")}Electronic signature</span><div class="value">${type.esign ? `<span class="chip tone-green">${icon("check")}Required</span>` : `<span class="chip tone-gray">Not required</span>`}</div></div>
    </div>
    <section class="section">
      <div class="section-head">
        <h2>Documents <span class="count">${count}</span></h2>
        ${searchField("folder", "Search title or number")}
      </div>
      <div id="folder-table">${folderTable()}</div>
    </section>`;
}

function folderTable() {
  const query = ui.filters.folder.toLowerCase();
  const rows = data().docs
    .filter(doc => doc.typeId === state.view.typeId)
    .map(doc => ({ doc, v: releasedVersion(doc) ?? latest(doc) }))
    .filter(row => !query || `${row.v.title} ${row.doc.number}`.toLowerCase().includes(query));

  const sub = r => {
    const next = latest(r.doc);
    return next !== r.v ? `<span class="note">v${esc(next.version)} in progress · ${esc(STATUS_LABELS[next.status])}</span>` : "";
  };

  return dataTable([
    { h: "Number", cell: r => idCell(r.doc, r.v) },
    { h: "Title", cls: "col-title", cell: r => titleCell(r.doc, r.v, "open-versions", sub(r)) },
    { h: "Status", cell: r => statusChip(r.v.status) },
    { h: "Version", cell: r => versionChip(r.v.version) },
    { h: "Department", cell: r => esc(deptName(r.doc.dept)) },
    { h: "Author", cell: r => personCell(r.doc.author) },
    { h: "Last updated", cls: "nowrap", cell: r => `<span class="muted">${fmtDate(latest(r.doc).updatedAt)}</span>` },
  ], rows, query ? "No documents match your search." : "No documents of this type yet.");
}

/* ═════════════════════════════ Screen: Drafts & Redline ═════════════════════════════ */

function draftRows() {
  return data().docs
    .map(doc => ({ doc, v: latest(doc) }))
    .filter(row => !isControlled(row.v))
    .filter(row => canView(row.doc, row.v));
}

function renderDraftsPage() {
  const m = metrics();
  const all = draftRows();
  const mine = all.filter(row => needsMyAction(row.v)).length;
  const scope = ui.filters.draftScope;
  const statusOptions = ["DRAFT", ...REDLINE_STATUSES].map(key => ({ value: key, label: STATUS_LABELS[key] }));

  return `
    ${pageHead({
      title: "Drafts &amp; Redline",
      subtitle: subtitle([`<span class="key">Review version changes before release</span>`, `${m.draft} draft`, `${m.redline} in redline`]),
      actions: searchField("drafts", "Search documents")
        + segmented([
          { value: "all", label: "All", count: all.length },
          { value: "mine", label: "Needs me", count: mine },
        ], scope, "set-scope")
        + `<label class="sr-only" for="status-filter">Status</label>
           <select class="input select-compact" id="status-filter" data-filter="draftStatus">${selectOptions(statusOptions, ui.filters.draftStatus, "All statuses")}</select>`
        + (canCreateDocument() ? newDocButton() : ""),
    })}
    ${mine ? banner({
      iconName: "eye",
      title: `${mine} document${mine === 1 ? " needs" : "s need"} you`,
      text: `As ${ROLES[state.role].label} you act next on ${mine === 1 ? "it" : "these"}. They are marked Action required below.`,
      actions: scope === "all" ? `<button type="button" class="btn btn-sm" data-act="set-scope" data-value="mine">${icon("filePen", "sm")}Show only these</button>` : "",
    }) : ""}
    <div class="section" id="drafts-table">${draftsTable()}</div>
    ${footNote("<b class=\"strong\">Checks:</b> the first turns green when the Document Champion has submitted, the second when the Quality Manager has approved.")}`;
}

function draftsTable() {
  const query = ui.filters.drafts.toLowerCase();
  const status = ui.filters.draftStatus;
  const mineOnly = ui.filters.draftScope === "mine";
  const rows = draftRows()
    .filter(row => !mineOnly || needsMyAction(row.v))
    .filter(row => !status || row.v.status === status)
    .filter(row => !query || `${row.v.title} ${row.doc.number} ${row.doc.author}`.toLowerCase().includes(query))
    .sort((a, b) => Number(needsMyAction(b.v)) - Number(needsMyAction(a.v)));

  const versionCell = r => {
    if (r.v.origin !== "CHANGE_REQUEST") return versionChip(r.v.version);
    const previous = r.doc.versions[r.doc.versions.length - 2];
    return `<span class="mono-text">v${esc(previous.version)} ${icon("arrowRight", "xs")} v${esc(r.v.version)}</span>`;
  };
  const sub = r => {
    const origin = r.v.origin === "CHANGE_REQUEST"
      ? `Version update · ${r.v.dcr?.changeType === "MAJOR" ? "Major" : "Minor"}`
      : "New document";
    const revision = r.v.revisionRequested && r.v.status === "DRAFT" ? ` · <span class="warn">Revision requested</span>` : "";
    const reReview = r.v.reReview && r.v.status === "IN_REVIEW" ? ` · <span class="warn">Returned for re-review</span>` : "";
    return origin + revision + reReview;
  };
  const checks = r => {
    const submitted = AUTHOR_SUBMITTED_STATUSES.includes(r.v.status);
    const approved = ["QM_APPROVED", "PENDING_RELEASE"].includes(r.v.status);
    return `<span class="ind-pair">
      ${indicator(submitted ? "done" : "todo", "sm", submitted ? "Document Author submission completed" : "Document Author submission pending")}
      ${indicator(approved ? "done" : "todo", "sm", approved ? "Quality Manager approved" : "Waiting for Quality Manager approval")}
    </span>`;
  };

  return dataTable([
    { h: "Number", cell: r => idCell(r.doc, r.v) },
    { h: "Title", cls: "col-title", cell: r => titleCell(r.doc, r.v, "open-doc", sub(r)) },
    { h: "Version", cell: versionCell },
    { h: "Status · updated", cell: r => `${statusChip(r.v.status)}<div class="sub">${fmtDateTime(r.v.updatedAt)}</div>` },
    { h: "Author · Approver", cell: r => peopleStack(r.doc.author, r.doc.qm) },
    { h: "Checks", cell: checks },
    { h: "My action", cell: r => needsMyAction(r.v) ? `<span class="flag">Action required</span>` : `<span class="dash">—</span>` },
  ], rows, "No documents found.", r => needsMyAction(r.v) ? "attention" : "");
}

/* ═════════════════════════════ Screen: Document type form ═════════════════════════════ */

function initTypeForm(type) {
  ui.typeForm = {
    id: type?.id ?? null,
    name: type?.name ?? "",
    code: type?.code ?? "",
    description: type?.description ?? "",
    reviewPeriod: String(type?.reviewPeriod ?? 24),
    esign: type?.esign ?? true,
    schemeId: type?.schemeId ?? "",
    newScheme: null,
    error: "",
    done: false,
  };
}

function syncTypeForm() {
  const form = ui.typeForm;
  if (form.schemeId === "__new__" && !form.newScheme) {
    form.newScheme = { name: "", code: "", format: ["TYPE", "SEQ"], separator: "-", reset: "YEARLY", description: "" };
  }
  if (form.schemeId !== "__new__") form.newScheme = null;
}

function tField(label, control, hint = "", cls = "") {
  const required = /\s\*$/.test(label);
  return `<label class="field ${cls}"><span class="field-label">${label.replace(/\s\*$/, "")}${required ? '<span class="req">*</span>' : ""}</span>${control}${hint ? `<span class="field-hint">${hint}</span>` : ""}</label>`;
}

function renderTypeForm() {
  if (!ui.typeForm) initTypeForm(typeById(state.view.typeId));
  const form = ui.typeForm;
  const editing = Boolean(form.id);
  const crumbs = [{ label: "Controlled Docs", act: "go-home" }];
  if (editing) crumbs.push({ label: esc(typeById(form.id)?.name ?? "Document type"), act: "cancel-type" });
  crumbs.push({ label: editing ? "Edit" : "New document type" });

  if (form.done) {
    return `
      ${renderCrumbs(crumbs)}
      <div class="card form-card">
        <div class="success">
          <span class="success-icon">${icon("check")}</span>
          <h2>${editing ? "Document type updated" : "Document type created"}</h2>
          <p class="muted">${esc(form.name)} (${esc(form.code.trim().toUpperCase())}) is ready to use.</p>
          <button type="button" class="btn btn-primary" data-act="type-done">Done</button>
        </div>
      </div>`;
  }

  const schemeOptions = data().schemes.map(s => ({ value: s.id, label: `${s.name} (${s.format.join(s.separator)})` }));
  schemeOptions.push({ value: "__new__", label: "+ Create new numbering scheme" });
  const scheme = form.schemeId && form.schemeId !== "__new__" ? schemeById(form.schemeId) : null;

  return `
    ${pageHead({
      crumbs,
      title: editing ? "Edit document type" : "Create document type",
      subtitle: "Define how documents of this type are numbered, reviewed and signed.",
    })}
    <div class="card form-card">
      <div class="form-section">
        <h3>Basics</h3>
        <p class="section-desc">Name the type and give it a short code. The code is used in document numbers.</p>
        <div class="form-grid">
          ${tField("Type name *", `<input class="input" data-tbind="name" value="${esc(form.name)}" placeholder="e.g. Standard Operating Procedure">`)}
          ${tField("Type code *", `<input class="input" data-tbind="code" data-rerender value="${esc(form.code)}" placeholder="e.g. SOP" maxlength="10" ${editing ? "disabled" : ""}>`, editing ? "The code can't be changed after creation." : "2 to 10 letters.")}
          ${tField("Description", `<textarea class="input" data-tbind="description" placeholder="Describe this document type">${esc(form.description)}</textarea>`, "", "full")}
        </div>
      </div>
      <div class="form-section">
        <h3>Review &amp; signature</h3>
        <p class="section-desc">Defaults applied to new documents of this type.</p>
        <div class="form-grid">
          ${tField("Default review period *", `<select class="input" data-tbind="reviewPeriod">${selectOptions(REVIEW_PERIODS.map(p => ({ value: p, label: `${p} months` })), form.reviewPeriod)}</select>`)}
          <label class="switch-row" style="align-self:end;padding-bottom:10px">
            <input type="checkbox" class="switch" data-tbind="esign" ${form.esign ? "checked" : ""}>
            <span class="switch-text">Requires electronic signature<small>Approvers sign with their password.</small></span>
          </label>
        </div>
      </div>
      <div class="form-section">
        <h3>Numbering</h3>
        <p class="section-desc">Choose how document numbers are built, or create a new scheme.</p>
        <div class="stack">
          ${tField("Numbering scheme *", `<select class="input" data-tbind="schemeId" data-rerender>${selectOptions(schemeOptions, form.schemeId, "Select numbering scheme")}</select>`)}
          ${form.newScheme ? renderSchemeBuilder(form) : ""}
          ${scheme ? numberCallout(buildNumber(scheme, form.code, "QA", 1)) : ""}
        </div>
      </div>
      ${form.error ? `<div class="form-error" role="alert" style="margin-top:20px">${icon("alert", "sm")}<span>${esc(form.error)}</span></div>` : ""}
      <div class="form-foot">
        <button type="button" class="btn" data-act="cancel-type">Cancel</button>
        <button type="button" class="btn btn-primary" data-act="save-type">${editing ? "Preview &amp; update" : "Create document type"}</button>
      </div>
    </div>`;
}

function renderSchemeBuilder(form) {
  const scheme = form.newScheme;
  const available = Object.keys(NUMBER_COMPONENTS).filter(key => !scheme.format.includes(key));
  const selected = scheme.format.map((key, index) => `
    ${index ? `<span class="token-arrow mono" aria-hidden="true">${esc(scheme.separator)}</span>` : ""}
    <span class="token">
      <b>${key}</b>
      <button type="button" class="token-btn" data-act="scheme-move" data-index="${index}" data-dir="-1" ${index === 0 ? "disabled" : ""} title="Move left" aria-label="Move ${key} left">${icon("chevronLeft", "sm")}</button>
      <button type="button" class="token-btn" data-act="scheme-move" data-index="${index}" data-dir="1" ${index === scheme.format.length - 1 ? "disabled" : ""} title="Move right" aria-label="Move ${key} right">${icon("chevronRight", "sm")}</button>
      ${key === "SEQ" ? "" : `<button type="button" class="token-btn" data-act="scheme-remove" data-index="${index}" title="Remove" aria-label="Remove ${key}">${icon("x", "sm")}</button>`}
    </span>`).join("");

  const separators = [{ value: "-", label: "Hyphen ( - )" }, { value: "/", label: "Slash ( / )" }, { value: ".", label: "Dot ( . )" }, { value: "_", label: "Underscore ( _ )" }];
  const resets = [{ value: "NEVER", label: "Never" }, { value: "YEARLY", label: "Every year" }, { value: "MONTHLY", label: "Every month" }];

  return `
    <div class="builder">
      <div class="form-grid">
        ${tField("Scheme name *", `<input class="input" data-tbind="newScheme.name" value="${esc(scheme.name)}" placeholder="e.g. Policy Numbering Scheme">`)}
        ${tField("Scheme code *", `<input class="input" data-tbind="newScheme.code" value="${esc(scheme.code)}" placeholder="e.g. POLICY">`)}
      </div>
      <h4 style="margin-top:20px">Selected components <small>Arrange in the required order. SEQ is mandatory.</small></h4>
      <div class="tokens">${selected}</div>
      <h4 style="margin-top:20px">Available components</h4>
      <div class="tokens">${available.map(key => `
        <button type="button" class="token-add" data-act="scheme-add" data-key="${key}">${icon("plus", "sm")}<span class="mono">${key}</span><span class="muted">${NUMBER_COMPONENTS[key]}</span></button>`).join("") || `<span class="small muted">All components added</span>`}
      </div>
      <div class="form-grid" style="margin-top:20px">
        ${tField("Separator", `<select class="input" data-tbind="newScheme.separator" data-rerender>${selectOptions(separators, scheme.separator)}</select>`)}
        ${tField("Sequence reset", `<select class="input" data-tbind="newScheme.reset">${selectOptions(resets, scheme.reset)}</select>`, "When the sequence number starts again at 001.")}
        ${tField("Description", `<input class="input" data-tbind="newScheme.description" value="${esc(scheme.description)}" placeholder="Brief description of this numbering scheme">`, "", "full")}
      </div>
      <div style="margin-top:18px">${numberCallout(buildNumber(scheme, form.code, "QA", 1))}</div>
    </div>`;
}

function saveTypeForm() {
  const form = ui.typeForm;
  const code = form.code.trim().toUpperCase();
  const validationError =
    !form.name.trim() ? "Type name is required." :
    !/^[A-Z]{2,10}$/.test(code) ? "Type code must be 2 to 10 letters." :
    !form.id && data().types.some(type => type.code === code) ? "This type code already exists." :
    !form.schemeId ? "Select a numbering scheme." :
    form.newScheme && (!form.newScheme.name.trim() || !form.newScheme.code.trim()) ? "Numbering scheme name and code are required." :
    form.newScheme && !form.newScheme.format.some(key => key !== "SEQ") ? "Add at least one component besides SEQ." :
    "";
  if (validationError) {
    form.error = validationError;
    return render();
  }

  let schemeId = form.schemeId;
  if (form.newScheme) {
    schemeId = uid("s");
    data().schemes.push({ id: schemeId, ...form.newScheme, code: form.newScheme.code.trim().toUpperCase() });
  }
  const values = { name: form.name.trim(), code, description: form.description.trim(), reviewPeriod: Number(form.reviewPeriod), esign: form.esign, schemeId };
  if (form.id) Object.assign(typeById(form.id), values);
  else data().types.push({ id: uid("t"), ...values });

  form.done = true;
  form.error = "";
  commit();
}

/* ═════════════════════════════ Screen: Document versions ═════════════════════════════ */

function renderVersions() {
  const doc = docById(state.view.docId);
  if (!doc) return renderNoAccess();
  const shown = releasedVersion(doc) ?? latest(doc);
  const released = releasedVersion(doc);
  const inProgress = latest(doc);
  const hasOpenChange = !isControlled(inProgress);
  const canDcr = state.role === "CONTROLLER" && released && !hasOpenChange;
  const versions = [...doc.versions].reverse();
  const type = typeById(doc.typeId);

  const dcrCards = versions.filter(v => v.dcr).map(v => `
    <article class="card dcr-card">
      <div class="card-head">
        <h3>${icon("delta", "sm")}Change request ${versionChip(v.version)}</h3>
        ${statusChip(v.status)}
      </div>
      <dl class="kv">
        <dt>Change type</dt><dd>${v.dcr.changeType === "MAJOR" ? "Major change" : "Minor change"}</dd>
        <dt>Reason</dt><dd>${esc(v.dcr.reason)}</dd>
        <dt>Description</dt><dd>${esc(v.dcr.description)}</dd>
        <dt>Reference</dt><dd>${v.dcr.reference ? fileInline(v.dcr.reference) : `<span class="muted">No reference document</span>`}</dd>
        <dt>Initiated</dt><dd>${personCell(v.dcr.initiatedBy)}<div class="small muted" style="margin-top:4px">${fmtDateTime(v.dcr.at)}</div></dd>
      </dl>
    </article>`).join("");

  const dcrButton = state.role === "CONTROLLER"
    ? `<button type="button" class="btn btn-primary" data-act="new-dcr" ${canDcr ? "" : "disabled"} title="${canDcr ? "Start a new version of this document" : "A change is already in progress or nothing is released yet"}">${icon("delta")}Initiate DCR</button>`
    : "";

  return `
    ${pageHead({
      crumbs: [
        { label: "Controlled Docs", act: "go-home" },
        { label: esc(type?.name ?? "Documents"), act: "open-type", data: { type: doc.typeId } },
        { label: esc(doc.number) },
      ],
      title: esc(shown.title || "Untitled document"),
      pill: statusPill(shown.status),
      subtitle: subtitle([`<span class="key mono">${esc(doc.number)}</span>`, esc(deptName(doc.dept)), `${doc.versions.length} version${doc.versions.length === 1 ? "" : "s"}`]),
      actions: `<button type="button" class="btn" data-act="open-drawer" data-drawer="activity">${icon("history")}Activity history</button>${dcrButton}`,
    })}
    ${hasOpenChange && released ? banner({
      iconName: "gitCompare",
      title: `v${inProgress.version} in progress`,
      text: `${STATUS_LABELS[inProgress.status]}. v${released.version} stays the controlled version until the new one is released.`,
      actions: `<button type="button" class="btn btn-sm" data-act="open-doc" data-doc="${doc.id}" data-version="${inProgress.id}">Open v${esc(inProgress.version)}${icon("arrowRight", "sm")}</button>`,
    }) : ""}
    ${state.role !== "CONTROLLER" ? banner({
      tone: "gray",
      iconName: "info",
      title: "Change requests",
      text: "Only a Document Controller can raise a Document Change Request (DCR).",
      actions: `<button type="button" class="btn btn-sm" data-act="set-role" data-role="CONTROLLER">${icon("swap", "sm")}Switch to Document Controller</button>`,
    }) : ""}
    <section class="section">
      <div class="section-head"><h2>Versions <span class="count">${doc.versions.length}</span></h2></div>
      ${dataTable([
        { h: "Version", cell: v => versionChip(v.version) },
        { h: "Status", cell: v => statusChip(v.status) },
        { h: "Origin", cell: v => v.dcr
          ? `<span class="type-chip">${icon("gitCompare")}Change request · ${v.dcr.changeType === "MAJOR" ? "Major" : "Minor"}</span>`
          : `<span class="type-chip">${icon("filePlus")}New document</span>` },
        { h: "File", cell: v => v.file ? fileInline(v.file.name) : `<span class="muted">Not uploaded</span>` },
        { h: "Released / updated", cell: v => `<span class="muted">${v.releasedAt ? `Released ${fmtDate(v.releasedAt)}` : `Updated ${fmtDate(v.updatedAt)}`}</span>` },
        { h: '<span class="sr-only">Actions</span>', cls: "num", cell: v => `
          <div class="actions">
            <button type="button" class="btn btn-xs" data-act="open-doc" data-doc="${doc.id}" data-version="${v.id}">${icon("eye", "xs")}Preview</button>
            <button type="button" class="btn btn-xs btn-icon" data-act="download" ${v.file ? "" : "disabled"} title="Download" aria-label="Download v${esc(v.version)}">${icon("download", "xs")}</button>
          </div>` },
      ], versions, "No versions found.")}
    </section>
    ${dcrCards ? `<section class="section"><div class="section-head"><h2>Change requests</h2></div><div class="dcr-grid">${dcrCards}</div></section>` : ""}`;
}

/* ═════════════════════════════ Screen: Document editor / review ═════════════════════════════ */

function renderStepper(v) {
  const rank = STATUS_RANK[v.status];
  const finished = v.status === "RELEASED" || v.status === "SUPERSEDED";
  const parts = STEPS.map((step, index) => {
    const stepRank = STATUS_RANK[step.key];
    const isCurrent = stepRank === rank && !finished;
    const kind = finished || stepRank < rank ? "done" : isCurrent ? "current" : "todo";
    const label = isCurrent && v.status === "EXT_REVIEW" ? "External Review" : step.label;
    const line = index ? `<li class="step-line ${finished || stepRank <= rank ? "done" : ""}" aria-hidden="true"></li>` : "";
    return `${line}<li class="step ${kind}" ${isCurrent ? 'aria-current="step"' : ""}>${indicator(kind)}<span>${label}</span></li>`;
  });
  return `<ol class="stepper" aria-label="Approval workflow">${parts.join("")}</ol>`;
}

// What the current role sees about this version: tone, icon, title and text of the banner.
function statusMessage(doc, v) {
  const role = state.role;
  const req = v.revisionRequested;
  const msg = (tone, iconName, title, text = "") => ({ tone, iconName, title, text });
  switch (v.status) {
    case "DRAFT":
      if (req && role === "CHAMPION") return msg("amber", "alert", "Change requested", `${req.role} ${req.by}: “${req.comment}” Update the document and request approval again.`);
      if (req && role === "QM") return msg("amber", "undo", "Document returned", "Returned to the Document Champion for changes.");
      if (req && role === "CONTROLLER") return msg("amber", "undo", "Revision requested", "Awaiting updates from the Document Champion.");
      if (role === "CHAMPION") return { ...msg("violet", "pen", ui.autosave ?? "Draft document", "Changes save automatically while you type."), id: "autosave-banner" };
      if (role === "QM") return msg("gray", "clock", "Awaiting submission", "The Document Champion has not submitted this draft yet.");
      return msg("gray", "pen", "Draft document", "The Document Champion is preparing this draft.");
    case "SUBMITTED_TO_REDLINE":
      if (role === "CHAMPION") return msg("violet", "lock", "Submitted for review", "Locked for editing. Recall it to make changes; it returns to Draft.");
      return msg("violet", "send", "Submitted to Redline", "Waiting for the Quality Manager to start the review.");
    case "IN_REVIEW":
      if (v.reReview) {
        if (role === "QM") return msg("amber", "undo", "Returned for re-review", `${v.reReview.role} ${v.reReview.by}: “${v.reReview.comment}”`);
        return msg("amber", "undo", "Returned for re-review", "The Quality Manager is reviewing this document again before release.");
      }
      if (role === "QM") return msg("violet", "eye", "Review required", "Awaiting your review and approval.");
      if (role === "CHAMPION") return msg("violet", "eye", "Under review", "The document is locked while the Quality Manager reviews it.");
      return msg("violet", "eye", "In review", "The Quality Manager is reviewing this document.");
    case "EXT_REVIEW":
      if (role === "REVIEWER") return msg("violet", "eye", "Review required", "You have been assigned to review this document.");
      if (role === "QM") return msg("violet", "users", "External review", `Waiting for ${v.reviewer?.name} to complete the review.`);
      return msg("violet", "users", "External review", "This document is under external review.");
    case "QM_APPROVED":
      if (role === "CONTROLLER") return msg("violet", "stamp", "Action required", "Approve and configure the release, or return the document to the Quality Manager.");
      if (role === "QM") return msg("green", "checkCircle", "Approval completed", "Waiting for the Document Controller.");
      return msg("green", "checkCircle", "Quality Manager approved", "Waiting for the Document Controller.");
    case "PENDING_RELEASE":
      if (role === "CONTROLLER") return msg("amber", "clock", "Release scheduled", `Effective date: ${fmtDate(v.effectiveDate)}.`);
      if (role === "QM") return msg("green", "checkCircle", "Approval process completed", `Release on ${fmtDate(v.effectiveDate)}.`);
      return msg("amber", "clock", "Awaiting release", `Release on ${fmtDate(v.effectiveDate)}.`);
    case "RELEASED":
      return msg("green", "shieldCheck", role === "CONTROLLER" ? "Release completed" : "Document released", `Released ${fmtDateTime(v.releasedAt)}. This is a controlled document.`);
    default:
      return msg("gray", "layers", "Superseded", "A newer version has been released.");
  }
}

// Buttons the current role can use on this version.
function workflowActions(doc, v) {
  const role = state.role;
  const button = (label, act, iconName, cls = "", extra = "") =>
    `<button type="button" class="btn btn-sm ${cls}" data-act="${act}" ${extra}>${icon(iconName, "sm")}${label}</button>`;
  const modal = (label, kind, iconName, cls = "") => button(label, "modal", iconName, cls, `data-modal="${kind}"`);

  if (v.status === "DRAFT" && role === "CHAMPION") return button("Save draft", "save-draft", "save") + button("Request approval", "request-approval", "send", "btn-success");
  if (v.status === "SUBMITTED_TO_REDLINE" && role === "CHAMPION") return modal("Recall to edit", "recall", "undo");
  if (v.status === "IN_REVIEW" && role === "QM") return modal("Assign reviewer", "assignReviewer", "userPlus") + modal("Request revision", "revision", "undo") + modal("Approve", "qmApprove", "check", "btn-success");
  if (v.status === "EXT_REVIEW" && role === "REVIEWER") return modal("Approve review", "reviewApprove", "check", "btn-success");
  if (v.status === "QM_APPROVED" && role === "CONTROLLER") return modal("Return for re-review", "returnForReReview", "undo") + modal("Approve", "controllerApprove", "stamp", "btn-success");
  if (v.status === "PENDING_RELEASE") return button("Demo: simulate effective date", "simulate-release", "clock", "btn-dashed");
  if (isControlled(v)) return button("Document versions", "open-versions", "layers", "", `data-doc="${doc.id}"`);
  return "";
}

function workflowBanner(doc, v) {
  const actor = nextActor(v);
  const showSwitch = !isControlled(v) && v.status !== "PENDING_RELEASE" && actor !== state.role;
  const switchButton = showSwitch
    ? `<button type="button" class="btn btn-sm" data-act="set-role" data-role="${actor}">${icon("swap", "sm")}Switch to ${ROLES[actor].label}</button>`
    : "";
  return banner({ ...statusMessage(doc, v), hint: `Next step: ${nextStepHint(v)}`, actions: workflowActions(doc, v) + switchButton });
}

function dcrNotice(doc, v) {
  if (v.origin !== "CHANGE_REQUEST" || v.file) return "";
  const text = state.role === "CHAMPION"
    ? "Please upload the updated document for the new version to continue."
    : state.role === "CONTROLLER"
      ? "Waiting for the Document Champion to upload the updated document for the new version."
      : "A new version of this released document is being prepared.";
  return banner({ tone: "blue", iconName: "delta", title: "Document Change Request initiated", text });
}

function fileGroup(label, file, isCurrent) {
  const actions = (isCurrent ? `<button type="button" class="btn btn-sm" data-act="preview-file">${icon("eye", "sm")}Preview</button>` : "")
    + `<button type="button" class="btn btn-sm btn-icon" data-act="download" title="Download" aria-label="Download ${esc(file.name)}">${icon("download", "sm")}</button>`;
  return `<div class="file-group"><span class="eyebrow">${label}</span>${fileRow(file, actions)}</div>`;
}

function renderPreview(v) {
  const page = alt => `<img src="assets/img/document-page.svg" alt="${esc(alt)}" width="300" height="388">`;
  if (ui.compare && v.file && v.prevFile) {
    const dcrText = v.dcr?.description ?? "Content updated.";
    return `
      <div class="card-head"><h3>Compare documents</h3><button type="button" class="btn btn-sm" data-act="toggle-compare">${icon("x", "sm")}Close compare</button></div>
      <div class="compare">
        <div><div class="compare-label">${fileBadge(v.prevFile.name, "sm")}Previous · ${esc(v.prevFile.name)}</div><div class="preview">${page(`Placeholder preview of ${v.prevFile.name}`)}</div></div>
        <div><div class="compare-label">${fileBadge(v.file.name, "sm")}Current · ${esc(v.file.name)}</div><div class="preview">${page(`Placeholder preview of ${v.file.name}`)}</div></div>
      </div>
      <div class="card-head" style="margin:22px 0 0"><h3>Detected changes</h3><span class="small muted">Sample output of the compare service</span></div>
      <div class="changes">
        <div class="change MODIFIED"><span class="change-tag">MODIFIED</span><p>${esc(dcrText)}</p></div>
        <div class="change ADDED"><span class="change-tag">ADDED</span><p>Section 5.3: Record cleaning completion in the equipment log.</p></div>
        <div class="change DELETED"><span class="change-tag">DELETED</span><p>Section 2.1: Obsolete reference to form FRM-OLD-004.</p></div>
      </div>`;
  }
  return `
    <div class="card-head">
      <h3>Preview</h3>
      ${v.file && v.prevFile ? `<button type="button" class="btn btn-sm" data-act="toggle-compare">${icon("gitCompare", "sm")}Compare documents</button>` : ""}
    </div>
    ${v.file
      ? `<div class="preview" id="preview-panel">${page(`Placeholder preview of ${v.file.name}`)}<span class="preview-caption">${fileBadge(v.file.name, "sm")}${esc(v.file.name)}</span></div>`
      : `<div class="preview empty-preview">${icon("file")}<span>No document available yet.</span></div>`}`;
}

function renderParticipants(doc, v) {
  const rank = STATUS_RANK[v.status];
  const reviewer = v.reviewer;
  const done = text => `<span class="chip tone-green">${icon("check")}${text}</span>`;
  const pending = `<span class="chip tone-gray">Pending</span>`;
  const none = `<span class="dash">—</span>`;
  const person = (roleLabel, name, status) => `
    <div class="person">
      ${avatar(name)}
      <div class="person-text"><b>${esc(name)}</b><span>${roleLabel}</span></div>
      ${status}
    </div>`;
  return `
    <section class="card">
      <div class="card-head"><h3>People</h3></div>
      <div class="people">
        ${person("Author · Document Champion", doc.author, rank >= 1 ? done("Submitted") : `<span class="chip tone-violet">Drafting</span>`)}
        ${person("Approver · Quality Manager", doc.qm, rank >= 3 ? done("Approved") : rank >= 1 ? pending : none)}
        ${reviewer ? person(`External reviewer · ${esc(deptName(reviewer.dept))}`, reviewer.name, reviewer.completed ? done("Reviewed") : pending) : ""}
        ${person("Document Controller", CONTROLLER_NAME, rank >= 5 ? done("Released") : v.status === "PENDING_RELEASE" ? done("Scheduled") : rank >= 3 ? pending : none)}
      </div>
    </section>`;
}

function commentItem(c) {
  return `
    <div class="comment">
      ${avatar(c.by, "sm")}
      <div class="grow">
        <div class="comment-head"><b>${esc(c.by)}</b><time datetime="${esc(c.at)}">${fmtDateTime(c.at)}</time></div>
        <div class="role">${esc(c.role)}</div>
        <p>${esc(c.text)}</p>
      </div>
    </div>`;
}

function renderComments(doc, v) {
  const recent = v.comments.slice(-3).reverse();
  const list = recent.length
    ? `<div class="comments">${recent.map(commentItem).join("")}</div>`
    : `<p class="small muted">No comments yet.</p>`;
  const composer = isControlled(v) ? "" : `
    <div class="composer">
      <label class="sr-only" for="comment-box">Add a comment</label>
      <textarea class="input" id="comment-box" maxlength="500" placeholder="Add a comment">${esc(ui.comment)}</textarea>
      <div class="row between" style="margin-top:10px">
        <span class="small muted" id="comment-count">${ui.comment.length}/500</span>
        <button type="button" class="btn btn-sm btn-primary" data-act="add-comment">${icon("messageSquare", "sm")}Comment</button>
      </div>
    </div>`;
  return `
    <section class="card">
      <div class="card-head">
        <h3>Comments <span class="count">${v.comments.length}</span></h3>
        ${v.comments.length > 3 ? `<button type="button" class="link small" data-act="open-drawer" data-drawer="comments">View all</button>` : ""}
      </div>
      ${list}
      ${composer}
    </section>`;
}

function renderNoAccess() {
  return `
    <div class="card notice-card">
      <div class="success">
        <span class="success-icon neutral">${icon("lock")}</span>
        <h2>Your current position can't view this document</h2>
        <p class="muted">This document is only available to the positions assigned to it. If you are assigned to it under a different position, switch to that position.</p>
        <button type="button" class="btn" data-act="go-back">${icon("arrowLeft")}Go back</button>
      </div>
    </div>`;
}

function renderEditor() {
  const { doc, v } = current();
  if (!doc || !v || !canView(doc, v)) return renderNoAccess();

  const editable = state.role === "CHAMPION" && v.status === "DRAFT";
  const type = typeById(doc.typeId);
  const previous = doc.versions[doc.versions.indexOf(v) - 1];
  const activityCount = doc.versions.reduce((sum, item) => sum + item.activity.length, 0);
  const required = editable ? '<span class="req">*</span>' : "";

  const upload = editable ? `
    <label class="dropzone" data-dropzone>
      <input type="file" data-upload accept=".pdf,.docx,.doc,.jpeg,.jpg,.png,.xlsx">
      <span class="dz-icon">${icon("upload")}</span>
      <b>${v.file ? "Upload new document" : "Upload document"}</b>
      <span class="small">Click to browse or drop a file · PDF, DOCX, XLSX, JPEG, PNG</span>
    </label>` : "";

  const lockTag = editable
    ? `<span class="locked-tag">${icon("pen", "sm")}Editing</span>`
    : `<span class="locked-tag">${icon("lock", "sm")}${isControlled(v) ? "Controlled" : "Locked"}</span>`;

  return `
    ${pageHead({
      crumbs: [{ label: state.tab === "drafts" ? "Drafts &amp; Redline" : "Controlled Docs", act: "go-back" }, { label: `${esc(doc.number)} · v${esc(v.version)}` }],
      title: `<span id="doc-title">${esc(v.title || "Create new document")}</span>`,
      pill: statusPill(v.status),
      subtitle: subtitle([`<span class="key mono">${esc(doc.number)}</span>`, `v${esc(v.version)}`, esc(type?.name ?? ""), esc(deptName(doc.dept))]),
      actions: `<button type="button" class="btn" data-act="go-drafts">${icon("filePen")}All documents</button>
        <button type="button" class="btn btn-primary" data-act="open-drawer" data-drawer="activity">${icon("history")}Activity <span class="count">${activityCount}</span></button>`,
    })}

    ${renderStepper(v)}
    ${workflowBanner(doc, v)}

    <div class="editor-grid">
      <div class="stack">
        ${dcrNotice(doc, v)}
        <section class="card">
          <div class="card-head"><h3>Document</h3>${lockTag}</div>
          <div class="stack">
            <label class="field"><span class="field-label">Document title${required}</span>
              <input class="input" data-field="title" value="${esc(v.title)}" placeholder="Enter document title" ${editable ? "" : "disabled"}></label>
            <label class="field"><span class="field-label">Description${required}</span>
              <textarea class="input" data-field="description" placeholder="Describe the purpose and scope" ${editable ? "" : "disabled"}>${esc(v.description)}</textarea></label>
            ${upload}
            ${v.file ? fileGroup("Current file", v.file, true) : ""}
            ${v.prevFile ? fileGroup(`Previous file${previous ? ` · v${esc(previous.version)}` : ""}`, v.prevFile, false) : ""}
          </div>
        </section>
        <section class="card">${renderPreview(v)}</section>
      </div>

      <aside class="stack" aria-label="Document information">
        <section class="card">
          <div class="card-head"><h3>Details</h3></div>
          <dl class="kv">
            <dt>Number</dt><dd><span class="id-chip">${esc(doc.number)}</span></dd>
            <dt>Code</dt><dd><span class="mono-text">${esc(type?.code)}</span></dd>
            <dt>Type</dt><dd>${esc(type?.name)}</dd>
            <dt>Department</dt><dd>${esc(deptName(doc.dept))}</dd>
            <dt>Version</dt><dd>${versionChip(v.version)}${v.dcr ? ` <span class="small muted">${v.dcr.changeType === "MAJOR" ? "Major" : "Minor"} change</span>` : ""}</dd>
            <dt>Review period</dt><dd>${doc.reviewPeriod} months</dd>
            <dt>Training</dt><dd>${doc.training ? "Required" : "Not required"}</dd>
            <dt>E-signature</dt><dd>${type?.esign ? "Required" : "Not required"}</dd>
            ${v.effectiveDate ? `<dt>Effective date</dt><dd>${fmtDate(v.effectiveDate)}</dd>` : ""}
          </dl>
        </section>
        ${renderParticipants(doc, v)}
        ${renderComments(doc, v)}
      </aside>
    </div>`;
}
