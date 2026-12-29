/* Design Control case study — shared top bar, gate pages, interactions */
(() => {
  "use strict";

  const body = document.body;
  const ROOT = body.dataset.root || "";
  const HOME = `${ROOT}../../../index.html`; // the portfolio
  document.documentElement.classList.add("js"); // styles.css: tiles only wait to open when this script runs
  const GATES = (window.CASE && window.CASE.gates) || [];
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const gateHref = (g) => `${ROOT}gates/${g.slug}.html`;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const slug = body.dataset.gate; // set on gate pages only

  /* The arrow used on every link. The overview has the symbol in its HTML; gate pages get it here. */
  const ne = `<svg class="ne" aria-hidden="true"><use href="#ne"/></svg>`;
  if (!document.getElementById("ne")) {
    body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="ne" viewBox="0 0 10 10"><path d="M.5 9.500l9-9M1.500.5h8v8"/></symbol></svg>`);
  }

  /* ---------- Top bar (all pages): the home page's, with this page's own sections ---------- */
  const chapters = slug
    ? [["problem", "Problem"], ["requirements", "Requirements"], ["solution", "Solution"], ["decisions", "Decisions"], ["screens", "Screens"], ["impact", "Impact"]]
    : [["problem", "Problem"], ["solution", "Solution"], ["decisions", "Decisions"], ["workflow", "Workflow"], ["demo", "Demo"], ["outcome", "Outcome"]];
  const topbar = document.createElement("header");
  topbar.className = "topbar";
  topbar.innerHTML = `
    ${slug
      ? `<a class="name" href="${HOME}#design-control">Portfolio</a><a class="name" href="${ROOT}index.html" aria-label="Design Control case study, overview">Design Control</a>`
      : `<a class="name" href="${HOME}#design-control">Back to portfolio</a>`}
    <div class="slot">
      <nav aria-label="On this page"><ul>${chapters.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join("")}</ul></nav>
    </div>
    <a class="cv" href="${ROOT}../demo/index.html" target="_blank" rel="noopener">Interactive demo${ne}</a>`;
  body.prepend(topbar);

  /* ---------- Workflow (overview): one line per stage ---------- */
  const stages = document.getElementById("stages");
  if (stages) {
    /* [gate page, what happens, how the stage closes] */
    const seq = [
      ["design-planning", "Scope, team and approvers agreed and signed.", "Signed approval"],
      ["design-input", "Requirements captured as testable records.", "Gate review"],
      ["design-output", "Specs, drawings, builds and labels linked to inputs.", "Gate review"],
      ["design-verification", "Proves outputs meet inputs.", "Shares a gate"],
      ["design-validation", "Proves the device meets user needs.", "Gate review"],
      ["design-transfer", "Hands the approved design to manufacturing.", "Gate review"],
      ["post-market-surveillance", "Feeds field data back into design.", "Always on"]
    ];
    stages.innerHTML = seq.map(([key, what, closes]) => {
      const g = GATES.find((x) => x.slug === key);
      return `<li><a href="${gateHref(g)}"><span class="stage-what">${esc(what)}</span><b>${esc(g.title)}</b>${ne}<small>${esc(closes)}</small></a></li>`;
    }).join("");
  }

  /* ---------- Gate page ---------- */
  const app = document.getElementById("app");
  if (slug && app) {
    const idx = GATES.findIndex((g) => g.slug === slug);
    const g = GATES[idx];
    if (!g) {
      app.innerHTML = `<main><section class="duo"><h1 class="title">Gate not found</h1><p class="side links"><a href="${ROOT}index.html">Back to the overview${ne}</a></p></section></main>`;
      return;
    }
    const prev = GATES[idx - 1];
    const next = GATES[idx + 1];
    const drawn = window.CASE_SCREENS || {}; // screens drawn in HTML (screens.js); the rest show a placeholder
    const refList = (refs) => `<span class="refs">${refs.map((r) => `<span>${esc(r)}</span>`).join(", ")}</span>`;
    const facts = (items) => items.map((x) => `<li><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`).join("");
    const COLOURS = ["violet", "peach", "grey"];
    /* Label, headline that ends on the middle line, and what starts on its other side */
    const opening = (id, label, title, side = "") => `
        <div class="duo">
          <div class="strip"><p>${label}</p></div>
          <h2 class="title" id="${id}-title">${title}</h2>
          ${side ? `<div class="side">${side}</div>` : ""}
        </div>`;

    document.title = `${g.title} · Design Control case study`;

    app.innerHTML = `
    <main>
      <section class="intro" aria-labelledby="gate-title">
        <div class="duo">
          <div class="strip"><p>Gate ${idx + 1} of ${GATES.length}</p><p>${g.type.split(" · ").map((t) => esc(t[0].toUpperCase() + t.slice(1))).join("<br>")}</p></div>
          <h1 class="title" id="gate-title"><span class="w"><span>${esc(g.title)}</span></span></h1>
          <div class="side"><p class="sub">${esc(g.short)}</p></div>
        </div>
        <nav class="gates" aria-label="All gates">
          <ol>${GATES.map((x, i) => `<li><a href="${gateHref(x)}"${i === idx ? ' aria-current="page"' : ""}><span>${esc(x.title)}</span></a></li>`).join("")}</ol>
        </nav>
        <dl class="facts quad">
          <div class="two"><dt>Standard</dt><dd>${esc(g.clause)}</dd></div>
          <div class="two"><dt>Requirements covered</dt><dd>${refList(g.refs)}</dd></div>
        </dl>
      </section>

      <section id="overview" aria-labelledby="overview-title">
        ${opening("overview", "Gate overview", "What this gate is for.", g.overview.map((p, i) => `<p class="${i ? "text" : "sub"}">${esc(p)}</p>`).join(""))}
        <dl class="facts quad three">
          <div><dt>Comes after</dt><dd>${esc(g.lifecycle.after)}</dd></div>
          <div><dt>Closes when</dt><dd>${esc(g.lifecycle.closes)}</dd></div>
          <div><dt>Feeds into</dt><dd>${esc(g.lifecycle.feeds)}</dd></div>
        </dl>
      </section>

      <section id="problem" aria-labelledby="problem-title">
        ${opening("problem", "Problem statement", "What was breaking in this gate before the redesign.", `<ul class="facts rows">${facts(g.problems)}</ul>`)}
      </section>

      <section id="requirements" aria-labelledby="requirements-title">
        ${opening("requirements", "Client requirements", "What the client expected from this stage.", `
          <p class="sub">Taken from the approved user requirements specification. Each line maps to a binding requirement and a validation test, so the design had to meet it exactly.</p>
          <ol class="facts rows reqs">${g.requirements.map((r) => `<li><p>${esc(r.text)}</p>${refList(r.refs)}</li>`).join("")}</ol>`)}
      </section>

      <section id="challenges" aria-labelledby="challenges-title">
        ${opening("challenges", "Design challenges", "The UX and process tensions to resolve.")}
        <ul class="facts quad three">${facts(g.challenges)}</ul>
      </section>

      <section id="solution" aria-labelledby="solution-title">
        ${opening("solution", "My solution", "How the design answers them.", `<p class="sub">${esc(g.solution.intro)}</p>`)}
        <ol class="facts quad">${facts(g.solution.steps)}</ol>
      </section>

      <section id="decisions" aria-labelledby="decisions-title">
        ${opening("decisions", "Design decisions", "Choices that shaped the experience, and why.")}
        <div class="whys">
          ${g.decisions.map((d) => `<div class="duo"><h3 class="title small">${esc(d.title)}</h3><p class="side text">${d.why}</p></div>`).join("")}
        </div>
      </section>

      <section id="screens" aria-labelledby="screens-title">
        ${opening("screens", "UI screens", "The designed interfaces, and how they work.")}
        ${g.screens.map((s, i) => `
        <article class="duo screen">
          <figure class="plate ${COLOURS[i % COLOURS.length]}"><div class="tile"><div class="drawn swipe" data-src="${ROOT}assets/screens/${esc(s.file)}" data-alt="${esc(s.title)}">
            ${drawn[s.file.replace(/\.\w+$/, "")] || `<div class="ph"><b>${esc(s.title)}</b><code>assets/screens/${esc(s.file)}</code><small>Recommended 1600 × 1000 px</small></div>`}
          </div></div></figure>
          <div class="screen-copy">
            <h3>${esc(s.title)}</h3>
            <p class="text">${esc(s.text)}</p>
            <ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
          </div>
        </article>`).join("")}
      </section>

      <section id="impact" aria-labelledby="impact-title">
        ${opening("impact", "Impact", "What changes for the people using it.")}
        <ul class="facts quad">
          ${[["usability", "Usability"], ["efficiency", "Workflow efficiency"], ["compliance", "Compliance"], ["experience", "User experience"]]
            .map(([k, label]) => `<li><h3>${label}</h3><p>${esc(g.impact[k])}</p></li>`).join("")}
        </ul>
        <div class="duo"><p class="side fine">Measured results go here once available, such as task time, first-pass approval rate or audit findings before and after.</p></div>
      </section>

      <!-- Drawn like "Seven clear phases" on the home page -->
      <section class="duo phases" aria-labelledby="gates-title">
        <h2 class="title" id="gates-title">All nine gates</h2>
        <div class="phase">
          <p class="phase-what">${next ? `Next: ${esc(next.title)}. ${esc(next.short)}` : "That was the last gate."}</p>
          <p class="links">
            ${prev ? `<a href="${gateHref(prev)}">Previous gate${ne}</a>` : ""}
            ${next ? `<a href="${gateHref(next)}">Next gate${ne}</a>` : `<a href="${ROOT}index.html">Back to the overview${ne}</a>`}
          </p>
        </div>
        <ol class="rail">${GATES.map((x, i) => `<li><a href="${gateHref(x)}"${i === idx ? ' aria-current="page"' : ""}>${esc(x.title)}</a></li>`).join("")}</ol>
      </section>
    </main>
    <footer class="duo"><span>© 2027 Nithin Mohan</span></footer>`;

    /* This page was empty until now, so a link to one of its sections (#screens) has to be followed again */
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant" });
  }

  /* ---------- Screenshots: swap the drawn screen or placeholder for the real image if it exists ---------- */
  document.querySelectorAll(".drawn[data-src]").forEach((box) => {
    const img = new Image();
    img.onload = () => {
      img.alt = box.dataset.alt || "";
      box.replaceChildren(img);
    };
    img.src = box.dataset.src;
  });

  /* ---------- Fit HTML/CSS screen mockups (designed at 1080px, or data-w) to their frame ---------- */
  const fits = [...document.querySelectorAll(".mock-fit")];
  if (fits.length) {
    const fitMocks = () => fits.forEach((f) => {
      const ui = f.querySelector(".ui");
      if (!ui) return;
      const fitScale = f.parentElement.clientWidth / (Number(f.dataset.w) || 1080);
      /* On phones, keep text legible and let the screen scroll sideways */
      ui.style.zoom = String(window.innerWidth <= 640 ? Math.max(fitScale, 0.6) : fitScale);
    });
    fitMocks();
    window.addEventListener("resize", fitMocks, { passive: true });
  }

  /* ---------- Interactive demo (overview) ----------
     The button on the tablet points at the demo itself, so without this script,
     or with ctrl/cmd-click, it opens in a new tab instead. */
  const tryApp = document.getElementById("tryApp");
  if (tryApp) {
    const DESIGN_W = 1340; // narrowest width the app is laid out for
    const ZOOM = 0.8; // zoom inside the tablet only; the demo itself is untouched
    const MIN_SCALE = 0.6; // below this its text is unreadable: scroll sideways instead
    const frame = document.getElementById("tryFrame");
    const poster = document.getElementById("tryPoster");
    const loader = document.getElementById("tryLoad");

    const fitDemo = () => {
      const w = tryApp.clientWidth;
      const scale = Math.min(ZOOM, Math.max(MIN_SCALE, w / DESIGN_W));
      const frameW = Math.max(DESIGN_W, w / scale);
      frame.style.width = frameW + "px";
      frame.style.height = tryApp.clientHeight / scale + "px";
      frame.style.transform = `scale(${scale})`;
      frame.parentElement.style.width = frameW * scale + "px";
    };

    const setLoading = (on) => {
      loader.classList.toggle("on", on);
      loader.firstElementChild.textContent = on ? "Loading the demo" : ""; // read out by screen readers
    };

    const openDemo = (e) => {
      const link = e.currentTarget;
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      frame.hidden = false;
      poster.hidden = true;
      fitDemo();
      setLoading(true);
      frame.contentWindow.location.replace(link.href); // replace: the Back button still leaves the page
      frame.focus({ preventScroll: true });
      const fits = tryApp.offsetHeight + 120 < window.innerHeight; // 120: top bar, bezels and a little air
      tryApp.scrollIntoView({ block: fits ? "end" : "start", behavior: reduceMotion ? "auto" : "smooth" });
    };

    poster.querySelector("a").addEventListener("click", openDemo);
    frame.addEventListener("load", () => setLoading(false)); // fires once the demo has drawn its first screen
    window.addEventListener("resize", fitDemo, { passive: true });
  }

  /* ---------- Underline the current section in the top bar ---------- */
  const navLinks = [...topbar.querySelectorAll("nav a")];
  const sections = navLinks.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const updateNav = () => {
    let cur = "";
    sections.forEach((s) => { if (s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = s.id; });
    navLinks.forEach((a) => a.classList.toggle("on", a.hash === "#" + cur));
  };
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  /* ---------- Tiles open the first time they come into view, as on the home page ---------- */
  const tiles = document.querySelectorAll(".tile");
  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.querySelector(".tile").classList.add("seen");
      watch.unobserve(e.target);
    }), { threshold: 0.1 });
    tiles.forEach((tile) => watch.observe(tile.parentElement)); // the tile itself is clipped to nothing until it opens
  } else {
    tiles.forEach((tile) => tile.classList.add("seen"));
  }
})();
