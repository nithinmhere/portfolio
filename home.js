/* Script for the Design Control case study, paired with home.css (from the Version 2 homepage). Loaded in <head> (not deferred) so the hero animation
   is armed before first paint; everything that touches the page waits for the DOM. */

/* Hero loading animation: hold it until fonts are ready, so the headline doesn't jump */
{
  const root = document.documentElement;
  const go = () => root.classList.add("ready");
  root.classList.add("anim");
  addEventListener("DOMContentLoaded", () => {
    if (document.fonts) document.fonts.ready.then(go, go);
    else go();
  });
  setTimeout(go, 1500);
}

addEventListener("DOMContentLoaded", () => {
  /* Copyright year: 2027, then it keeps up by itself */
  document.getElementById("yr").textContent = Math.max(2027, new Date().getFullYear());

  /* Full-width lettering: measure the text in ems so home.css can size it to fill the line exactly.
     The width scales with the font size, so this only needs redoing when the font or the line breaks change. */
  const measure = () => document.querySelectorAll(".fit > *").forEach(el => {
    const size = parseFloat(getComputedStyle(el).fontSize);
    const width = el.querySelector(".m").getBoundingClientRect().width;
    if (size && width) el.style.setProperty("--k", (width / size).toFixed(4));
  });
  measure();
  if (document.fonts) document.fonts.ready.then(measure);
  matchMedia("(max-width: 600px)").addEventListener("change", measure);
});

/* Demo buttons: a short pulse the first time each one is fully on screen (home.css, .call) */
addEventListener("DOMContentLoaded", () => {
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("call");
      seen.unobserve(e.target);
    }
  }, { threshold: 1, rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".btn.try").forEach(b => seen.observe(b));
});

/* Rows of ticks that lift around the pointer. Without a pointer (touch, or before it moves) the lift
   rests near the right edge. Each row draws only while it's on screen and something is changing. */
addEventListener("DOMContentLoaded", () => {
  const rows = [...document.querySelectorAll("canvas.ticks")].map(canvas => ({ canvas, ctx: canvas.getContext("2d"), seen: false, lift: 1 }));
  if (!rows.length) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const css = getComputedStyle(document.documentElement);
  const accent = css.getPropertyValue("--accent").trim();
  const pointer = { x: innerWidth * .82, y: null };
  let x = pointer.x, frame = 0;

  const draw = row => {
    const { canvas, ctx } = row;
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const step = w < 700 ? 30 : 62.5, len = 28, base = h - len / 2 - 2, reach = Math.max(110, w * .085);
    for (let tx = .5; tx < w; tx += step) {
      const near = Math.exp(-(((tx - x) / reach) ** 2)) * row.lift;
      const y = base - near * (h - len - 6);
      for (const [color, alpha] of [["#121210", .42 * (1 - near)], [accent, near]]) {
        if (alpha < .02) continue;
        const g = ctx.createLinearGradient(0, y - len / 2, 0, y + len / 2);
        g.addColorStop(0, "transparent");
        g.addColorStop(.5, color);
        g.addColorStop(1, "transparent");
        ctx.globalAlpha = alpha;
        ctx.fillStyle = g;
        ctx.fillRect(tx - .75, y - len / 2, 1.5, len);
      }
    }
    ctx.globalAlpha = 1;
  };

  const tick = () => {
    frame = 0;
    let moving = Math.abs(pointer.x - x) > .3;
    x += (pointer.x - x) * .12;
    for (const row of rows) {
      if (!row.seen) continue;
      /* Rows further from the pointer lift less */
      const box = row.canvas.getBoundingClientRect();
      const away = pointer.y === null ? 0 : (pointer.y - (box.top + box.height / 2)) / 320;
      const goal = Math.exp(-(away ** 2));
      if (Math.abs(goal - row.lift) > .004) moving = true;
      row.lift += (goal - row.lift) * .12;
      draw(row);
    }
    if (moving) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const seen = new IntersectionObserver(entries => {
    for (const e of entries) rows.find(r => r.canvas === e.target).seen = e.isIntersecting;
    wake();
  }, { rootMargin: "80px" });
  rows.forEach(r => seen.observe(r.canvas));
  addEventListener("resize", () => {
    if (pointer.y === null) x = pointer.x = innerWidth * .82;
    wake();
  });
  addEventListener("pointermove", e => {
    if (still.matches || e.pointerType === "touch") return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    wake();
  }, { passive: true });
  addEventListener("scroll", () => { if (pointer.y !== null) wake(); }, { passive: true });
});

/* Smooth scrolling for the mouse wheel and the in-page links (Lenis, MIT, in assets/vendor/lenis).
   Touch scrolling stays native, and Lenis steps aside when the visitor prefers reduced motion. */
addEventListener("DOMContentLoaded", () => {
  if (!window.Lenis) return;
  const lenis = new Lenis({ autoRaf: true, lerp: 0.1 });

  /* In-page links. Lenis's own "anchors" option leaves the browser's jump in place, which flashes the
     target before the glide starts, so cancel the jump here and keep what it did: URL hash and focus. */
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    lenis.scrollTo(target);
  });

  /* The walkthrough is an iframe, so the page never sees wheel events over it. Pass them on. */
  const frame = document.querySelector(".dc-embed");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const passWheel = () => {
    try {
      frame.contentWindow.document.addEventListener("wheel", e => {
        if (e.ctrlKey || reduced.matches) return;
        e.preventDefault();
        frame.dispatchEvent(new WheelEvent("wheel", {
          deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode,
          shiftKey: e.shiftKey, bubbles: true, cancelable: true
        }));
      }, { passive: false });
    } catch { /* opened from disk (file://): the frame is off limits and scrolls natively */ }
  };
  if (frame) {
    frame.addEventListener("load", passWheel);
    try { if (frame.contentDocument.readyState === "complete" && frame.contentWindow.location.href !== "about:blank") passWheel(); } catch {}
  }
});

/* Size the embedded Design Control walkthrough to its content */
addEventListener("message", e => {
  const frame = document.querySelector(".dc-embed");
  const d = e.data;
  if (!frame || e.source !== frame.contentWindow || !d || d.type !== "dc-demo:height") return;
  const h = Number(d.height);
  if (Number.isFinite(h) && h > 100 && h < 5000) {
    frame.style.aspectRatio = "auto";
    frame.style.height = h + "px";
  }
});
