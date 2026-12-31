"use strict";

/* ═════════════════════════════ Sample data ═════════════════════════════
   Everything here is fictional. People match the Design Control and Document Control demos.
   Edit this file to change what the demo starts with. */

const DEPARTMENTS = [
  { id: "exe", code: "EXE", name: "Executive Management", description: "Sets the quality policy and is accountable for the quality management system." },
  { id: "qa",  code: "QA",  name: "Quality Assurance", description: "Runs the quality management system, internal audits and corrective actions." },
  { id: "ra",  code: "RA",  name: "Regulatory Affairs", description: "Handles submissions, registrations and contact with authorities." },
  { id: "rd",  code: "RD",  name: "Research & Development", description: "Designs, verifies and documents new devices." },
  { id: "mfg", code: "MFG", name: "Manufacturing", description: "Builds, inspects and releases devices." },
  { id: "trn", code: "TRN", name: "Training", description: "Plans and records staff training. No positions are set up yet." },
];

const JOB_TITLES = [
  { id: "t1", name: "Executive", code: "EXEC" },
  { id: "t2", name: "Head of Department", code: "HOD" },
  { id: "t3", name: "Manager", code: "MGR" },
  { id: "t4", name: "Specialist", code: "SPEC" },
  { id: "t5", name: "Engineer", code: "ENG" },
  { id: "t6", name: "Supervisor", code: "SUPV" },
  { id: "t7", name: "Inspector", code: "INSP" },
  { id: "t8", name: "Consultant", code: "CONS" },
];

const USERS = [
  ["jonas", "Jonas Meyer"], ["lena", "Lena Ortiz"], ["mei", "Mei Chen"], ["maria", "Maria Lopez"],
  ["danielk", "Daniel Kim"], ["sam", "Sam Okafor"], ["priya", "Priya Nair"], ["danielw", "Daniel Weiss"],
  ["jordan", "Jordan Blake"], ["noah", "Noah Patel"], ["tom", "Tom Becker"], ["ravi", "Ravi Kumar"],
  ["taylor", "Taylor Reed"], ["ana", "Ana Costa"], ["chris", "Chris Diaz"], ["alex", "Alex Morgan"],
].map(([id, name]) => ({ id, name, email: `${name.toLowerCase().replace(" ", ".")}@medtech.example` }));

// Roles by module. "functions" are the authorities a position inherits from the role.
const MODULES = [
  { id: "doc", name: "Document Control", roles: [
    { id: "doc-author", name: "Document Author", functions: ["View controlled documents", "Create document drafts", "Submit documents for review"] },
    { id: "doc-reviewer", name: "Document Reviewer", functions: ["View controlled documents", "Comment on drafts"] },
    { id: "doc-approver", name: "Document Approver", functions: ["View controlled documents", "Comment on drafts", "Approve documents"] },
    { id: "doc-controller", name: "Document Controller", functions: ["View controlled documents", "Release documents", "Raise document change requests"] },
  ] },
  { id: "design", name: "Design Control", roles: [
    { id: "dc-manager", name: "Design Project Manager", functions: ["View design history file", "Edit the design plan", "Assign project responsibilities"] },
    { id: "dc-engineer", name: "Design Engineer", functions: ["View design history file", "Edit design inputs and outputs"] },
    { id: "dc-reviewer", name: "Design Reviewer", functions: ["View design history file", "Sign gate reviews"] },
  ] },
  { id: "capa", name: "CAPA", roles: [
    { id: "capa-initiator", name: "CAPA Initiator", functions: ["View CAPA records", "Open a CAPA"] },
    { id: "capa-owner", name: "CAPA Action Owner", functions: ["View CAPA records", "Complete assigned actions"] },
    { id: "capa-approver", name: "CAPA Approver", functions: ["View CAPA records", "Approve root cause", "Close a CAPA"] },
  ] },
  { id: "risk", name: "Risk Management", roles: [
    { id: "risk-contributor", name: "Risk Contributor", functions: ["View risk log", "Add risks"] },
    { id: "risk-owner", name: "Risk Owner", functions: ["View risk log", "Add risks", "Approve risk controls"] },
  ] },
  { id: "audit", name: "Internal Audit", roles: [
    { id: "aud-lead", name: "Lead Auditor", functions: ["View audit reports", "Plan audits", "Record audit findings"] },
    { id: "aud-viewer", name: "Audit Viewer", functions: ["View audit reports"] },
  ] },
];

