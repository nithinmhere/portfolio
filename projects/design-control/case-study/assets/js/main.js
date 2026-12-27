/* Design Control case study — shared shell, gate pages, interactions */
(() => {
  "use strict";

  const body = document.body;
  const ROOT = body.dataset.root || "";
  const HOME = `${ROOT}../../../index.html`; // the portfolio
  document.documentElement.classList.add("js"); // styles.css: content only waits to fade in when this script runs
  const GATES = (window.CASE && window.CASE.gates) || [];
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const gateHref = (g) => `${ROOT}gates/${g.slug}.html`;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Top bar (all pages) ---------- */
  const topbar = document.createElement("header");
  topbar.className = "topbar";
  topbar.innerHTML = `
    <div class="chips"><a href="${HOME}#design-control"><span aria-hidden="true">←</span> Back to portfolio</a><span class="chip-label">Case study</span></div>
    <nav class="topnav" aria-label="Case study">
      <a href="${ROOT}index.html#problem">Problem</a>
      <a href="${ROOT}index.html#solution">Solution</a>
      <a href="${ROOT}index.html#decisions">Decisions</a>
      <a href="${ROOT}index.html#workflow">Workflow</a>
      <a href="${ROOT}index.html#demo" class="keep">Demo</a>
      <a href="${ROOT}index.html#outcome">Outcome</a>
    </nav>
    <div class="progress" id="progress"></div>`;
  body.prepend(topbar);

  /* ---------- Homepage pieces ---------- */
  const gateGrid = document.getElementById("gateGrid");
  if (gateGrid) {
    gateGrid.innerHTML = GATES.map((g, i) => `
      <a class="gate-card reveal" href="${gateHref(g)}">
        <div class="top"><span class="num">Gate ${pad(i + 1)}</span><span class="type ${g.typeClass}">${esc(g.type)}</span></div>
        <h3>${esc(g.title)}</h3>
        <p>${esc(g.short)}</p>
        <div class="go"><span>Read the case study</span><i aria-hidden="true">→</i></div>
      </a>`).join("");
  }

  const lifeTrack = document.getElementById("lifeTrack");
  if (lifeTrack) {
    const bySlug = Object.fromEntries(GATES.map((g, i) => [g.slug, { g, i }]));
    const seq = [
      ["design-planning", "Scope, team and approvers agreed and signed."],
      ["open"],
      ["design-input", "Requirements captured as testable records."],
      ["gate"],
      ["design-output", "Specs, drawings, builds and labels linked to inputs."],
      ["gate"],
      ["design-verification", "Proves outputs meet inputs."],
      ["join"],
      ["design-validation", "Proves the device meets user needs."],
      ["gate"],
      ["design-transfer", "Hands the approved design to manufacturing."],
      ["gate"],
      ["post-market-surveillance", "Feeds field data back into design."]
    ];
    let stageNo = 0;
    lifeTrack.innerHTML = seq.map(([key, sub]) => {
      if (key === "gate") return `<span class="life-edge" aria-hidden="true"><i class="gate"></i></span>`;
      if (key === "open" || key === "join") return `<span class="life-edge open" aria-hidden="true"></span>`;
      const { g } = bySlug[key];
      stageNo += 1;
      return `<a class="life-node" href="${gateHref(g)}"><span class="n">${pad(stageNo)}<svg class="life-go" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5l7-7M5.5 4.5h6v6"/></svg></span><span><b>${esc(g.title)}</b><small>${esc(sub)}</small></span></a>`;
    }).join("");

    const lanes = document.getElementById("lifeLanes");
    if (lanes) {
      const risk = bySlug["risk-management"];
      const trace = bySlug["traceability"];
      lanes.innerHTML = `
        <a class="lane risk" href="${gateHref(risk.g)}"><span><b>${pad(risk.i + 1)} · ${esc(risk.g.title)}</b><small>Continuous. Hazards captured on inputs and outputs, confirmed at every sign-off.</small></span><span class="arrow">→</span></a>
        <a class="lane" href="${gateHref(trace.g)}"><span><b>${pad(trace.i + 1)} · ${esc(trace.g.title)}</b><small>Common sub-module. A live six-tier matrix, reachable from every stage.</small></span><span class="arrow">→</span></a>`;
    }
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
    const head = (id) => {
      const n = SECTIONS.findIndex((s) => s[0] === id);
      return `<div class="sec-head"><span class="sn">${pad(n + 1)}</span><span class="st">${SECTIONS[n][1]}</span></div>`;
    };
    const drawn = window.CASE_SCREENS || {}; // screens drawn in HTML (screens.js); the rest show a placeholder
    const refChips = (refs) => `<span class="refs">${refs.map((r) => `<span class="ref">${esc(r)}</span>`).join("")}</span>`;

    document.title = `${g.title} · Design Control case study`;

    app.innerHTML = `
    <div class="gate-layout">
      <aside class="sidebar" aria-label="Gates">
        <nav>
          <a class="side-home" href="${ROOT}index.html">← <span>Case study overview</span></a>
          <div class="side-label">Design Control gates</div>
          <ul class="side-gates">
            ${GATES.map((x, i) => `
              <li>
                <a href="${gateHref(x)}" class="${i === idx ? "on" : ""}" ${i === idx ? 'aria-current="page"' : ""}><span class="n">${pad(i + 1)}</span>${esc(x.title)}</a>
                ${i === idx ? `<ul class="side-toc">${SECTIONS.map(([id, label]) => `<li><a href="#${id}" data-toc="${id}">${label}</a></li>`).join("")}</ul>` : ""}
              </li>`).join("")}
          </ul>
        </nav>
      </aside>

      <main class="gate-main">
        <article class="canvas">
          <header class="gate-hero">
            <div class="crumbs"><a href="${ROOT}index.html">Overview</a><span>/</span><a href="${ROOT}index.html#workflow">Gates</a><span>/</span><span>${esc(g.title)}</span></div>
            <div class="eyebrow"><span>Gate ${pad(idx + 1)} of ${pad(GATES.length)}</span><span class="type">${esc(g.type)}</span></div>
            <h1>${esc(g.title)}</h1>
            <p class="sum">${esc(g.short)}</p>
            <div class="pos" aria-label="Position in lifecycle">
              ${GATES.map((x, i) => `<a href="${gateHref(x)}" title="${esc(x.title)}" class="${i === idx ? "on" : i < idx ? "done" : ""}"></a>`).join("")}
            </div>
            <div class="pos-label"><span>${prev ? "← " + esc(prev.title) : "Start of lifecycle"}</span><span>${next ? esc(next.title) + " →" : "End of lifecycle"}</span></div>
          </header>

          <dl class="gate-meta">
            <div><dt>Standard</dt><dd>${esc(g.clause)}</dd></div>
            <div><dt>Stage type</dt><dd>${esc(g.type)}</dd></div>
            <div><dt>Requirements covered</dt><dd>${refChips(g.refs)}</dd></div>
          </dl>

          <section class="band" id="overview">
            ${head("overview")}
            <div class="overview-text reveal">${g.overview.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
            <div class="role-in-life reveal">
              <div><small>Comes after</small><b>${esc(g.lifecycle.after)}</b></div>
              <div><small>Closes when</small><b>${esc(g.lifecycle.closes)}</b></div>
              <div><small>Feeds into</small><b>${esc(g.lifecycle.feeds)}</b></div>
            </div>
          </section>

          <section class="band dark" id="problem">
            ${head("problem")}
            <h2 class="h2 reveal">What was <b>breaking</b> in this gate before the redesign.</h2>
            <div class="problem-grid">
              ${g.problems.map((p, i) => `
                <div class="card-dark reveal">
                  <div class="k"><span class="ico bad">!</span>Problem ${pad(i + 1)}</div>
                  <h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
                </div>`).join("")}
            </div>
          </section>

          <section class="band" id="requirements">
            ${head("requirements")}
            <div class="split">
              <h2 class="h2 reveal">What the client <b>expected from this stage</b>.</h2>
              <p class="lead reveal">Taken from the approved user requirements specification. Each line maps to a binding requirement and a validation test, so the design had to meet it exactly.</p>
            </div>
            <ol class="req-list reveal">
              ${g.requirements.map((r) => `<li><p>${esc(r.text)}</p>${refChips(r.refs)}</li>`).join("")}
            </ol>
          </section>

          <section class="band" id="challenges" style="padding-top:0">
            ${head("challenges")}
            <h2 class="h2 reveal">The <b>UX and process tensions</b> to resolve.</h2>
            <div class="chal">
              ${g.challenges.map((c, i) => `<div class="card reveal"><span class="k">Challenge ${pad(i + 1)}</span><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div>`).join("")}
            </div>
          </section>

          <section class="band tint" id="solution">
            ${head("solution")}
            <p class="sol-intro reveal">${esc(g.solution.intro)}</p>
            <div class="sol-steps">
              ${g.solution.steps.map((s, i) => `<div class="sol-step reveal"><span class="num">${pad(i + 1)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("")}
            </div>
          </section>

          <section class="band dark" id="decisions">
            ${head("decisions")}
            <h2 class="h2 reveal">Choices that <b>shaped the experience</b>, and why.</h2>
            <div class="decisions">
              ${g.decisions.map((d, i) => `<div class="decision reveal"><span class="dn">D${pad(i + 1)}</span><h3>${esc(d.title)}</h3><p>${d.why}</p></div>`).join("")}
            </div>
          </section>

          <section class="band" id="screens">
            ${head("screens")}
            <h2 class="h2 reveal">The <b>designed interfaces</b>, and how they work.</h2>
            <div class="screens">
              ${g.screens.map((s, i) => `
                <div class="screen reveal">
                  <figure class="shot" data-src="${ROOT}assets/screens/${esc(s.file)}" data-alt="${esc(s.title)}">
                    ${drawn[s.file.replace(/\.\w+$/, "")] || `<div class="ph"><span class="ph-ico">▣</span><b>${esc(s.title)}</b><code>assets/screens/${esc(s.file)}</code><small>Recommended 1600 × 1000 px</small></div>`}
                  </figure>
                  <div class="screen-copy">
                    <span class="sk">Screen ${pad(i + 1)}</span>
                    <h3>${esc(s.title)}</h3>
                    <p>${esc(s.text)}</p>
                    <ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
                  </div>
                </div>`).join("")}
            </div>
          </section>

          <section class="band dark" id="impact">
            ${head("impact")}
            <h2 class="h2 reveal">What <b>changes</b> for the people using it.</h2>
            <div class="impact">
              ${[["usability", "Usability", "◎"], ["efficiency", "Workflow efficiency", "↻"], ["compliance", "Compliance", "✓"], ["experience", "User experience", "◇"]]
                .map(([k, label, ic]) => `<div class="card-dark reveal"><div class="k"><span class="ico">${ic}</span>${label}</div><h3>${esc(g.impact[k])}</h3></div>`).join("")}
            </div>
            <p class="evidence-note reveal">Measured results go here once available, such as task time, first-pass approval rate or audit findings before and after.</p>
          </section>
        </article>

        <nav class="pager" aria-label="Gate navigation">
          ${prev ? `<a href="${gateHref(prev)}"><small>← Previous gate · ${pad(idx)}</small><b>${esc(prev.title)}</b></a>` : `<a href="${ROOT}index.html"><small>← Back to</small><b>Case study overview</b></a>`}
          ${next ? `<a class="next" href="${gateHref(next)}"><small>Next gate · ${pad(idx + 2)} →</small><b>${esc(next.title)}</b></a>` : `<a class="next" href="${ROOT}index.html#workflow"><small>All gates →</small><b>Back to the overview</b></a>`}
        </nav>
      </main>
    </div>`;

    /* Section highlight in sidebar TOC */
    const tocLinks = [...document.querySelectorAll("[data-toc]")];
    const secs = tocLinks.map((a) => document.getElementById(a.dataset.toc));
    const updateToc = () => {
      let cur = secs[0] && secs[0].id;
      secs.forEach((s) => { if (s && s.getBoundingClientRect().top < window.innerHeight * 0.3) cur = s.id; });
      tocLinks.forEach((a) => a.classList.toggle("on", a.dataset.toc === cur));
    };
    window.addEventListener("scroll", updateToc, { passive: true });
    updateToc();

    /* Keep the active gate visible in the mobile scroller */
    const active = document.querySelector(".side-gates a.on");
    if (active && window.matchMedia("(max-width: 980px)").matches) {
      active.scrollIntoView({ block: "nearest", inline: "center" });
    }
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

  /* ---------- Fit HTML/CSS screen mockups (designed at 1080px, or data-w) to their frame ---------- */
  const fits = [...document.querySelectorAll(".mock-fit")];
  if (fits.length) {
    const fitMocks = () => fits.forEach((f) => {
      const ui = f.querySelector(".ui");
      if (!ui) return;
      const fitScale = f.clientWidth / (Number(f.dataset.w) || 1080);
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

  /* ---------- Progress bar ---------- */
  const progress = document.getElementById("progress");
  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    progress.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    topbar.classList.toggle("scrolled", h.scrollTop > 8);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Highlight the current chapter in the top nav (homepage) ---------- */
  const navLinks = [...topbar.querySelectorAll(".topnav a")];
  const chapters = navLinks.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  if (!slug && chapters.length) {
    const updateNav = () => {
      let cur = "";
      chapters.forEach((s) => { if (s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = s.id; });
      navLinks.forEach((a) => a.classList.toggle("on", a.hash === "#" + cur));
    };
    window.addEventListener("scroll", updateNav, { passive: true });
    updateNav();
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }
})();
