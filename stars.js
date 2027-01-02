/* Home page script, paired with stars.css: the star sky, the About card that grows into the page, the letters, the menu and the smooth scrolling.
   No libraries except Lenis (MIT, in assets/vendor/lenis). Without this script the page still shows everything, standing still. */
(() => {
  "use strict";

  /* ---------- Settings ---------- */
  const SPHERE = 400;                         // pixels of scrolling in which the stars gather into the sphere
  const CARD = { early: 0.22, length: 0.9 };  // the card starts this much of a window before it is pinned, and is done after this much scrolling.
                                              // .about in stars.css is 100vh + (length - early) + a short rest, so change them together
  const LAG = 0.25;                           // seconds the animations trail behind the scroll, which makes them feel soft
  const STARS = 12000;

  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  const clamp = value => Math.min(1, Math.max(0, value));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pinned = matchMedia("(min-width:577px) and (min-height:560px) and (prefers-reduced-motion:no-preference)");   // same as in stars.css
  root.classList.add("js");

  /* ---------- Star sky ---------- */
  /* Every star knows two places and two colours: scattered and grey, or on the sphere and blue to violet. The graphics card mixes them. */
  function makeSky(canvas) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return null;   // the plain dark background stays

    const hsl = (h, s, l) => [0, 8, 4].map(n => {
      const k = (n + h * 12) % 12;
      return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    });
    const onBall = (r, theta, phi) => [r * Math.cos(theta) * Math.sin(phi), r * Math.sin(theta) * Math.sin(phi), r * Math.cos(phi)];
    const data = new Float32Array(STARS * 12);
    for (let i = 0; i < STARS; i++) {
      const phi = Math.acos(-1 + 2 * i / STARS);
      data.set([
        ...onBall(11 + Math.random() * 16, Math.random() * Math.PI * 2, Math.acos(2 * Math.random() - 1)),
        ...onBall(11 + (Math.random() - 0.5) * 0.3, Math.sqrt(STARS * Math.PI) * phi, phi),
        ...hsl(Math.random(), 0.1, 0.55),
        ...hsl(0.54 + i / STARS * 0.18, 0.85, 0.44 + i / STARS * 0.2)
      ], i * 12);
    }

    const vertex = `
      attribute vec3 from, to, fromTint, toTint;
      uniform float morph, size, most, aspect;
      uniform vec2 turn, tilt;
      varying vec3 tint;
      varying float across;
      void main() {
        vec3 p = mix(from, to, morph);
        p = vec3(turn.x * p.x + turn.y * p.z, p.y, turn.x * p.z - turn.y * p.x);
        p = vec3(p.x, tilt.x * p.y - tilt.y * p.z, tilt.y * p.y + tilt.x * p.z - 28.0);
        gl_Position = vec4(p.x * 1.7320508 / aspect, p.y * 1.7320508, -1.0002 * p.z - 0.20002, -p.z);
        across = min(size / -p.z, most);
        gl_PointSize = across;
        tint = mix(fromTint, toTint, morph);
      }`;
    /* Points are drawn as squares. From about three pixels up that shows, so those are cut round, with a soft edge. */
    const fragment = `
      precision mediump float;
      varying vec3 tint;
      varying float across;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float disc = 1.0 - smoothstep(1.0 - min(0.9, 2.5 / across), 1.0, d);
        gl_FragColor = vec4(tint, 0.9 * mix(1.0, disc, step(2.0, across)));
      }`;

    let at;
    const build = () => {
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      ["from", "to", "fromTint", "toTint"].forEach((name, i) => {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, 3, gl.FLOAT, false, 48, i * 12);
      });
      at = Object.fromEntries(["morph", "size", "most", "aspect", "turn", "tilt"].map(name => [name, gl.getUniformLocation(program, name)]));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.clearColor(10 / 255, 10 / 255, 12 / 255, 1);
      return true;
    };
    if (!build()) return null;
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", build);

    return (morph, angle) => {
      if (gl.isContextLost()) return;
      const dpr = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * dpr), height = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      const tilt = Math.sin(angle * 0.25) * 0.1 * morph;
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(at.morph, morph);
      gl.uniform1f(at.size, 0.035 * height);
      gl.uniform1f(at.most, 9 * dpr);
      gl.uniform1f(at.aspect, width / height);
      gl.uniform2f(at.turn, Math.cos(angle), Math.sin(angle));
      gl.uniform2f(at.tilt, Math.cos(tilt), Math.sin(tilt));
      gl.drawArrays(gl.POINTS, 0, STARS);
    };
  }

  /* ---------- Letters ---------- */
  /* Screen readers get the whole sentence; the single letters are only for the eye */
  function splitLetters(el) {
    const sentence = document.createElement("span");
    sentence.className = "sr";
    sentence.textContent = el.textContent.replace(/\s+/g, " ").trim();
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
    el.replaceChildren(sentence, letters);
  }
  if (!calm) {
    const watch = new IntersectionObserver(seen => seen.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("seen");
      watch.unobserve(e.target);
    }), { rootMargin: "0px 0px -15% 0px" });
    document.querySelectorAll(".blur-in").forEach(el => {
      splitLetters(el);
      /* The hero's lines stand still at the bottom of the window, where the watcher doesn't look, so they just start */
      if (el.closest(".hero")) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("seen")));
      else watch.observe(el);
    });
  }

  /* ---------- Project layout ---------- */
  /* One or two projects in a row, see .layout and .two in stars.css. The choice is remembered, because case studies link back here in a new page.
     Storage can be switched off in the browser; the switch then works for this visit only. */
  const rows = $(".rows"), layouts = document.querySelectorAll(".layout button");
  function setLayout(layout) {
    rows.classList.toggle("two", layout === "two");
    layouts.forEach(button => button.setAttribute("aria-pressed", button.value === layout));
  }
  try { if (localStorage.getItem("project-layout") === "two") setLayout("two"); } catch {}
  layouts.forEach(button => button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    setLayout(button.value);
    try { localStorage.setItem("project-layout", button.value); } catch {}
    if (!calm) rows.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(.215,.61,.355,1)" });
  }));

  /* ---------- Smooth scrolling ---------- */
  /* Mouse wheel and in-page links. Touch scrolling stays native, and nothing glides when the visitor prefers reduced motion. */
  const lenis = window.Lenis && !calm
    ? new Lenis({ duration: 2, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true })
    : null;

  const about = $(".about");
  /* Where a link should land. For anything in About that is the end of the pinned stretch, where its text is there to read. */
  const landing = target => {
    if (!pinned.matches || !about.contains(target)) return target;
    return about.getBoundingClientRect().bottom + scrollY - innerHeight;
  };
  const jump = target => {
    const to = landing(target);
    if (typeof to === "number") scrollTo(0, to);
    else to.scrollIntoView();
  };
  const targetOf = hash => hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;

  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const target = link && targetOf(link.hash);
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (lenis) lenis.scrollTo(target === document.body ? 0 : landing(target));
    else jump(target);
  });

  /* Coming from a case study to index.html#about or #process */
  const arrival = targetOf(location.hash);
  if (arrival && about.contains(arrival)) addEventListener("load", () => jump(arrival));
  addEventListener("hashchange", () => {
    const target = targetOf(location.hash);
    if (target && about.contains(target)) jump(target);
  });

  /* ---------- Everything that follows the scroll ---------- */
  const bar = $(".bar"), card = $(".about-card"), head = $(".about-head"), body = $(".about-body"), work = $(".work");
  const draw = makeSky($("#sky"));
  const easeInOut = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const easeOut = t => 1 - (1 - t) ** 3;

  /* Tabbing into About before its text has appeared brings it up */
  card.addEventListener("focusin", () => { if (pinned.matches && grown < 0.95) jump(about); });

  /* p is how far the card has come: it grows and turns white in the first half, then the headline and the text rise into place.
     risen is how far it has come up from the bottom of the window; that alone makes it dark grey, so the screen is never empty. */
  function setCard(p, risen) {
    const size = easeInOut(clamp(p / 0.5));
    const edge = (1 - size) * 25;
    const light = Math.max(size, risen * 0.1);
    const shade = [10, 10, 12].map(c => Math.round(c + (255 - c) * light));
    card.style.clipPath = `inset(${edge}% round ${(1 - size) * 30}px)`;
    card.style.backgroundColor = `rgb(${shade})`;
    [[head, 0.4], [body, 0.5]].forEach(([part, start]) => {
      const shown = easeOut(clamp((p - start) / 0.5));
      part.style.opacity = shown;
      part.style.transform = `translateY(${(1 - shown) * 60}px)`;
      part.style.pointerEvents = shown < 0.5 ? "none" : "";
    });
  }
  function clearCard() {
    [card, head, body].forEach(part => part.removeAttribute("style"));
  }

  let morph = 0, grown = 0, angle = 0, last = 0, drawn = "", wasPinned = false;
  function frame(now) {
    const first = !last;
    const dt = first ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    if (lenis) lenis.raf(now);

    const high = innerHeight;
    const aboutTop = about.getBoundingClientRect().top;
    const follow = first ? 1 : 1 - Math.exp(-dt / LAG);

    const covered = aboutTop <= 0;
    root.classList.toggle("covered", covered);
    morph += (clamp(scrollY / SPHERE) - morph) * (calm ? 1 : follow);
    if (!covered && draw) {
      if (!calm) angle += dt * (0.06 + morph * 0.3);   // turns faster as the sphere forms
      draw(morph, angle);
    }

    if (pinned.matches) {
      grown += (clamp((CARD.early - aboutTop / high) / CARD.length) - grown) * follow;
      const risen = clamp((1 - aboutTop / high) * 1.25);
      const now = grown.toFixed(4) + risen.toFixed(3);
      if (!wasPinned || now !== drawn) { setCard(grown, risen); drawn = now; }
    } else if (wasPinned) clearCard();
    wasPinned = pinned.matches;

    /* The menu, see .bar in stars.css. 64 is its height: while the edge of the projects passes through it, its text inverts */
    const workTop = work.getBoundingClientRect().top;
    const tone = workTop < 1 ? "dark"
      : workTop > 64 && (pinned.matches ? workTop < high - 2 : covered) ? "light" : "sky";
    if (bar.dataset.tone !== tone) bar.dataset.tone = tone;

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Year in the footer: 2027, then it keeps up by itself */
  $(".yr").textContent = Math.max(2027, new Date().getFullYear());
})();
