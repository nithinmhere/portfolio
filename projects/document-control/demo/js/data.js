"use strict";

/* ═════════════════════════════ Constants ═════════════════════════════ */

const YEAR = new Date().getFullYear();

const ROLES = {
  CHAMPION:   { label: "Document Champion",   short: "Champion",   person: "Alex Morgan" },
  QM:         { label: "Quality Manager",     short: "QM",         person: "Priya Nair" },
  REVIEWER:   { label: "External Reviewer",   short: "Reviewer",   person: "Assigned reviewer" },
  CONTROLLER: { label: "Document Controller", short: "Controller", person: "Jordan Blake" },
};

const STATUS_LABELS = {
  DRAFT: "Draft",
  SUBMITTED_TO_REDLINE: "Submitted to Redline",
  IN_REVIEW: "In Review",
  EXT_REVIEW: "Awaiting Review",
  QM_APPROVED: "QM Approved",
  PENDING_RELEASE: "Pending Release",
  RELEASED: "Released",
  SUPERSEDED: "Superseded",
};

// Colour tone and icon of each status chip.
const STATUS_META = {
  DRAFT:                { tone: "gray",   icon: "pen" },
  SUBMITTED_TO_REDLINE: { tone: "blue",   icon: "send" },
  IN_REVIEW:            { tone: "violet", icon: "eye" },
  EXT_REVIEW:           { tone: "orange", icon: "users" },
  QM_APPROVED:          { tone: "teal",   icon: "check" },
  PENDING_RELEASE:      { tone: "amber",  icon: "clock" },
  RELEASED:             { tone: "green",  icon: "shieldCheck" },
  SUPERSEDED:           { tone: "muted",  icon: "layers" },
};

// Steps of the workflow stepper; External Review is a sub-state of In Review.
const STEPS = [
  { key: "DRAFT", label: "Draft" },
  { key: "SUBMITTED_TO_REDLINE", label: "Submitted" },
  { key: "IN_REVIEW", label: "QM Review" },
  { key: "QM_APPROVED", label: "QM Approved" },
  { key: "PENDING_RELEASE", label: "Pending Release" },
  { key: "RELEASED", label: "Released" },
];
const STATUS_RANK = {
  DRAFT: 0, SUBMITTED_TO_REDLINE: 1, IN_REVIEW: 2, EXT_REVIEW: 2,
  QM_APPROVED: 3, PENDING_RELEASE: 4, RELEASED: 5, SUPERSEDED: 5,
};
const REDLINE_STATUSES = ["SUBMITTED_TO_REDLINE", "IN_REVIEW", "EXT_REVIEW", "QM_APPROVED", "PENDING_RELEASE"];
const AUTHOR_SUBMITTED_STATUSES = ["SUBMITTED_TO_REDLINE", "IN_REVIEW", "EXT_REVIEW", "QM_APPROVED", "PENDING_RELEASE"];

const DEPARTMENTS = [
  { code: "QA",  name: "Quality Assurance" },
  { code: "MFG", name: "Manufacturing" },
  { code: "RA",  name: "Regulatory Affairs" },
  { code: "RD",  name: "Research & Development" },
];
const AUTHORS = ["Alex Morgan", "Taylor Reed"];
const QUALITY_MANAGERS = [
  { name: "Priya Nair", depts: ["QA", "MFG", "RA", "RD"] },
  { name: "Daniel Kim", depts: ["MFG", "RD"] },
];
const REVIEWERS = [
  { name: "Sam Lee",     dept: "RD",  position: "R&D Engineer" },
  { name: "Chris Diaz",  dept: "RA",  position: "Regulatory Specialist" },
  { name: "Maria Lopez", dept: "MFG", position: "Production Supervisor" },
  { name: "Noah Patel",  dept: "QA",  position: "QA Auditor" },
];
const CONTROLLER_NAME = "Jordan Blake";
const SIGNATURE_MEANINGS = [
  "I approve the content of this document",
  "I have reviewed this document",
  "I authorize the release of this document",
];
const REVIEW_PERIODS = ["6", "12", "24", "36"];
const NUMBER_COMPONENTS = {
  TYPE: "Type code",
  DEPT: "Department code",
  YYYY: "Year (4 digits)",
  YY: "Year (2 digits)",
  MM: "Month",
  SEQ: "Sequence number",
};

