/* Design Control case study: shared menu, gate pages, interactions. Styled by ../css/case.css.
   Smooth scrolling needs Lenis (MIT, in the portfolio's assets/vendor/lenis); without it the page scrolls as usual. */
(() => {
  "use strict";

  const body = document.body;
  const ROOT = body.dataset.root || "";
  const HOME = `${ROOT}../../../index.html`; // the portfolio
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

  /* ---------- Menu (all pages): the home page's, with this page's own sections ---------- */
  const chapters = slug
    ? [["problem", "Problem"], ["requirements", "Requirements"], ["solution", "Solution"], ["decisions", "Decisions"], ["screens", "Screens"], ["impact", "Impact"]]
    : [["problem", "Problem"], ["solution", "Solution"], ["decisions", "Decisions"], ["workflow", "Workflow"], ["demo", "Demo"], ["outcome", "Outcome"]];
  const menu = document.createElement("header");
  menu.className = "bar";
  menu.innerHTML = `
    <div class="crumbs"><a href="${HOME}#design-control" aria-label="Nithin Mohan, back to the portfolio">Nithin<span class="last-name">&nbsp;Mohan</span></a>${slug
      ? `<i></i><a href="${ROOT}index.html" aria-label="Design Control case study, overview">Design Control</a>` : ""}</div>
    <nav aria-label="On this page"><ul>${chapters.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join("")}</ul></nav>
    <a class="bar-demo" href="${ROOT}../demo/index.html" target="_blank" rel="noopener">Interactive demo${ne}</a>`;
  body.prepend(menu);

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
      return `<li><a href="${gateHref(g)}"><b class="serif">${esc(g.title)}</b><span class="stage-what"><span>${esc(what)}</span><small>${esc(closes)}</small>${ne}</span></a></li>`;
    }).join("");
  }

  /* ---------- Gate page ---------- */
  const app = document.getElementById("app");
  if (slug && app) {
    const idx = GATES.findIndex((g) => g.slug === slug);
    const g = GATES[idx];
    if (!g) {
      app.innerHTML = `<main><section class="hero"><div class="split hero-head"><h1>Gate not found</h1><p class="links"><a href="${ROOT}index.html">Back to the overview${ne}</a></p></div></section></main>`;
      return;
    }
    const prev = GATES[idx - 1];
    const next = GATES[idx + 1];
    const drawn = window.CASE_SCREENS || {}; // screens drawn in HTML (screens.js); the rest show a placeholder
    const refList = (refs) => `<span class="refs">${refs.map((r) => `<span>${esc(r)}</span>`).join(", ")}</span>`;
    const facts = (items) => items.map((x) => `<li><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`).join("");
    /* Headline on the left; label and text on the right */
    const opening = (id, label, title, side = "") => `
        <div class="split">
          <h2 class="blur-in" id="${id}-title">${title}</h2>
          <div><p class="kind"><i></i> ${label}</p>${side}</div>
        </div>`;

    document.title = `${g.title} · Design Control case study`;

    app.innerHTML = `
    <main>
      <section class="hero" aria-labelledby="gate-title">
        <div class="split hero-head">
          <h1 class="blur-in" id="gate-title">${esc(g.title)}</h1>
          <div>
            <p class="kind">Gate ${idx + 1} of ${GATES.length}${g.type.split(" · ").map((t) => ` <i></i> ${esc(t[0].toUpperCase() + t.slice(1))}`).join("")}</p>
            <p class="text">${esc(g.short)}</p>
          </div>
        </div>
        <nav class="gates" aria-label="All gates">
          <ol>${GATES.map((x, i) => `<li><a href="${gateHref(x)}"${i === idx ? ' aria-current="page"' : ""}><span>${esc(x.title)}</span></a></li>`).join("")}</ol>
        </nav>
        <dl class="facts pair after">
          <div><dt>Standard</dt><dd>${esc(g.clause)}</dd></div>
          <div><dt>Requirements covered</dt><dd>${refList(g.refs)}</dd></div>
        </dl>
      </section>

      <section id="overview" aria-labelledby="overview-title">
        ${opening("overview", "Gate overview", "What this gate is for.", g.overview.map((p) => `<p class="text">${esc(p)}</p>`).join(""))}
        <dl class="points cols ruled far">
          <div><dt>Comes after</dt><dd>${esc(g.lifecycle.after)}</dd></div>
          <div><dt>Closes when</dt><dd>${esc(g.lifecycle.closes)}</dd></div>
          <div><dt>Feeds into</dt><dd>${esc(g.lifecycle.feeds)}</dd></div>
        </dl>
      </section>

      <section id="problem" aria-labelledby="problem-title">
        ${opening("problem", "Problem statement", "What was breaking in this gate before the redesign.", `<ul class="points lines">${facts(g.problems)}</ul>`)}
      </section>

      <section id="requirements" aria-labelledby="requirements-title">
        ${opening("requirements", "Client requirements", "What the client expected from this stage.", `
          <p class="text">Taken from the approved user requirements specification. Each line maps to a binding requirement and a validation test, so the design had to meet it exactly.</p>
          <ol class="points lines reqs after">${g.requirements.map((r) => `<li><p>${esc(r.text)}</p>${refList(r.refs)}</li>`).join("")}</ol>`)}
      </section>

      <section id="challenges" aria-labelledby="challenges-title">
        ${opening("challenges", "Design challenges", "The UX and process tensions to resolve.")}
        <ul class="points cols ruled far">${facts(g.challenges)}</ul>
      </section>

      <section id="solution" aria-labelledby="solution-title">
        ${opening("solution", "My solution", "How the design answers them.", `<p class="text">${esc(g.solution.intro)}</p>`)}
        <ol class="points cols two ruled far">${facts(g.solution.steps)}</ol>
      </section>

      <section id="decisions" aria-labelledby="decisions-title">
        ${opening("decisions", "Design decisions", "Choices that shaped the experience, and why.")}
        <div class="entries far">
          ${g.decisions.map((d) => `<div class="split"><h3>${esc(d.title)}</h3><p class="text">${d.why}</p></div>`).join("")}
        </div>
      </section>

      <section id="screens" aria-labelledby="screens-title">
        ${opening("screens", "UI screens", "The designed interfaces, and how they work.")}
        <div class="far">${g.screens.map((s) => `
        <article class="split screen">
          <figure class="plate"><div class="tile"><div class="drawn swipe" data-src="${ROOT}assets/screens/${esc(s.file)}" data-alt="${esc(s.title)}">
            ${drawn[s.file.replace(/\.\w+$/, "")] || `<div class="ph"><b>${esc(s.title)}</b><code>assets/screens/${esc(s.file)}</code><small>Recommended 1600 × 1000 px</small></div>`}
          </div></div></figure>
          <div class="screen-copy">
            <h3>${esc(s.title)}</h3>
            <p class="text">${esc(s.text)}</p>
            <ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
          </div>
        </article>`).join("")}</div>
      </section>

      <section id="impact" aria-labelledby="impact-title">
        ${opening("impact", "Impact", "What changes for the people using it.")}
        <ul class="points cols four ruled far">
          ${[["usability", "Usability"], ["efficiency", "Workflow efficiency"], ["compliance", "Compliance"], ["experience", "User experience"]]
            .map(([k, label]) => `<li><h3>${label}</h3><p>${esc(g.impact[k])}</p></li>`).join("")}
        </ul>
        <div class="split after"><p class="right fine">Measured results go here once available, such as task time, first-pass approval rate or audit findings before and after.</p></div>
      </section>

      <section class="end" aria-labelledby="gates-title">
        <div class="split">
          <div>
            <h2 class="blur-in" id="gates-title">All nine gates</h2>
            <p class="text after">${next ? `Next: <b>${esc(next.title)}</b>. ${esc(next.short)}` : "That was the last gate."}</p>
            <p class="links">
              ${prev ? `<a href="${gateHref(prev)}">Previous gate${ne}</a>` : ""}
              ${next ? `<a href="${gateHref(next)}">Next gate${ne}</a>` : `<a href="${ROOT}index.html">Back to the overview${ne}</a>`}
            </p>
          </div>
          <ol class="rail serif">${GATES.map((x, i) => `<li><a href="${gateHref(x)}"${i === idx ? ' aria-current="page"' : ""}>${esc(x.title)}</a></li>`).join("")}</ol>
        </div>
      </section>
    </main>
    <footer class="foot"><span>© 2027 Nithin Mohan</span><a href="#top">Back to top</a></footer>`;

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

  /* ---------- Show the current section in the menu ---------- */
  const navLinks = [...menu.querySelectorAll("nav a")];
  const sections = navLinks.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const updateNav = () => {
    let cur = "";
    sections.forEach((s) => { if (s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = s.id; });
    navLinks.forEach((a) => {
      if (a.hash === "#" + cur) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  /* ---------- Letters that come into focus, as on the home page (stars.js) ---------- */
  /* Screen readers get the whole sentence; the single letters are only for the eye */
  function splitLetters(el) {
    const sentence = document.createElement("span");
    sentence.className = "sr";
    sentence.textContent = [...el.childNodes].map((node) => node.textContent || " ").join("").replace(/\s+/g, " ").trim(); // a <br> counts as a space
    const letters = document.createElement("span");
    letters.setAttribute("aria-hidden", "true");
    let i = 0;
    for (const node of [...el.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) { letters.append(node); continue; }
      for (const part of node.data.split(/(\s+)/)) {
        if (!part.trim()) { letters.append(part && " "); continue; }
        const word = document.createElement("span");
        word.className = "word";
        for (const ch of part) {
          const char = document.createElement("span");
          char.className = "char";
          char.textContent = ch;
          char.style.setProperty("--i", i++);
          word.append(char);
        }
        letters.append(word);
      }
    }
    el.style.setProperty("--step", Math.min(40, 1100 / i) + "ms"); // the headlines here are long: none takes more than about a second and a half
    el.replaceChildren(sentence, letters);
  }
  if (!reduceMotion && "IntersectionObserver" in window) {
    const watch = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("seen");
      watch.unobserve(e.target);
    }), { rootMargin: "0px 0px -10% 0px" });
    document.querySelectorAll(".blur-in").forEach((el) => { splitLetters(el); watch.observe(el); });
  }

  /* ---------- Smooth scrolling, as on the home page ---------- */
  /* Mouse wheel and in-page links. Touch scrolling stays native, and nothing glides when the visitor prefers reduced motion. */
  const lenis = window.Lenis && !reduceMotion
    ? new window.Lenis({ duration: 2, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, autoRaf: true })
    : null;
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (lenis) lenis.scrollTo(target === body ? 0 : target);
    else target.scrollIntoView();
  });
})();
