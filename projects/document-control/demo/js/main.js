"use strict";

// Inside a frame (the case study) the page is already scaled to fit: skip the 90% display scale.
if (window.self !== window.top) document.documentElement.classList.add("embedded");

/* ═════════════════════════════ Navigation ═════════════════════════════ */

function go(view) {
  state.view = view;
  ui.compare = false;
  ui.drawer = null;
  ui.popover = null;
  ui.comment = "";
  save();
  render();
  window.scrollTo(0, 0);
}

function openDocument(docId, versionId) {
  const doc = docById(docId);
  const v = doc.versions.find(item => item.id === versionId) ?? latest(doc);
  if (state.role === "QM" && v.status === "SUBMITTED_TO_REDLINE") {
    startReview(doc, v);
    toast("Review started: the status is now In Review.", "info");
  }
  go({ name: "editor", docId: doc.id, versionId: v.id });
}

function commit(message) {
  save();
  render();
  if (message) toast(message);
}

// tone: success | warn | info
function toast(message, tone = "success") {
  const icons = { success: "checkCircle", warn: "alert", info: "info" };
  const root = document.getElementById("toast-root");
  root.innerHTML = `<div class="toast ${tone}">${icon(icons[tone] ?? "info")}<span>${esc(message)}</span></div>`;
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => { root.innerHTML = ""; }, 3200);
}

/* ═════════════════════════════ Render root ═════════════════════════════ */

function pageTitle() {
  const name = state.view.name;
  if (name === "editor" || name === "versions") return docById(state.view.docId)?.number ?? "Document";
  if (state.tab === "drafts") return "Drafts & Redline";
  if (name === "folder") return typeById(state.view.typeId)?.name ?? "Controlled Docs";
  if (name === "typeForm") return "Document type";
  return "Controlled Docs";
}

function renderMain() {
  const name = state.view.name;
  let html;
  if (name === "editor") html = renderEditor();
  else if (name === "versions") html = renderVersions();
  else if (state.tab === "drafts") html = renderDraftsPage();
  else if (name === "folder") html = renderFolder();
  else if (name === "typeForm") html = renderTypeForm();
  else html = renderControlledHome();
  document.getElementById("main-root").innerHTML = `<div class="page">${html}</div>`;
  document.title = `${pageTitle()} · Document Control`;
}

function renderChrome() {
  renderSidebar();
  renderActingAs();
  renderTopbar();
  renderDemoDock();
}

function render() {
  renderChrome();
  renderMain();
  renderDrawer();
  renderModal();
}

/* ═════════════════════════════ Actions ═════════════════════════════ */

function setPath(target, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const parent = keys.reduce((obj, key) => obj[key], target);
  parent[last] = value;
}

function readValue(el) {
  if (el.type === "checkbox") return el.checked;
  if (el.type === "file") return el.files[0]?.name ?? "";
  return el.value;
}

