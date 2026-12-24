"use strict";

/* ═════════════════════════════ Modal form helpers ═════════════════════════════ */

function mSelect(key, options, value, opts = {}) {
  return `<select class="input" data-mbind="${key}" ${opts.rerender ? "data-rerender" : ""} ${opts.disabled ? "disabled" : ""}>${selectOptions(options, value, opts.placeholder ?? "Select")}</select>`;
}

function mInput(key, value, attrs = "") {
  return `<input class="input" data-mbind="${key}" value="${esc(value ?? "")}" ${attrs}>`;
}

function mTextarea(key, value, attrs = "") {
  return `<textarea class="input" data-mbind="${key}" ${attrs}>${esc(value ?? "")}</textarea>`;
}

// A label ending in " *" marks a required field.
function field(label, control, hint = "") {
  const required = /\s\*$/.test(label);
  return `<label class="field"><span class="field-label">${label.replace(/\s\*$/, "")}${required ? '<span class="req">*</span>' : ""}</span>${control}${hint ? `<span class="field-hint">${hint}</span>` : ""}</label>`;
}

function esignFields(values) {
  return `
    <div class="esign">
      <div class="esign-head">
        <span class="esign-icon">${icon("shield", "sm")}</span>
        <div><b>Electronic signature</b><small>Your signature and its meaning are recorded in the activity history.</small></div>
      </div>
      <div class="stack-sm">
        ${field("Signature meaning *", mSelect("meaning", SIGNATURE_MEANINGS.map(m => ({ value: m, label: m })), values.meaning, { placeholder: "Select signature meaning" }))}
        ${field("Password *", mInput("password", values.password, 'type="password" placeholder="Enter your password" autocomplete="off"'), "Demo: any password is accepted. Nothing is stored.")}
      </div>
    </div>`;
}

function esignError(values) {
  if (!values.meaning) return "Please select a signature meaning.";
  if (!values.password) return "Password is required to sign.";
  return "";
}

/* ═════════════════════════════ Modal definitions ═════════════════════════════
   body(values) returns html; submit(values) returns an error message or nothing. */

