/* Obverse homepage. Nothing is sent or saved: the form only checks what was typed. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const { esc, findTalent, filterTalent, ageOn, checkApplication } = Logic;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const roleOf = t => t.does.map(d => d[0].toUpperCase() + d.slice(1)).join(" and ").replace("and A", "and a");
  const photo = t => `assets/img/${t.id.toLowerCase()}.webp`;

  /* ---------- Top bar: turns black once the page moves, and folds into a menu on small screens ---------- */
  const bar = $("bar"), menu = $("menu");
  const onScroll = () => bar.classList.toggle("solid", scrollY > 24);
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });
  const setMenu = open => { menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; bar.classList.toggle("open", open); };
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  $("nav").addEventListener("click", e => { if (e.target.closest("a, button")) setMenu(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && bar.classList.contains("open")) { setMenu(false); menu.focus(); } });

  /* ---------- Studio light: the bright spot behind the portrait leans towards the pointer ---------- */
  const studio = $("studio");
  studio.addEventListener("pointermove", e => {
    if (calm.matches || e.pointerType !== "mouse") return;
    const r = studio.getBoundingClientRect();
    studio.style.setProperty("--lx", 25 + 50 * (e.clientX - r.left) / r.width + "%");
    studio.style.setProperty("--ly", 45 + 25 * (e.clientY - r.top) / r.height + "%");
  });
  studio.addEventListener("pointerleave", () => { studio.style.removeProperty("--lx"); studio.style.removeProperty("--ly"); });

  /* ---------- Dialogs ---------- */
  document.addEventListener("click", e => {
    const open = e.target.closest("[data-open]");
    if (open) $(open.dataset.open).showModal();
    const close = e.target.closest("[data-close]");
    if (close) close.closest("dialog").close();
  });
  /* A press that starts and ends on the backdrop closes the dialog */
  document.querySelectorAll("dialog").forEach(d => {
    let outside = false;
    d.addEventListener("pointerdown", e => { outside = e.target === d; });
    d.addEventListener("click", e => { if (outside && e.target === d) d.close(); });
  });

  /* ---------- Featured talent ---------- */
  const roster = $("roster");
  let shown = TALENT, current = null;
  function drawRoster(kind) {
    shown = filterTalent(TALENT, kind);
    roster.innerHTML = shown.map(t => `
      <li><button type="button" data-id="${esc(t.id)}">
        <span class="pic"><img src="${esc(photo(t))}" width="800" height="1000" alt="${esc(t.alt)}" loading="lazy"></span>
        <span class="name">${esc(t.name)}</span><span class="id">${esc(t.id)}</span>
        <span class="role">${esc(roleOf(t))}, ${esc(t.base)}</span>
      </button></li>`).join("");
  }
  drawRoster("all");
  $("filters").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    for (const x of $("filters").children) x.setAttribute("aria-pressed", x === b);
    drawRoster(b.dataset.kind);
  });
  roster.addEventListener("click", e => {
    const b = e.target.closest("[data-id]");
    if (b) openCard(TALENT.find(t => t.id === b.dataset.id));
  });

  /* ---------- Talent card ---------- */
  function openCard(t) {
    current = t;
    $("card-img").src = photo(t);
    $("card-img").alt = t.alt;
    $("card-id").textContent = t.id;
    $("card-name").textContent = t.name;
    $("card-facts").innerHTML = [["Works as", roleOf(t)], ["Based in", t.base], ["Height", t.height], ["Shoe", t.shoe], ["Hair", t.hair], ["Good at", t.skills]]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("card-ask").href = `mailto:casting@obverse.example?subject=${encodeURIComponent(`Availability: ${t.name} (${t.id})`)}`;
    if (!$("card").open) $("card").showModal();
  }
  /* Steps through the people the filter is showing. Someone found by search may not be among them, so fall back to everyone. */
  const turn = by => { const list = shown.includes(current) ? shown : TALENT; openCard(list[(list.indexOf(current) + by + list.length) % list.length]); };
  $("prev").addEventListener("click", () => turn(-1));
  $("next").addEventListener("click", () => turn(1));
  $("card").addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") turn(-1);
    if (e.key === "ArrowRight") turn(1);
  });

  /* ---------- Talent ID search ---------- */
  $("find").addEventListener("submit", e => {
    e.preventDefault();
    const text = $("q").value.trim(), t = findTalent(TALENT, text);
    $("found").textContent = t ? "" : text ? `No one here matches “${text}”. Try 2041, or a name like Teo.` : "Type a talent ID, such as 2041.";
    if (t) openCard(t); else $("q").focus();
  });
  $("q").addEventListener("input", () => { $("found").textContent = ""; });

  /* ---------- Success stories: the picture follows the open story ---------- */
  const stories = [...document.querySelectorAll("#stories details")], shots = [...$("shots").children];
  stories.forEach((d, i) => d.addEventListener("toggle", () => { if (d.open) shots.forEach((s, j) => s.classList.toggle("on", i === j)); }));

  /* ---------- Application ---------- */
  const form = $("form"), minor = $("minor");
  document.querySelectorAll("[data-role]").forEach(a => a.addEventListener("click", () => {
    if (form.hidden) restart();
    form.elements.role.value = a.dataset.role;
  }));
  const isMinor = () => { const age = ageOn(form.elements.born.value, new Date()); return age !== null && age < 18; };
  form.elements.born.addEventListener("input", () => { minor.hidden = !isMinor(); });

  function mark(name, message) {
    const input = $("f-" + name), field = input.closest(".field");
    let note = field.querySelector(".err");
    if (!message) { if (note) note.remove(); input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); return; }
    if (!note) { note = document.createElement("p"); note.className = "err"; note.id = "e-" + name; field.append(note); }
    note.textContent = message;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", note.id);
  }
  const fields = ["name", "email", "born", "city", "guardian", "guardianEmail", "consent"];
  /* A message goes away as soon as its field is changed, and comes back on the next try if it is still wrong */
  form.addEventListener("input", e => { if (fields.includes(e.target.name)) mark(e.target.name); });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const a = Object.fromEntries(new FormData(form));
    const errors = checkApplication(a, new Date());
    fields.forEach(f => mark(f, errors[f]));
    const first = fields.find(f => errors[f]);
    if (first) return $("f-" + first).focus();
    $("done-title").textContent = `That’s everything, ${a.name.trim().split(/\s+/)[0]}.`;
    $("done-text").textContent = isMinor()
      ? "Next we would write to your parent or guardian, then send you both the photo guide."
      : "Next we would email you the photo guide: three pictures, one window, no filters.";
    form.hidden = true;
    $("done").hidden = false;
    $("done").focus();
  });
  function restart() {
    form.reset();
    fields.forEach(f => mark(f));
    minor.hidden = true;
    $("done").hidden = true;
    form.hidden = false;
  }
  $("again").addEventListener("click", () => { restart(); $("f-name").focus(); });
})();