const ACTIONS = {
  "go-home": () => { state.tab = "controlled"; ui.typeForm = null; go({ name: "home" }); },
  "go-drafts": () => { state.tab = "drafts"; go({ name: "home" }); },
  "go-mine": () => { ui.filters.draftScope = actionCount() ? "mine" : "all"; ACTIONS["go-drafts"](); },
  "go-back": () => go({ name: "home" }),
  "set-role": el => setRole(el.dataset.role),
  "set-scope": el => { ui.filters.draftScope = el.dataset.value; renderMain(); },
  "module": el => toast(`${el.dataset.name} isn't part of this demo.`, "info"),
  "toggle-nav": () => {
    ui.navOpen = !ui.navOpen;
    renderSidebar();
    document.getElementById("nav-parent").focus();
  },
  "toggle-popover": el => {
    ui.popover = ui.popover === el.dataset.popover ? null : el.dataset.popover;
    renderChrome();
  },
  "reset-demo": () => openModal("resetDemo"),

  "open-type": el => { state.tab = "controlled"; ui.filters.folder = ""; go({ name: "folder", typeId: el.dataset.type }); },
  "new-type": () => { state.tab = "controlled"; initTypeForm(null); go({ name: "typeForm" }); },
  "edit-type": el => { state.tab = "controlled"; initTypeForm(typeById(el.dataset.type)); go({ name: "typeForm", typeId: el.dataset.type }); },
  "cancel-type": () => {
    const typeId = ui.typeForm?.id;
    ui.typeForm = null;
    go(typeId ? { name: "folder", typeId } : { name: "home" });
  },
  "save-type": () => saveTypeForm(),
  "type-done": () => ACTIONS["cancel-type"](),
  "scheme-add": el => { const f = ui.typeForm.newScheme.format; f.splice(f.indexOf("SEQ"), 0, el.dataset.key); renderMain(); },
  "scheme-remove": el => { ui.typeForm.newScheme.format.splice(Number(el.dataset.index), 1); renderMain(); },
  "scheme-move": el => {
    const format = ui.typeForm.newScheme.format;
    const from = Number(el.dataset.index);
    const to = from + Number(el.dataset.dir);
    [format[from], format[to]] = [format[to], format[from]];
    renderMain();
  },

  "new-document": el => {
    if (!data().types.length) return toast("Create a document type first.", "warn");
    const typeId = el.dataset.type ?? "";
    openModal("newDocument", {
      typeId,
      dept: "",
      author: "",
      qm: "",
      reviewPeriod: typeId ? String(typeById(typeId).reviewPeriod) : "",
      training: false,
      description: "",
    });
  },
  "open-doc": el => openDocument(el.dataset.doc, el.dataset.version),
  "open-versions": el => { state.tab = "controlled"; go({ name: "versions", docId: el.dataset.doc }); },

  "save-draft": () => {
    const { doc, v } = current();
    logActivity(doc, v, "Draft saved");
    commit("Draft saved successfully.");
  },
  "request-approval": () => { const { doc, v } = current(); requestApproval(doc, v); },
  "simulate-release": () => {
    const { doc, v } = current();
    releaseVersion(doc, v, "Effective date reached (scheduled release job)");
    commit("Effective date reached: the document is released.");
  },
  "add-comment": () => {
    if (!ui.comment.trim()) return toast("Write a comment first.", "warn");
    const { doc, v } = current();
    addComment(doc, v, ui.comment);
    ui.comment = "";
    commit("Comment added successfully.");
  },
  "toggle-compare": () => { ui.compare = !ui.compare; renderMain(); },
  "preview-file": () => {
    ui.compare = false;
    renderMain();
    document.getElementById("preview-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
    toast("Preview shown below. It is a placeholder in this demo.", "info");
  },
  "download": () => toast("Download is simulated in this demo.", "info"),
  "new-dcr": () => openModal("dcr", { changeType: "", reason: "", description: "", reference: "" }),

  "modal": el => openModal(el.dataset.modal, { comment: "", meaning: "", password: "", scheduled: false, effectiveDate: "", dept: "", reviewer: "" }),
  "close-modal": () => closeModal(),
  "open-drawer": el => { ui.drawer = el.dataset.drawer; ui.activityQuery = ""; renderDrawer(); },
  "close-drawer": () => { ui.drawer = null; renderDrawer(); },
};

function setRole(role) {
  state.role = role;
  ui.comment = "";
  ui.autosave = null;
  ui.popover = null;
  save();
  render();
  toast(`Now acting as ${ROLES[role].label}.`, "info");
  // A Quality Manager who switches in on a submitted document starts the review, as when opening it.
  if (state.view.name === "editor") {
    const { doc, v } = current();
    if (doc && role === "QM" && v.status === "SUBMITTED_TO_REDLINE") openDocument(doc.id, v.id);
  }
}

/* ═════════════════════════════ Field events ═════════════════════════════ */

function setAutosaveTitle(text) {
  const title = document.querySelector("#autosave-banner [data-banner-title]");
  if (title) title.textContent = /[.!?…]$/.test(text) ? text : `${text}.`;
}

function scheduleAutosave(doc, v) {
  clearTimeout(ui.autosaveTimer);
  setAutosaveTitle("Saving changes…");
  ui.autosaveTimer = setTimeout(() => {
    v.updatedAt = nowIso();
    save();
    ui.autosave = `Changes saved at ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
    setAutosaveTitle(ui.autosave);
  }, 700);
}

function refreshTable(key) {
  const tables = {
    approved: ["approved-table", approvedTable],
    folder: ["folder-table", folderTable],
    drafts: ["drafts-table", draftsTable],
    draftStatus: ["drafts-table", draftsTable],
  };
  const [id, build] = tables[key];
  const target = document.getElementById(id);
  if (target) target.innerHTML = build();
}

const UPLOAD_TYPES = /\.(pdf|docx?|xlsx|jpe?g|png)$/i;

function uploadFile(file) {
  if (!UPLOAD_TYPES.test(file.name)) return toast("Unsupported file type. Use PDF, DOCX, XLSX, JPEG or PNG.", "warn");
  const { doc, v } = current();
  if (!doc || !v) return;
  v.file = { name: file.name, size: `${Math.max(1, Math.round(file.size / 1024))} KB` };
  logActivity(doc, v, "Document file uploaded", file.name);
  commit("File uploaded. Only the file name is kept in this demo.");
}

function handleFieldEvent(event) {
  const el = event.target;
  const isChange = event.type === "change";

  if (el.dataset.mbind !== undefined && ui.modal) {
    const key = el.dataset.mbind;
    ui.modal.values[key] = readValue(el);
    if (isChange) {
      MODALS[ui.modal.kind].onChange?.(ui.modal.values, key);
      if (el.hasAttribute("data-rerender") || el.type === "file") renderModal();
    }
    return;
  }

  if (el.dataset.tbind !== undefined && ui.typeForm) {
    setPath(ui.typeForm, el.dataset.tbind, readValue(el));
    if (isChange && el.hasAttribute("data-rerender")) { syncTypeForm(); renderMain(); }
    return;
  }

  if (el.dataset.filter !== undefined) {
    ui.filters[el.dataset.filter] = el.value;
    return refreshTable(el.dataset.filter);
  }

  if (el.dataset.field !== undefined && !isChange) {
    const { doc, v } = current();
    v[el.dataset.field] = el.value;
    if (el.dataset.field === "title") {
      const heading = document.getElementById("doc-title");
      if (heading) heading.textContent = el.value || "Create new document";
    }
    return scheduleAutosave(doc, v);
  }

  if (el.hasAttribute("data-upload") && isChange) {
    const file = el.files[0];
    if (file) uploadFile(file);
    return;
  }

  if (el.id === "comment-box") {
    ui.comment = el.value;
    document.getElementById("comment-count").textContent = `${el.value.length}/500`;
    return;
  }

  if (el.id === "activity-search") {
    ui.activityQuery = el.value;
    document.getElementById("drawer-list").innerHTML = activityList(docById(state.view.docId));
  }
}

/* ═════════════════════════════ Listeners ═════════════════════════════ */

document.addEventListener("click", event => {
  // A click outside an open popover closes it.
  if (ui.popover && !event.target.closest(".popover, [data-act='toggle-popover']")) {
    ui.popover = null;
    renderChrome();
  }
  const el = event.target.closest("[data-act]");
  if (!el || el.disabled) return;
  event.preventDefault();
  ACTIONS[el.dataset.act]?.(el);
});

document.addEventListener("input", handleFieldEvent);
document.addEventListener("change", handleFieldEvent);

document.addEventListener("submit", event => {
  if (event.target.id !== "modal-form" || !ui.modal) return;
  event.preventDefault();
  const error = MODALS[ui.modal.kind].submit(ui.modal.values);
  if (error) {
    ui.modal.error = error;
    renderModal();
  }
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (ui.popover) { ui.popover = null; renderChrome(); }
  else if (ui.modal) closeModal();
  else if (ui.drawer) { ui.drawer = null; renderDrawer(); }
});

// Drag and drop onto the upload zone. Drops elsewhere are ignored so the browser doesn't navigate away to the file.
document.addEventListener("dragover", event => {
  if (!event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  const zone = event.target.closest?.("[data-dropzone]");
  event.dataTransfer.dropEffect = zone ? "copy" : "none";
  document.querySelectorAll("[data-dropzone]").forEach(item => item.classList.toggle("dragging", item === zone));
});
document.addEventListener("dragleave", event => {
  const zone = event.target.closest?.("[data-dropzone]");
  if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("dragging");
});
document.addEventListener("drop", event => {
  if (!event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  const zone = event.target.closest?.("[data-dropzone]");
  document.querySelectorAll("[data-dropzone]").forEach(item => item.classList.remove("dragging"));
  const file = event.dataTransfer.files[0];
  if (zone && file) uploadFile(file);
});

/* ═════════════════════════════ Start links ═════════════════════════════ */

// index.html?start=author|quality-manager|controller opens the demo as that role, on a document waiting for them.
// The case study page uses these links.
const START_LINKS = {
  "author":          { role: "CHAMPION",   docId: "d7" },
  "quality-manager": { role: "QM",         docId: "d4" },
  "controller":      { role: "CONTROLLER", docId: "d6" },
};

function startFromLink() {
  const start = START_LINKS[new URLSearchParams(location.search).get("start")];
  if (!start) return false;
  state.role = start.role;
  state.tab = "drafts";
  // The preferred document may have moved on in an earlier visit: fall back to any other that needs this role.
  const waiting = doc => doc && needsMyAction(latest(doc));
  const preferred = docById(start.docId);
  const doc = waiting(preferred) ? preferred : data().docs.find(waiting);
  if (doc) openDocument(doc.id);
  else go({ name: "home" });
  return true;
}

if (!startFromLink()) render();