const MODALS = {
  newDocument: {
    title: "Create new document request",
    desc: "Create a new controlled document request and assign the required stakeholders.",
    confirm: "Create document",
    wide: true,
    body: values => {
      const qms = QUALITY_MANAGERS.filter(qm => qm.depts.includes(values.dept));
      const isChampion = state.role === "CHAMPION";
      return `
        <div class="form-grid">
          ${field("Document type *", mSelect("typeId", data().types.map(t => ({ value: t.id, label: `${t.name} (${t.code})` })), values.typeId, { rerender: true }))}
          ${field("Department *", mSelect("dept", DEPARTMENTS.map(d => ({ value: d.code, label: d.name })), values.dept, { rerender: true }))}
          ${field("Author (Document Champion) *",
            isChampion
              ? `<input class="input" value="${esc(ROLES.CHAMPION.person)} (you)" disabled>`
              : mSelect("author", AUTHORS.map(a => ({ value: a, label: a })), values.author),
            isChampion ? "You are the author of documents you create." : "")}
          ${field("Quality Manager *", mSelect("qm", qms.map(q => ({ value: q.name, label: q.name })), values.qm, {
            disabled: !values.dept, placeholder: values.dept ? "Select quality manager" : "Select department first",
          }))}
          ${field("Review period *", mSelect("reviewPeriod", REVIEW_PERIODS.map(p => ({ value: p, label: `${p} months` })), values.reviewPeriod))}
          <label class="switch-row" style="align-self:end;padding-bottom:10px">
            <input type="checkbox" class="switch" data-mbind="training" ${values.training ? "checked" : ""}>
            <span class="switch-text">Training required<small>Readers must complete training on release.</small></span>
          </label>
          <div class="full">${field("Description", mTextarea("description", values.description, 'maxlength="500" placeholder="Purpose of this document request"'), "Up to 500 characters.")}</div>
        </div>
        ${values.typeId && values.dept ? numberCallout(nextNumber(typeById(values.typeId), values.dept), "Document number will be") : ""}`;
    },
    onChange: (values, key) => {
      if (key === "typeId" && values.typeId) values.reviewPeriod = String(typeById(values.typeId).reviewPeriod);
      if (key === "dept") values.qm = "";
    },
    submit: values => {
      if (!values.typeId) return "Document type is required.";
      if (!values.dept) return "Department is required.";
      if (state.role !== "CHAMPION" && !values.author) return "Author is required.";
      if (!values.qm) return "Quality manager is required.";
      if (!values.reviewPeriod) return "Review period is required.";
      const doc = createDocument(values);
      closeModal();
      toast("Document created successfully.");
      openDocument(doc.id);
    },
  },

  recall: {
    title: "Recall document",
    desc: "The document returns to Draft so you can edit it and request approval again.",
    confirm: "Recall document",
    body: values => field("Reason (optional)", mTextarea("comment", values.comment, 'placeholder="Why are you recalling this document?"')),
    submit: values => {
      const { doc, v } = current();
      v.status = "DRAFT";
      addComment(doc, v, values.comment || "");
      logActivity(doc, v, "Document recalled", values.comment || "");
      closeModal();
      commit("Document recalled successfully.");
    },
  },

  qmApprove: {
    title: "Approve document",
    desc: "Approve this document as Quality Manager. It then goes to the Document Controller.",
    confirm: "Approve document",
    body: values => field("Approval comment", mTextarea("comment", values.comment, 'placeholder="Optional comment"')) + esignFields(values),
    submit: values => {
      const error = esignError(values);
      if (error) return error;
      const { doc, v } = current();
      v.status = "QM_APPROVED";
      v.reReview = null;
      addComment(doc, v, values.comment || "");
      logActivity(doc, v, "Approved (e-signed)", `Signature meaning: ${values.meaning}`);
      closeModal();
      commit("Document approved successfully.");
    },
  },

  revision: {
    title: "Request revision",
    desc: "The document returns to the Document Champion as a draft.",
    confirm: "Request revision",
    body: values => field("Comments *", mTextarea("comment", values.comment, 'placeholder="What needs to change?"')),
    submit: values => {
      if (!values.comment?.trim()) return "Comments are required.";
      const { doc, v } = current();
      sendBackToDraft(doc, v, values.comment.trim(), "Revision requested");
      closeModal();
      commit("Revision requested. The document is back with the Document Champion.");
    },
  },

  assignReviewer: {
    title: "Assign external reviewer",
    desc: "Select the department, position and reviewer for this document.",
    confirm: "Assign reviewer",
    body: values => {
      const reviewers = REVIEWERS.filter(r => r.dept === values.dept);
      return `
        ${field("Department *", mSelect("dept", DEPARTMENTS.map(d => ({ value: d.code, label: d.name })), values.dept, { rerender: true, placeholder: "Select department" }))}
        ${field("Reviewer *", mSelect("reviewer", reviewers.map(r => ({ value: r.name, label: `${r.name} · ${r.position}` })), values.reviewer, {
          disabled: !values.dept, placeholder: values.dept ? (reviewers.length ? "Select reviewer" : "No reviewers found") : "Select department first",
        }))}
        ${field("Comments *", mTextarea("comment", values.comment, 'placeholder="What should the reviewer focus on?"'))}`;
    },
    onChange: (values, key) => { if (key === "dept") values.reviewer = ""; },
    submit: values => {
      if (!values.dept) return "Department is required.";
      if (!values.reviewer) return "Reviewer is required.";
      if (!values.comment?.trim()) return "Comments are required.";
      const { doc, v } = current();
      v.status = "EXT_REVIEW";
      v.reviewer = { name: values.reviewer, dept: values.dept, completed: false };
      addComment(doc, v, values.comment.trim());
      logActivity(doc, v, "External reviewer assigned", `Assigned to ${values.reviewer}`);
      closeModal();
      commit(`Assigned to ${values.reviewer} for external review.`);
    },
  },

  reviewApprove: {
    title: "Approve review",
    desc: "Complete your review. The document returns to the Quality Manager.",
    confirm: "Approve review",
    body: values => field("Review comment *", mTextarea("comment", values.comment, 'placeholder="Summary of your review"')),
    submit: values => {
      if (!values.comment?.trim()) return "Review comment is required.";
      const { doc, v } = current();
      v.status = "IN_REVIEW";
      v.reviewer.completed = true;
      addComment(doc, v, values.comment.trim());
      logActivity(doc, v, "External review completed", values.comment.trim());
      closeModal();
      commit("Review completed. The document is back with the Quality Manager.");
    },
  },

  controllerApprove: {
    title: "Document Controller approval",
    desc: "Configure the release and sign to approve.",
    confirm: "Approve",
    wide: true,
    body: values => {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      return `
        <div class="subpanel">
          <label class="switch-row">
            <input type="checkbox" class="switch" data-mbind="scheduled" data-rerender ${values.scheduled ? "checked" : ""}>
            <span class="switch-text">Scheduled for release<small>Release the document on an effective date. Leave off to release immediately.</small></span>
          </label>
          ${values.scheduled ? `<div style="margin-top:16px">${field("Effective date *", mInput("effectiveDate", values.effectiveDate, `type="date" min="${tomorrow}"`))}</div>` : ""}
        </div>
        ${field("Comment", mTextarea("comment", values.comment, 'placeholder="Optional comment"'))}
        ${esignFields(values)}`;
    },
    submit: values => {
      if (values.scheduled && !values.effectiveDate) return "Effective date is required for a scheduled release.";
      const error = esignError(values);
      if (error) return error;
      const { doc, v } = current();
      addComment(doc, v, values.comment || "");
      if (values.scheduled) {
        v.status = "PENDING_RELEASE";
        v.effectiveDate = new Date(values.effectiveDate + "T00:00:00").toISOString();
        logActivity(doc, v, "Approved, release scheduled (e-signed)", `Effective date: ${fmtDate(v.effectiveDate)} · ${values.meaning}`);
        closeModal();
        return commit("Release scheduled.");
      }
      logActivity(doc, v, "Approved (e-signed)", `Signature meaning: ${values.meaning}`);
      releaseVersion(doc, v, "Released immediately");
      closeModal();
      commit("Document released. It is now a controlled document.");
    },
  },

  returnForReReview: {
    title: "Return for re-review",
    desc: "The document goes back to the Quality Manager, who reviews it again before it can be released.",
    confirm: "Return for re-review",
    body: values => field("Comments *", mTextarea("comment", values.comment, 'placeholder="What should the Quality Manager look at again?"')),
    submit: values => {
      if (!values.comment?.trim()) return "Comments are required.";
      const { doc, v } = current();
      returnForReReview(doc, v, values.comment.trim());
      closeModal();
      commit("Returned for re-review. The document is back with the Quality Manager.");
    },
  },

  dcr: {
    title: "Document Change Request",
    desc: "Submit a formal request for document modification.",
    confirm: "Submit request",
    wide: true,
    body: values => {
      const released = releasedVersion(docById(state.view.docId));
      return `
        <div class="file-group"><span class="eyebrow">Previous approved version · v${esc(released.version)}</span>${released.file ? fileRow(released.file) : `<p class="muted">No file on the released version.</p>`}</div>
        ${field("Change type *", mSelect("changeType", [{ value: "MINOR", label: "Minor change (e.g. 1.0 → 1.1)" }, { value: "MAJOR", label: "Major change (e.g. 1.0 → 2.0)" }], values.changeType, { placeholder: "Select change type" }))}
        ${field("Reason for change *", mTextarea("reason", values.reason, 'placeholder="Explain why this change is required"'))}
        ${field("Description of change *", mTextarea("description", values.description, 'placeholder="Brief description of the proposed changes"'))}
        <div class="field">
          <span class="field-label">Reference document</span>
          <label class="attach">
            <input type="file" data-mbind="reference">
            ${icon("paperclip")}
            <span class="attach-text">${values.reference ? esc(values.reference) : "Attach a reference document"}<small>${values.reference ? "Click to replace" : "Optional · only the file name is kept in this demo"}</small></span>
          </label>
        </div>`;
    },
    submit: values => {
      if (!values.changeType) return "Please select a change type.";
      if ((values.reason ?? "").trim().length < 5) return "Please provide the reason for this change.";
      if ((values.description ?? "").trim().length < 5) return "Please enter a brief description of the proposed changes.";
      const doc = docById(state.view.docId);
      const v = initiateDcr(doc, values);
      closeModal();
      toast(`Document Change Request initiated. Draft v${v.version} created for ${doc.author}.`);
      go({ name: "editor", docId: doc.id, versionId: v.id });
    },
  },

  resetDemo: {
    title: "Reset the demo?",
    desc: "This can't be undone.",
    confirm: "Reset demo",
    danger: true,
    body: () => `<p class="muted">All changes made in this browser will be lost and the sample records will be restored.</p>`,
    submit: () => {
      state = defaultState();
      Object.assign(ui, { modal: null, drawer: null, popover: null, typeForm: null, comment: "", autosave: null, compare: false, activityQuery: "" });
      ui.filters = { approved: "", folder: "", drafts: "", draftStatus: "", draftScope: "all" };
      save();
      render();
      toast("Demo data reset.");
    },
  },
};