// id, code, name, title, department, level, reports to, roles, description
const POSITION_ROWS = [
  ["p1", "MD-001", "Managing Director", "t1", "exe", 1, null, ["doc-approver", "aud-viewer"], "Accountable for the quality management system and chairs the management review."],
  ["p2", "QRA-001", "Head of Quality & Regulatory", "t2", "qa", 2, "p1", ["doc-approver", "capa-approver", "dc-reviewer", "aud-viewer"], "Management representative. Reports on the performance of the quality system."],
  ["p3", "RND-001", "Head of R&D", "t2", "rd", 2, "p1", ["doc-approver", "dc-reviewer", "risk-owner"], "Owns the design process and allocates engineers to projects."],
  ["p4", "OPS-001", "Head of Operations", "t2", "mfg", 2, "p1", ["doc-approver", "capa-owner"], "Responsible for production, purchasing and the plant."],
  ["p5", "QA-001", "Quality Manager", "t3", "qa", 3, "p2", ["doc-reviewer", "doc-approver", "capa-initiator", "capa-approver"], "Runs day-to-day quality work: document approval, CAPA and audits."],
  ["p6", "RA-001", "Regulatory Lead", "t3", "ra", 3, "p2", ["doc-reviewer", "dc-reviewer"], "Prepares submissions and keeps registrations current."],
  ["p7", "RND-002", "Project Manager", "t3", "rd", 3, "p3", ["dc-manager", "doc-author", "risk-contributor"], "Plans design projects and brings each design gate to review."],
  ["p8", "RND-003", "Risk Manager", "t3", "rd", 3, "p3", ["risk-owner", "dc-reviewer"], "Keeps the risk file complete for every device."],
  ["p9", "OPS-002", "Production Manager", "t3", "mfg", 3, "p4", ["doc-reviewer", "capa-owner"], "Plans production and signs batch records."],
  ["p10", "QA-002", "Document Controller", "t4", "qa", 4, "p5", ["doc-controller"], "Releases documents and keeps the master list."],
  ["p11", "QA-003", "Internal Auditor", "t4", "qa", 4, "p5", ["aud-lead", "capa-initiator"], "Plans and carries out internal audits."],
  ["p12", "RA-002", "Regulatory Specialist", "t4", "ra", 4, "p6", [], "Supports submissions and technical files."],
  ["p13", "RND-004", "Senior Design Engineer", "t5", "rd", 4, "p7", ["dc-engineer", "doc-author", "risk-contributor"], "Turns user needs into design inputs and outputs."],
  ["p14", "RND-005", "Verification Engineer", "t5", "rd", 4, "p7", ["dc-engineer"], "Writes and runs verification protocols."],
  ["p15", "OPS-003", "Production Supervisor", "t6", "mfg", 4, "p9", ["doc-reviewer", "capa-initiator"], "Leads the assembly team on each shift."],
  ["p16", "QA-004", "Line Quality Inspector", "t7", "qa", 5, "p15", [], "Inspects devices on the line before release."],
];

// user, position, primary, start date, end date (empty = none; secondary assignments get one 100 years out)
const ASSIGNMENT_ROWS = [
  ["ana", "p11", false, "2025-03-10", "2026-03-31"],
  ["jonas", "p1", true, "2025-01-06"],
  ["lena", "p2", true, "2025-01-06"],
  ["mei", "p3", true, "2025-01-13"],
  ["maria", "p4", true, "2025-02-03"],
  ["danielk", "p5", true, "2025-02-17"],
  ["sam", "p6", true, "2025-03-03"],
  ["taylor", "p12", false, "2025-04-01", "2026-06-30"],
  ["priya", "p7", true, "2025-04-14"],
  ["danielw", "p8", true, "2025-05-05"],
  ["jordan", "p10", true, "2025-06-02"],
  ["tom", "p13", true, "2025-09-01"],
  ["noah", "p11", true, "2026-01-12"],
  ["taylor", "p15", true, "2026-02-09"],
  ["priya", "p8", false, "2026-05-18"],
  ["ravi", "p13", true, "2026-08-03"],
];

// Who the visitor can act as. The person's own position comes from the assignments.
const ACCOUNTS = [
  { role: "super", userId: "lena", label: "Super admin", note: "Sees all four tabs" },
  { role: "admin", userId: "priya", label: "Admin", note: "Sees the org chart only" },
  { role: "other", userId: "ravi", label: "Everyone else", note: "No access to this page" },
];

// empty: an organization with departments, users and roles, but no job titles, positions or assignments.
function newData(empty = false) {
  let seq = 0;
  const positions = empty ? [] : POSITION_ROWS.map(([id, code, name, titleId, deptId, level, parentId, roles, description]) =>
    ({ id, code, name, titleId, deptId, level, parentId, roles: [...roles], description, seq: ++seq }));
  const assignments = empty ? [] : ASSIGNMENT_ROWS.map(([userId, posId, primary, start, end], index) =>
    ({ id: `a${index + 1}`, userId, posId, primary, start, end: end ?? (primary ? null : `${Number(start.slice(0, 4)) + 100}${start.slice(4)}`), seq: ++seq }));
  return {
    seq,
    departments: DEPARTMENTS.map(d => ({ ...d })),
    titles: empty ? [] : JOB_TITLES.map(t => ({ ...t })),
    users: USERS.map(u => ({ ...u })),
    positions,
    assignments,
  };
}

if (typeof module !== "undefined") module.exports = { newData, MODULES, ACCOUNTS };
