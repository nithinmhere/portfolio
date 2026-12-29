"use strict";

/* ═════════════════════════════ State ═════════════════════════════ */

const STORAGE_KEY = "qore-dc-demo-v2";

// Persisted: role, tab, view and all demo data.
// Not persisted (ui): modal, drawer, popover, sidebar group, filters, form drafts.
let state = loadState();
const ui = {
  modal: null,
  drawer: null,
  popover: null,          // "roles" | "user" | "demo" | null
  navOpen: true,          // Document Control group in the sidebar
  activityQuery: "",
  comment: "",
  compare: false,
  filters: { approved: "", folder: "", drafts: "", draftStatus: "", draftScope: "all" },
  typeForm: null,
  toastTimer: null,
  autosaveTimer: null,
  autosave: null,
};

function defaultState() {
  return { role: "CHAMPION", tab: "controlled", view: { name: "home" }, data: seedData() };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.data) return saved;
  } catch (err) { /* ignore broken storage */ }
  return defaultState();
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) { /* storage full or disabled: the demo still works in memory */ }
}

const data = () => state.data;
const typeById = id => data().types.find(type => type.id === id);
const schemeById = id => data().schemes.find(scheme => scheme.id === id);
const docById = id => data().docs.find(doc => doc.id === id);
const latest = doc => doc.versions[doc.versions.length - 1];
const releasedVersion = doc => doc.versions.find(v => v.status === "RELEASED");

function current() {
  const doc = docById(state.view.docId);
  const version = doc?.versions.find(v => v.id === state.view.versionId) ?? (doc ? latest(doc) : null);
  return { doc, v: version };
}

function actorName(doc, v) {
  switch (state.role) {
    case "CHAMPION": return doc.author;
    case "QM": return doc.qm;
    case "REVIEWER": return v.reviewer?.name ?? "External Reviewer";
    default: return CONTROLLER_NAME;
  }
}

function logActivity(doc, v, action, comment = "") {
  v.activity.push({ id: uid("a"), at: nowIso(), by: actorName(doc, v), role: ROLES[state.role].label, action, comment });
  v.updatedAt = nowIso();
}

function addComment(doc, v, text) {
  if (!text.trim()) return;
  v.comments.push({ id: uid("c"), at: nowIso(), by: actorName(doc, v), role: ROLES[state.role].label, text: text.trim() });
}

/* ═════════════════════════════ Numbering ═════════════════════════════ */

function buildNumber(scheme, typeCode, deptCode, seq) {
  const date = new Date();
  const values = {
    TYPE: typeCode || "TYPE",
    DEPT: deptCode || "DEPT",
    YYYY: String(date.getFullYear()),
    YY: String(date.getFullYear()).slice(2),
    MM: String(date.getMonth() + 1).padStart(2, "0"),
    SEQ: String(seq).padStart(3, "0"),
  };
  return scheme.format.map(part => values[part]).join(scheme.separator);
}

function nextNumber(type, deptCode) {
  const scheme = schemeById(type.schemeId);
  const taken = new Set(data().docs.map(doc => doc.number));
  let seq = 1;
  while (taken.has(buildNumber(scheme, type.code, deptCode, seq))) seq++;
  return buildNumber(scheme, type.code, deptCode, seq);
}

/* ═════════════════════════════ Workflow rules ═════════════════════════════ */

const canCreateDocument = () => state.role === "CHAMPION" || state.role === "QM";
const isControlled = v => v.status === "RELEASED" || v.status === "SUPERSEDED";

function canView(doc, v) {
  if (isControlled(v)) return true;
  if (state.role === "REVIEWER") return Boolean(v.reviewer);
  return true;
}

// The role expected to act next at each status.
function nextActor(v) {
  switch (v.status) {
    case "DRAFT": return "CHAMPION";
    case "SUBMITTED_TO_REDLINE":
    case "IN_REVIEW": return "QM";
    case "EXT_REVIEW": return "REVIEWER";
    default: return "CONTROLLER";
  }
}

function needsMyAction(v, role = state.role) {
  if (isControlled(v)) return false;
  if (v.status === "PENDING_RELEASE") return false;
  return nextActor(v) === role;
}

// Documents waiting on a role; used by the sidebar badge and role switcher.
function actionCount(role = state.role) {
  return data().docs.filter(doc => needsMyAction(latest(doc), role)).length;
}