function openModal(kind, values = {}) {
  ui.modal = { kind, values, error: "" };
  ui.popover = null;
  renderChrome();
  renderModal();
  document.querySelector("#modal-form .modal-body .input:not([disabled]), #modal-form .modal-body .switch")?.focus();
}

function closeModal() {
  ui.modal = null;
  renderModal();
}

function renderModal() {
  const root = document.getElementById("modal-root");
  if (!ui.modal) {
    root.innerHTML = "";
    return;
  }
  const def = MODALS[ui.modal.kind];
  const values = ui.modal.values;
  root.innerHTML = `
    <div class="backdrop">
      <form class="modal ${def.wide ? "wide" : ""}" id="modal-form" novalidate role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-head">
          <div><h2 id="modal-title">${esc(def.title)}</h2>${def.desc ? `<p>${esc(def.desc)}</p>` : ""}</div>
          <button type="button" class="close-btn" data-act="close-modal" aria-label="Close">${icon("x")}</button>
        </div>
        <div class="modal-body">
          ${def.body(values)}
          ${ui.modal.error ? `<div class="form-error" role="alert">${icon("alert", "sm")}<span>${esc(ui.modal.error)}</span></div>` : ""}
        </div>
        <div class="modal-foot">
          <button type="button" class="btn" data-act="close-modal">Cancel</button>
          <button type="submit" class="btn ${def.danger ? "btn-danger" : "btn-primary"}">${esc(def.confirm)}</button>
        </div>
      </form>
    </div>`;
}

