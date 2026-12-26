/* Design Control case study: workflow line, gate pages, drawn screen, interactive demo.
   The hero lettering, tick rows, smooth scrolling and button pulse come from the home page's script.js. */
(() => {
  "use strict";

  const body = document.body;
  const ROOT = body.dataset.root || "";
  const HOME = `${ROOT}../../../`;
  const GATES = (window.CASE && window.CASE.gates) || [];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const gateHref = (g) => `${ROOT}gates/${g.slug}.html`;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Workflow line (overview) ----------
     Each stage says what sits between it and the next: a gate review ("gated"), or none ("open"). */
  const lifeTrack = document.getElementById("lifeTrack");
  if (lifeTrack) {
    const stages = [
      ["design-planning", "Scope, team and approvers agreed and signed.", "open"],
      ["design-input", "Requirements captured as testable records.", "gated"],
      ["design-output", "Specs, drawings, builds and labels linked to inputs.", "gated"],
      ["design-verification", "Proves outputs meet inputs.", "open"],
      ["design-validation", "Proves the device meets user needs.", "gated"],
      ["design-transfer", "Hands the approved design to manufacturing.", "gated"],
      ["post-market-surveillance", "Feeds field data back into design.", ""]
    ];
    lifeTrack.innerHTML = stages.map(([slug, text, next]) => {
      const g = GATES.find((x) => x.slug === slug);
      return `<li class="${next}"><a href="${gateHref(g)}"><b>${esc(g.title)} <i aria-hidden="true">↗</i></b><small>${esc(text)}</small></a></li>`;
    }).join("");
  }

  /* ---------- Gate page ---------- */
  const slug = body.dataset.gate;
  const app = document.getElementById("app");
  if (slug && app) {
    const idx = GATES.findIndex((g) => g.slug === slug);
    const g = GATES[idx];
    if (!g) {
      app.innerHTML = `<p style="padding:40px">Gate not found. <a href="${ROOT}index.html">Back to overview</a></p>`;
      return;
    }
    const prev = GATES[idx - 1];
    const next = GATES[idx + 1];
    const SECTIONS = [
      ["overview", "Gate overview"], ["problem", "Problem statement"], ["requirements", "Client requirements"],
      ["challenges", "Design challenges"], ["solution", "My solution"], ["decisions", "Design decisions"],
      ["screens", "UI screens"], ["impact", "Impact"]
    ];
    const BACKDROPS = ["coral", "ember", "peach"]; // styles.css
    const section = (id, html) => `
          <section class="block" id="${id}" aria-labelledby="${id}-title">
            <div class="head"><h2 id="${id}-title">${SECTIONS.find((s) => s[0] === id)[1]}</h2></div>
            ${html}
          </section>`;
    const refs = (list) => `<span class="refs">${list.map(esc).join(", ")}</span>`;
    const title = g.title.split(" ").map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(" ");

    document.title = `${g.title} · Design Control case study`;

    app.innerHTML = `
    <nav class="nav-gate" aria-label="Case study">
      <ul class="wrap">
        <li><a href="${HOME}index.html" aria-label="Nithin Mohan, portfolio home">Nithin Mohan</a></li>
        <li><a href="${ROOT}index.html">Design Control</a></li>
        <li><a href="${ROOT}index.html#workflow">Workflow</a></li>
        <li><a href="${ROOT}index.html#demo"><span class="dot" aria-hidden="true"></span>Try the demo</a></li>
      </ul>
    </nav>

    <header class="hero" id="top">
      <div class="wrap">
        <div class="fit"><h1><span class="m">${title}</span></h1></div>
        <div class="under">
          <a href="${ROOT}index.html">Case study overview</a>
          <p class="caps">Design Control,<br>gate ${idx + 1} of ${GATES.length}</p>
        </div>
      </div>
      <canvas class="ticks" aria-hidden="true"></canvas>
      <div class="wrap lead">
        <p class="statement">${esc(g.short)}</p>
        <dl class="facts wide">
          <div><dt>Standard</dt><dd>${esc(g.clause)}</dd></div>
          <div><dt>Stage type</dt><dd>${esc(g.type)}</dd></div>
          <div><dt>Requirements</dt><dd>${refs(g.refs)}</dd></div>
        </dl>
      </div>
    </header>

    <div class="wrap gate">
      <div class="gate-index" role="navigation" aria-label="Gates" data-lenis-prevent>
        <p class="caps">Design Control gates</p>
        <ul>
          ${GATES.map((x, i) => `
          <li>
            <a href="${gateHref(x)}"${i === idx ? ' aria-current="page"' : ""}>${esc(x.title)}</a>
            ${i === idx ? `<ul class="toc">${SECTIONS.map(([id, label]) => `<li><a href="#${id}" data-toc="${id}">${label}</a></li>`).join("")}</ul>` : ""}
          </li>`).join("")}
        </ul>
      </div>

      <main class="gate-body">
        ${section("overview", `
            <p class="statement">${esc(g.overview[0])}</p>
            ${g.overview.slice(1).map((p) => `<p class="text">${esc(p)}</p>`).join("")}
            <ul class="trio">
              ${[["Comes after", g.lifecycle.after], ["Closes when", g.lifecycle.closes], ["Feeds into", g.lifecycle.feeds]].map(([k, v]) => `<li><span class="caps">${k}</span><p>${esc(v)}</p></li>`).join("")}
            </ul>`)}

        ${section("problem", `
            <p class="statement">What was breaking in this gate before the redesign.</p>
            <ul class="trio">
              ${g.problems.map((p) => `<li><h3 class="sub">${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join("")}
            </ul>`)}

        ${section("requirements", `
            <p class="statement">What the client expected from this stage.</p>
            <p class="text">Taken from the approved user requirements specification. Each line maps to a binding requirement and a validation test, so the design had to meet it exactly.</p>
            <ol class="rows reqs">
              ${g.requirements.map((r) => `<li><p>${esc(r.text)}</p>${refs(r.refs)}</li>`).join("")}
            </ol>`)}

        ${section("challenges", `
            <p class="statement">The UX and process tensions to resolve.</p>
            <ul class="trio">
              ${g.challenges.map((c) => `<li><h3 class="sub">${esc(c.title)}</h3><p>${esc(c.text)}</p></li>`).join("")}
            </ul>`)}

        ${section("solution", `
            <p class="statement">${esc(g.solution.intro)}</p>
            <ul class="trio two">
              ${g.solution.steps.map((s) => `<li><h3 class="sub">${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("")}
            </ul>`)}

        ${section("decisions", `
            <p class="statement">Choices that shaped the experience, and why.</p>
            <ul class="rows">
              ${g.decisions.map((d) => `<li class="split"><h3 class="sub">${esc(d.title)}</h3><p>${d.why}</p></li>`).join("")}
            </ul>`)}

        ${section("screens", `
            <p class="statement">The designed interfaces, and how they work.</p>
            ${g.screens.map((s, i) => `
            <article class="gate-screen">
              <figure class="media tint ${BACKDROPS[i % BACKDROPS.length]}">
                <div class="shot" data-src="${ROOT}assets/screens/${esc(s.file)}" data-alt="${esc(s.title)}">
                  <div class="ph"><b>${esc(s.title)}</b><code>assets/screens/${esc(s.file)}</code><span>Recommended 1600 × 1000 px</span></div>
                </div>
              </figure>
              <div class="split">
                <h3 class="title">${esc(s.title)}</h3>
                <div>
                  <p class="text">${esc(s.text)}</p>
                  <ul class="points">${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
                </div>
              </div>
            </article>`).join("")}`)}

        ${section("impact", `
            <p class="statement">What changes for the people using it.</p>
            <ul class="trio two">
              ${[["usability", "Usability"], ["efficiency", "Workflow efficiency"], ["compliance", "Compliance"], ["experience", "User experience"]].map(([k, label]) => `<li><h3 class="sub">${label}</h3><p>${esc(g.impact[k])}</p></li>`).join("")}
            </ul>
            <p class="note evidence">Measured results go here once available, such as task time, first-pass approval rate or audit findings before and after.</p>`)}

        <div class="pager" role="navigation" aria-label="Previous and next gate">
          ${prev ? `<a href="${gateHref(prev)}"><span class="caps"><i aria-hidden="true">←</i> Previous gate</span><span class="title">${esc(prev.title)}</span></a>` : `<a href="${ROOT}index.html"><span class="caps"><i aria-hidden="true">←</i> Back to</span><span class="title">Case study overview</span></a>`}
          ${next ? `<a href="${gateHref(next)}"><span class="caps">Next gate <i aria-hidden="true">→</i></span><span class="title">${esc(next.title)}</span></a>` : `<a href="${ROOT}index.html#workflow"><span class="caps">All gates <i aria-hidden="true">→</i></span><span class="title">Back to the overview</span></a>`}
        </div>
      </main>
    </div>

    <footer class="wrap">
      <div class="links">
        <ul><li><a href="${HOME}index.html#work">All projects</a></li></ul>
        <p>© <span id="yr">2027</span>, designed and built by hand</p>
        <a href="${HOME}index.html#contact">Get in touch</a>
      </div>
    </footer>`;

    /* Section highlight in the gate list */
    const tocLinks = [...document.querySelectorAll("[data-toc]")];
    const secs = tocLinks.map((a) => document.getElementById(a.dataset.toc));
    const updateToc = () => {
      let cur = secs[0].id;
      secs.forEach((s) => { if (s.getBoundingClientRect().top < window.innerHeight * 0.3) cur = s.id; });
      tocLinks.forEach((a) => a.classList.toggle("on", a.dataset.toc === cur));
    };
    window.addEventListener("scroll", updateToc, { passive: true });
    updateToc();

    /* On small screens the gate list is a row that scrolls sideways: start it at the current gate */
    const active = document.querySelector(".gate-index a[aria-current]");
    const row = active.closest("ul");
    row.scrollLeft = active.offsetLeft - row.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }

  /* ---------- Screenshots: swap placeholder for the real image if it exists ---------- */
  document.querySelectorAll(".shot[data-src]").forEach((fig) => {
    const img = new Image();
    img.onload = () => {
      img.alt = fig.dataset.alt || "";
      img.loading = "lazy";
      fig.innerHTML = "";
      fig.appendChild(img);
    };
    img.src = fig.dataset.src;
  });

  /* ---------- Fit HTML/CSS screen mockups (designed at 1080px) to their frame ---------- */
  const fits = [...document.querySelectorAll(".mock-fit")];
  if (fits.length) {
    const fitMocks = () => fits.forEach((f) => {
      const ui = f.querySelector(".ui");
      if (!ui) return;
      const fitScale = f.clientWidth / 1080;
      /* On phones, keep text legible and let the screen scroll sideways */
      const keepLegible = f.clientWidth < 600;
      ui.style.zoom = String(Math.min(keepLegible ? Math.max(fitScale, 0.6) : fitScale, 1.25));
    });
    fitMocks();
    window.addEventListener("resize", fitMocks, { passive: true });
  }

  /* ---------- Interactive demo (homepage) ----------
     The button on the tablet points at the demo itself, so without this script,
     or with ctrl/cmd-click, it opens in a new tab instead. */
  const tryApp = document.getElementById("tryApp");
  if (tryApp) {
    const DESIGN_W = 1280; // narrowest width the app is laid out for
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

  /* ---------- Highlight the current chapter in the navigation (overview) ---------- */
  if (!slug) {
    const navLinks = [...document.querySelectorAll('.nav-overview a[href^="#"]')];
    const chapters = [...document.querySelectorAll("main > section[id]")];
    const updateNav = () => {
      let cur = "";
      chapters.forEach((s) => { if (s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = s.id; });
      navLinks.forEach((a) => {
        if (a.hash === "#" + cur) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    window.addEventListener("scroll", updateNav, { passive: true });
    updateNav();
  }
})();