function nextStepHint(v) {
  switch (v.status) {
    case "DRAFT":
      if (v.revisionRequested) return "Document Champion: address the requested changes, then click Request approval again.";
      if (v.origin === "CHANGE_REQUEST" && !v.file) return "Document Champion: upload the updated document for this new version, then click Request approval.";
      return "Document Champion: enter a title and description, upload the file, then click Request approval.";
    case "SUBMITTED_TO_REDLINE":
      return "Quality Manager: opening this document starts the review (status becomes In Review). Until then the Champion can still recall it.";
    case "IN_REVIEW":
      if (v.reReview) return "Quality Manager: review it again, then approve it or request a revision from the Document Champion.";
      return "Quality Manager: approve with an e-signature, request a revision, or assign an external reviewer.";
    case "EXT_REVIEW":
      return "External Reviewer: review the document and click Approve review. It then returns to the Quality Manager.";
    case "QM_APPROVED":
      return "Document Controller: approve with a release configuration (now or on an effective date) and an e-signature, or return it to the Quality Manager for re-review.";
    case "PENDING_RELEASE":
      return `Release is scheduled for ${fmtDate(v.effectiveDate)}. Use "Simulate effective date" to release it now.`;
    case "RELEASED":
      return "Released and controlled. A Document Controller can raise a Document Change Request (DCR) from the versions page to start a new version.";
    default:
      return "This version was replaced by a newer released version.";
  }
}

function metrics() {
  const docs = data().docs;
  return {
    controlled: docs.filter(doc => releasedVersion(doc)).length,
    draft: docs.filter(doc => latest(doc).status === "DRAFT").length,
    redline: docs.filter(doc => REDLINE_STATUSES.includes(latest(doc).status)).length,
  };
}

/* ═════════════════════════════ Workflow actions ═════════════════════════════ */

function createDocument(values) {
  const type = typeById(values.typeId);
  const author = state.role === "CHAMPION" ? ROLES.CHAMPION.person : values.author;
  const doc = {
    id: uid("d"),
    number: nextNumber(type, values.dept),
    typeId: type.id,
    dept: values.dept,
    author,
    qm: values.qm,
    reviewPeriod: Number(values.reviewPeriod),
    training: Boolean(values.training),
    createdAt: nowIso(),
    versions: [makeVersion("1.0", "DRAFT", "", values.description || "")],
  };
  data().docs.push(doc);
  const v = latest(doc);
  logActivity(doc, v, "Document request created", `Author: ${author} · Quality Manager: ${values.qm}`);
  return doc;
}

function requestApproval(doc, v) {
  if (!v.file) return toast("Please upload a document file.", "alert");
  if (!v.title.trim()) return toast("Document title is required.", "alert");
  if (!v.description.trim()) return toast("Description is required.", "alert");
  v.status = "SUBMITTED_TO_REDLINE";
  v.revisionRequested = null;
  logActivity(doc, v, "Submitted for approval");
  commit("Document submitted for approval. It is now locked for editing.");
}

function startReview(doc, v) {
  v.status = "IN_REVIEW";
  logActivity(doc, v, "Review started");
}

function sendBackToDraft(doc, v, comment, action) {
  v.status = "DRAFT";
  v.reReview = null;
  v.revisionRequested = { by: actorName(doc, v), role: ROLES[state.role].label, comment, at: nowIso() };
  addComment(doc, v, comment);
  logActivity(doc, v, action, comment);
}

function returnForReReview(doc, v, comment) {
  v.status = "IN_REVIEW";
  v.reReview = { by: actorName(doc, v), role: ROLES[state.role].label, comment, at: nowIso() };
  addComment(doc, v, comment);
  logActivity(doc, v, "Returned for re-review", comment);
}

function releaseVersion(doc, v, note) {
  doc.versions.forEach(other => {
    if (other !== v && other.status === "RELEASED") other.status = "SUPERSEDED";
  });
  v.status = "RELEASED";
  v.releasedAt = nowIso();
  v.effectiveDate = null;
  logActivity(doc, v, "Released", note);
}

function initiateDcr(doc, values) {
  const released = releasedVersion(doc);
  const [major, minor] = released.version.split(".").map(Number);
  const version = values.changeType === "MAJOR" ? `${major + 1}.0` : `${major}.${minor + 1}`;
  const dcr = {
    changeType: values.changeType,
    reason: values.reason.trim(),
    description: values.description.trim(),
    reference: values.reference || null,
    initiatedBy: CONTROLLER_NAME,
    at: nowIso(),
  };
  const v = makeVersion(version, "DRAFT", released.title, released.description, { prevFile: released.file?.name, dcr });
  doc.versions.push(v);
  logActivity(doc, v, "Document Change Request initiated", dcr.reason);
  return v;
}