/* ═════════════════════════════ Drawers ═════════════════════════════ */

function renderDrawer() {
  const root = document.getElementById("drawer-root");
  const doc = docById(state.view.docId);
  if (!ui.drawer || !doc) {
    root.innerHTML = "";
    return;
  }
  const isActivity = ui.drawer === "activity";
  root.innerHTML = `
    <div class="drawer-back" data-act="close-drawer"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="modal-head">
        <div>
          <h2 id="drawer-title">${isActivity ? "Activity history" : "All comments"}</h2>
          <p>${isActivity ? "Complete approval and workflow timeline · " : ""}<span class="mono">${esc(doc.number)}</span></p>
        </div>
        <button type="button" class="close-btn" data-act="close-drawer" aria-label="Close">${icon("x")}</button>
      </div>
      ${isActivity ? `
        <div class="drawer-tools">
          <label class="search">${icon("search")}<span class="sr-only">Search activity</span>
            <input class="input" id="activity-search" type="search" placeholder="Search activity, person, role or comment" value="${esc(ui.activityQuery)}"></label>
        </div>` : ""}
      <div class="drawer-body" id="drawer-list">${isActivity ? activityList(doc) : commentList()}</div>
    </aside>`;
}

// Colour and icon of a timeline entry, from the wording of its action.
function activityStyle(action) {
  const text = action.toLowerCase();
  if (text.includes("release scheduled")) return ["amber", "clock"];
  if (text.includes("released")) return ["green", "shieldCheck"];
  if (text.includes("approved") || text.includes("review completed")) return ["teal", "check"];
  if (text.includes("revision") || text.includes("returned") || text.includes("recalled")) return ["orange", "undo"];
  if (text.includes("change request")) return ["blue", "delta"];
  if (text.includes("submitted")) return ["blue", "send"];
  if (text.includes("reviewer") || text.includes("review started")) return ["violet", "eye"];
  if (text.includes("upload")) return ["violet", "upload"];
  if (text.includes("created")) return ["gray", "filePlus"];
  return ["gray", "save"];
}

function activityList(doc) {
  const query = ui.activityQuery.toLowerCase();
  const items = doc.versions
    .flatMap(v => v.activity.map(item => ({ ...item, version: v.version })))
    .filter(item => !query || `${item.action} ${item.by} ${item.role} ${item.comment}`.toLowerCase().includes(query))
    .sort((a, b) => b.at.localeCompare(a.at));
  if (!items.length) return emptyState(query ? "No activity matches your search." : "No activity history available.");
  return `<ol class="timeline">${items.map(item => {
    const [tone, iconName] = activityStyle(item.action);
    return `
      <li class="tl-item">
        <span class="tl-dot tone-${tone}">${icon(iconName)}</span>
        <div class="tl-head"><b>${esc(item.action)}</b><span class="mono-chip xs">v${esc(item.version)}</span></div>
        <div class="tl-meta">${esc(item.by)} · ${esc(item.role)} · ${fmtDateTime(item.at)}</div>
        ${item.comment ? `<div class="tl-comment">${esc(item.comment)}</div>` : ""}
      </li>`;
  }).join("")}</ol>`;
}

function commentList() {
  const { v } = current();
  if (!v?.comments.length) return emptyState("No comments yet.");
  return `<div class="comments">${[...v.comments].reverse().map(commentItem).join("")}</div>`;
}
