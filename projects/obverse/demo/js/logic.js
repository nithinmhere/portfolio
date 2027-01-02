/* Obverse: talent search and application checks. No page access here, so it can be tested with node --test. */
(function (root) {
  "use strict";

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* "ob 2041", "OB-2041", "#2041" and "2041" all mean OB-2041 */
  function toId(text) {
    const m = String(text).trim().match(/^#?\s*(?:ob)?[\s-]*(\d{4})$/i);
    return m ? "OB-" + m[1] : null;
  }

  /* Finds one person by talent ID, or by the start of any part of their name (two letters or more) */
  function findTalent(list, text) {
    const id = toId(text);
    if (id) return list.find(t => t.id === id) || null;
    const q = String(text).trim().toLowerCase();
    if (q.length < 2) return null;
    return list.find(t => t.name.toLowerCase().startsWith(q)) ||
           list.find(t => t.name.toLowerCase().split(" ").some(w => w.startsWith(q))) || null;
  }

  const filterTalent = (list, kind) => kind === "all" ? list : list.filter(t => t.does.includes(kind));

  /* Whole years between a "YYYY-MM-DD" birthday and a date. null when it is not a real date, or is in the future. */
  function ageOn(born, today) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(born || "");
    if (!m) return null;
    const [y, mo, d] = [+m[1], +m[2], +m[3]];
    const date = new Date(y, mo - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d || date > today) return null;
    const hadBirthday = today.getMonth() > mo - 1 || (today.getMonth() === mo - 1 && today.getDate() >= d);
    const age = today.getFullYear() - y - (hadBirthday ? 0 : 1);
    return age > 120 ? null : age;
  }

  const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s).trim());

  /* Returns { field: message } for everything that needs fixing. Empty means it is ready. */
  function checkApplication(a, today) {
    const e = {}, has = s => String(s || "").trim().length > 1;
    if (!has(a.name)) e.name = "Enter your full name.";
    if (!isEmail(a.email || "")) e.email = "Enter an email address, like name@example.com.";
    const age = ageOn(a.born, today);
    if (age === null) e.born = "Enter your date of birth.";
    if (!has(a.city)) e.city = "Enter the city you live in.";
    if (age !== null && age < 18) {
      if (!has(a.guardian)) e.guardian = "Enter the name of a parent or guardian.";
      if (!isEmail(a.guardianEmail || "")) e.guardianEmail = "Enter their email address, like name@example.com.";
    }
    if (!a.consent) e.consent = "Tick the box so we can read your application.";
    return e;
  }

  const api = { esc, toId, findTalent, filterTalent, ageOn, isEmail, checkApplication };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