// Icon and tint of each document type, by type code. Other codes get a file icon and a tone from TYPE_TONES.
const TYPE_STYLES = {
  SOP: { icon: "fileText",   tone: "violet" },
  WI:  { icon: "listChecks", tone: "blue" },
  POL: { icon: "book",       tone: "orange" },
  FRM: { icon: "sheet",      tone: "teal" },
};
const TYPE_TONES = ["violet", "blue", "orange", "teal", "green", "amber"];
const AVATAR_TONES = ["green", "violet", "blue", "orange", "teal", "pink"];

/* ═════════════════════════════ Helpers ═════════════════════════════ */

function esc(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, ch => map[ch]);
}

function uid(prefix) {
  return prefix + "-" + Math.random().toString(36).slice(2, 9);
}

function daysAgo(days, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function nowIso() {
  return new Date().toISOString();
}

function fmtDateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString([], { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" });
}

function initials(name) {
  return String(name || "?").split(" ").map(part => part[0]).join("").slice(0, 2).toUpperCase();
}

function deptName(code) {
  return DEPARTMENTS.find(dept => dept.code === code)?.name ?? code;
}

function fileKind(name) {
  return (String(name).split(".").pop() || "FILE").toUpperCase().slice(0, 4);
}

function hashTone(text, tones) {
  let hash = 0;
  for (const ch of String(text)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return tones[hash % tones.length];
}

/* ═════════════════════════════ Seed data ═════════════════════════════ */

function makeVersion(version, status, title, description, opts = {}) {
  return {
    id: uid("v"),
    version,
    status,
    title,
    description,
    file: opts.file ? { name: opts.file, size: opts.size ?? "248 KB" } : null,
    prevFile: opts.prevFile ? { name: opts.prevFile, size: "231 KB" } : null,
    origin: opts.dcr ? "CHANGE_REQUEST" : "NEW",
    dcr: opts.dcr ?? null,
    reviewer: opts.reviewer ?? null,
    revisionRequested: opts.revisionRequested ?? null,
    reReview: null,   // set when the Document Controller returns an approved version to the Quality Manager
    effectiveDate: opts.effectiveDate ?? null,
    releasedAt: opts.releasedAt ?? null,
    updatedAt: opts.updatedAt ?? daysAgo(1),
    comments: opts.comments ?? [],
    activity: opts.activity ?? [],
  };
}

// Builds a plausible activity history up to the given status.
function seedHistory(status, people, startDaysAgo, extra = {}) {
  const items = [];
  let day = startDaysAgo;
  const add = (by, role, action, comment = "") =>
    items.push({ id: uid("a"), at: daysAgo(day--), by, role, action, comment });
  const rank = STATUS_RANK[status];

  if (extra.dcr) {
    add(CONTROLLER_NAME, "Document Controller", "Document Change Request initiated", extra.dcr.reason);
    add(people.author, "Document Champion", "Updated document uploaded");
  } else {
    add(people.qm, "Quality Manager", "Document request created", `Author assigned: ${people.author}`);
    add(people.author, "Document Champion", "Draft saved");
  }
  if (rank >= 1) add(people.author, "Document Champion", "Submitted for approval");
  if (rank >= 2) add(people.qm, "Quality Manager", "Review started");
  if (status === "EXT_REVIEW") add(people.qm, "Quality Manager", "External reviewer assigned", `Assigned to ${extra.reviewer}`);
  if (rank >= 3) add(people.qm, "Quality Manager", "Approved (e-signed)", `Signature meaning: ${SIGNATURE_MEANINGS[0]}`);
  if (status === "PENDING_RELEASE") add(CONTROLLER_NAME, "Document Controller", "Approved, release scheduled (e-signed)", `Effective date: ${fmtDate(extra.effectiveDate)}`);
  if (rank >= 5) add(CONTROLLER_NAME, "Document Controller", "Approved and released (e-signed)", `Signature meaning: ${SIGNATURE_MEANINGS[2]}`);
  return items;
}

function makeDoc(id, number, typeId, dept, people, versions, extra = {}) {
  return {
    id, number, typeId, dept,
    author: people.author,
    qm: people.qm,
    reviewPeriod: extra.reviewPeriod ?? 24,
    training: extra.training ?? false,
    createdAt: versions[0].activity[0]?.at ?? daysAgo(30),
    versions,
  };
}

function seedData() {
  const types = [
    { id: "t-sop", name: "Standard Operating Procedure", code: "SOP", description: "Step-by-step instructions for routine operations.", reviewPeriod: 24, esign: true, schemeId: "s-std" },
    { id: "t-wi",  name: "Work Instruction", code: "WI", description: "Detailed task-level instructions.", reviewPeriod: 12, esign: true, schemeId: "s-std" },
    { id: "t-pol", name: "Policy", code: "POL", description: "Organization-wide policies.", reviewPeriod: 36, esign: true, schemeId: "s-simple" },
    { id: "t-frm", name: "Form", code: "FRM", description: "Templates and forms used to capture records.", reviewPeriod: 24, esign: true, schemeId: "s-std" },
  ];
  const schemes = [
    { id: "s-std", name: "Standard Numbering", code: "STD", format: ["TYPE", "DEPT", "YYYY", "SEQ"], separator: "-", reset: "YEARLY", description: "Type, department, year and sequence." },
    { id: "s-simple", name: "Simple Numbering", code: "SIMPLE", format: ["TYPE", "SEQ"], separator: "-", reset: "NEVER", description: "Type and a running sequence." },
  ];

  const alex = { author: "Alex Morgan", qm: "Priya Nair" };
  const taylor = { author: "Taylor Reed", qm: "Priya Nair" };
  const taylorMfg = { author: "Taylor Reed", qm: "Daniel Kim" };

  const cleaningDcr = { changeType: "MAJOR", reason: "Regulatory compliance update.", description: "Revised acceptance criteria and added a visual inspection step.", reference: "audit-finding-12.pdf", initiatedBy: CONTROLLER_NAME, at: daysAgo(40) };
  const retentionDcr = { changeType: "MINOR", reason: "Retention period for electronic records changed.", description: "Update section 4.2 retention table.", reference: null, initiatedBy: CONTROLLER_NAME, at: daysAgo(2) };

  const docs = [
    makeDoc("d1", `SOP-QA-${YEAR}-001`, "t-sop", "QA", alex, [
      makeVersion("1.0", "SUPERSEDED", "Equipment Cleaning Procedure", "Defines the cleaning of production equipment.", { file: "equipment-cleaning-v1.pdf", releasedAt: daysAgo(295), updatedAt: daysAgo(295), activity: seedHistory("RELEASED", alex, 300) }),
      makeVersion("2.0", "RELEASED", "Equipment Cleaning Procedure", "Defines the cleaning of production equipment.", { file: "equipment-cleaning-v2.pdf", prevFile: "equipment-cleaning-v1.pdf", dcr: cleaningDcr, releasedAt: daysAgo(35), updatedAt: daysAgo(35), activity: seedHistory("RELEASED", alex, 40, { dcr: cleaningDcr }) }),
    ]),
    makeDoc("d2", `WI-MFG-${YEAR}-001`, "t-wi", "MFG", taylorMfg, [
      makeVersion("1.0", "RELEASED", "Calibration Procedure for Devices", "Calibration steps for measuring devices.", { file: "calibration-procedure.docx", releasedAt: daysAgo(65), updatedAt: daysAgo(65), activity: seedHistory("RELEASED", taylorMfg, 70) }),
    ], { reviewPeriod: 12, training: true }),
    makeDoc("d3", "POL-001", "t-pol", "QA", alex, [
      makeVersion("1.0", "RELEASED", "Document Retention Policy", "How long quality records are kept.", { file: "retention-policy.pdf", releasedAt: daysAgo(125), updatedAt: daysAgo(125), activity: seedHistory("RELEASED", alex, 130) }),
      makeVersion("1.1", "DRAFT", "Document Retention Policy", "How long quality records are kept.", { prevFile: "retention-policy.pdf", dcr: retentionDcr, updatedAt: daysAgo(2), activity: [{ id: uid("a"), at: daysAgo(2), by: CONTROLLER_NAME, role: "Document Controller", action: "Document Change Request initiated", comment: retentionDcr.reason }] }),
    ], { reviewPeriod: 36 }),
    makeDoc("d4", `SOP-QA-${YEAR}-002`, "t-sop", "QA", taylor, [
      makeVersion("1.0", "IN_REVIEW", "Sterilization Validation Protocol", "Validation of the steam sterilization cycle.", { file: "sterilization-validation.pdf", updatedAt: daysAgo(3), activity: seedHistory("IN_REVIEW", taylor, 8) }),
    ], { training: true }),
    makeDoc("d5", `SOP-RA-${YEAR}-001`, "t-sop", "RA", alex, [
      makeVersion("1.0", "SUBMITTED_TO_REDLINE", "Complaint Handling Procedure", "Intake, investigation and closure of customer complaints.", { file: "complaint-handling.docx", updatedAt: daysAgo(1), activity: seedHistory("SUBMITTED_TO_REDLINE", alex, 5) }),
    ]),
    makeDoc("d6", `FRM-MFG-${YEAR}-001`, "t-frm", "MFG", taylorMfg, [
      makeVersion("1.0", "QM_APPROVED", "Batch Record Template", "Template for recording batch production.", { file: "batch-record-template.xlsx", updatedAt: daysAgo(1), activity: seedHistory("QM_APPROVED", taylorMfg, 9) }),
    ]),
    makeDoc("d7", `WI-QA-${YEAR}-001`, "t-wi", "QA", alex, [
      makeVersion("1.0", "DRAFT", "Incoming Inspection", "Inspection of incoming raw materials.", {
        file: "incoming-inspection.pdf", updatedAt: daysAgo(1),
        revisionRequested: { by: "Priya Nair", role: "Quality Manager", comment: "Add sampling plan reference (AQL table) to section 5.", at: daysAgo(1) },
        comments: [{ id: uid("c"), at: daysAgo(1), by: "Priya Nair", role: "Quality Manager", text: "Add sampling plan reference (AQL table) to section 5." }],
        activity: [
          ...seedHistory("IN_REVIEW", alex, 7),
          { id: uid("a"), at: daysAgo(1), by: "Priya Nair", role: "Quality Manager", action: "Revision requested", comment: "Add sampling plan reference (AQL table) to section 5." },
        ],
      }),
    ], { reviewPeriod: 12 }),
    makeDoc("d8", `SOP-RD-${YEAR}-001`, "t-sop", "RD", taylor, [
      makeVersion("1.0", "EXT_REVIEW", "Design Review Procedure", "How design reviews are planned and recorded.", { file: "design-review.pdf", reviewer: { name: "Sam Lee", dept: "RD", completed: false }, updatedAt: daysAgo(2), activity: seedHistory("EXT_REVIEW", taylor, 8, { reviewer: "Sam Lee" }) }),
    ]),
    makeDoc("d9", "POL-002", "t-pol", "QA", alex, [
      makeVersion("1.0", "PENDING_RELEASE", "Training Policy", "Training requirements for all staff.", { file: "training-policy.pdf", effectiveDate: daysAgo(-5), updatedAt: daysAgo(1), activity: seedHistory("PENDING_RELEASE", alex, 10, { effectiveDate: daysAgo(-5) }) }),
    ], { reviewPeriod: 36, training: true }),
    makeDoc("d10", `FRM-QA-${YEAR}-001`, "t-frm", "QA", alex, [
      makeVersion("1.0", "DRAFT", "", "", { updatedAt: daysAgo(0), activity: seedHistory("DRAFT", alex, 0).slice(0, 1) }),
    ]),
  ];

  return { types, schemes, docs };
}
