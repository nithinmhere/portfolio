/* Article page: the menu's colour, the letters, the drawings, the pixel sky at the end and the smooth scrolling. The opening has its own script, opening.js.
   The sky and the letters are the home page's (../../stars.js), fitted to this page: a change there has to be repeated here by hand.
   Smooth scrolling needs Lenis (MIT, in the portfolio's assets/vendor/lenis). Without this script the page still shows everything, standing still. */
(() => {
  "use strict";

  const root = document.documentElement;
  const $ = selector => document.querySelector(selector), $$ = selector => [...document.querySelectorAll(selector)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");

  /* ---------- Pixel sky ---------- */
  /* White pixels adrift in space, turning slowly around the viewer. The graphics card works out where each one is. */
  function makeSky(canvas) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return null;   // the plain dark background stays

    /* from (3 numbers), grain (1) */
    const SIZE = 4, COUNT = 600, data = new Float32Array(COUNT * SIZE);
    for (let i = 0; i < COUNT; i++) {
      const r = 11 + Math.random() * 16, theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1);
      data.set([
        r * Math.cos(theta) * Math.sin(phi), r * Math.sin(theta) * Math.sin(phi), r * Math.cos(phi),
        0.7 + 2.2 * Math.random() ** 9   // its own size: most are tiny, a few are bigger
      ], i * SIZE);
    }

    const vertex = `
      attribute vec3 from;
      attribute float grain;
      uniform float size, most, bar;
      uniform vec2 turn, view;
      uniform vec4 title;
      varying vec4 paint;
      /* 0 on a text, 1 away from it */
      float clear(vec2 p, vec4 text, float edge) {
        vec2 off = max(max(text.xy - p, p - text.xy - text.zw), 0.0);
        return smoothstep(0.0, edge, length(off));
      }
      void main() {
        float away = 28.0 - turn.x * from.z + turn.y * from.x;
        gl_Position = vec4(vec2(turn.x * from.x + turn.y * from.z, from.y) * 1.7320508 / away * vec2(view.y / view.x, 1.0), 0.0, 1.0);
        gl_PointSize = clamp(size * grain / away, 1.0, most);
        /* Fainter further away, and behind the text and the menu, so those stay easy to read */
        vec2 p = (gl_Position.xy * vec2(0.5, -0.5) + 0.5) * view;
        float quiet = min(clear(p, title, size * 2.0), clear(p, vec4(0.0, 0.0, view.x, bar), size));
        paint = vec4(vec3(0.76), clamp(1.25 - away / 55.0, 0.35, 1.0) * mix(0.35, 1.0, quiet));
      }`;
    const fragment = `
      precision mediump float;
      varying vec4 paint;
      void main() { gl_FragColor = paint; }`;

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
      [["from", 3, 0], ["grain", 1, 3]].forEach(([name, length, start]) => {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, length, gl.FLOAT, false, SIZE * 4, start * 4);
      });
      at = Object.fromEntries(["size", "most", "bar", "turn", "view", "title"].map(name => [name, gl.getUniformLocation(program, name)]));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(10 / 255, 10 / 255, 12 / 255, 1);
      return true;
    };
    if (!build()) return null;
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", build);

    /* text is what has to stay easy to read, bar the height of the menu */
    return (angle, text, bar) => {
      if (gl.isContextLost()) return;
      const dpr = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * dpr), height = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(at.size, 0.035 * height);
      gl.uniform1f(at.most, 5 * dpr);
      gl.uniform1f(at.bar, bar * dpr);
      gl.uniform2f(at.turn, Math.cos(angle), Math.sin(angle));
      gl.uniform2f(at.view, width, height);
      gl.uniform4f(at.title, text.left * dpr, text.top * dpr, text.width * dpr, text.height * dpr);
      gl.drawArrays(gl.POINTS, 0, COUNT);
    };
  }

  /* ---------- Letters that come into focus ---------- */
  /* Screen readers get the whole sentence; the single letters are only for the eye */
  function splitLetters(el) {
    const sentence = document.createElement("span");
    sentence.className = "sr";
    sentence.textContent = [...el.childNodes].map(node => node.textContent || " ").join("").replace(/\s+/g, " ").trim();   // a <br> counts as a space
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
    el.style.setProperty("--step", Math.min(40, 1100 / i) + "ms");   // no headline takes more than about a second and a half
    el.replaceChildren(sentence, letters);
  }

  /* ---------- What plays once, when it comes into view ---------- */
  if (!calm) {
    const whenSeen = (elements, options, show) => {
      const watch = new IntersectionObserver(seen => seen.forEach(entry => {
        if (!entry.isIntersecting) return;
        show(entry.target);
        watch.unobserve(entry.target);
      }), options);
      elements.forEach(el => watch.observe(el));
    };
    const headlines = $$(".blur-in"), drawings = $$(".rounds,.loop,.shift");
    headlines.forEach(splitLetters);
    whenSeen(headlines, { rootMargin: "0px 0px -10% 0px" }, el => el.classList.add("seen"));
    drawings.forEach(el => el.classList.add("wait"));
    whenSeen(drawings, { threshold: 0.25 }, el => el.classList.remove("wait"));
  }

  /* ---------- "Before AI": the canvas gains one layer for each stage of the list that has been reached ---------- */
  const canvas = $(".d-canvas"), layers = $$(".d-layer"), stages = $$(".steps>div");
  const oneColumn = matchMedia("(max-width:900px)");
  let drawnStage = 0;
  function setStage(high) {
    let stage;
    if (oneColumn.matches) {   // the canvas stands above the list, so it follows its own way up the screen
      stage = Math.floor((high * 0.8 - canvas.getBoundingClientRect().top) / (high * 0.6) * layers.length);
    } else stage = stages.filter(row => row.getBoundingClientRect().top < high * 0.5).length;
    stage = Math.max(1, Math.min(layers.length, stage));
    if (stage === drawnStage) return;
    drawnStage = stage;
    canvas.dataset.stage = stage;
    layers.forEach((layer, i) => layer.classList.toggle("off", i >= stage));
    stages.forEach((row, i) => row.classList.toggle("now", i === stage - 1));
  }

  /* ---------- Everything that follows the scroll ---------- */
  const bar = $(".bar"), paper = $(".paper"), night = $(".night"), closing = $(".closing");
  const closingText = $(".closing-text");
  const links = $$(".bar nav a"), parts = links.map(link => $(link.hash));
  const draw = makeSky($("#sky"));
  let angle = 0, last = 0, current = -2;

  function tick(now) {
    if (!calm && last) angle += Math.min(0.1, (now - last) / 1000) * 0.05;
    last = now;
    const high = innerHeight, menu = bar.offsetHeight;
    const white = paper.getBoundingClientRect(), black = night.getBoundingClientRect();

    /* The sky only needs drawing while some of it shows */
    if (draw && closing.getBoundingClientRect().top < high) draw(angle, closingText.getBoundingClientRect(), menu);

    if (!calm && white.top < high && white.bottom > 0) setStage(high);

    /* The menu, see .bar in article.css. While an edge between two grounds passes through it, its text inverts */
    const tone = black.top >= menu ? "light" : black.top < 1 && black.bottom > menu ? "dark" : "sky";
    if (bar.dataset.tone !== tone) bar.dataset.tone = tone;
    const reading = parts.findLastIndex(part => part.getBoundingClientRect().top < high * 0.35);
    if (reading !== current) {
      current = reading;
      links.forEach((link, i) => i === reading ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current"));
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* ---------- Smooth scrolling ---------- */
  /* Mouse wheel and in-page links. Touch scrolling stays native, and nothing glides when the visitor prefers reduced motion. */
  const lenis = window.Lenis && !calm
    ? new Lenis({ duration: 2, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, autoRaf: true })
    : null;
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (lenis) lenis.scrollTo(target === document.body ? 0 : target);
    else target.scrollIntoView();
  });

  /* Year in the footer: 2027, then it keeps up by itself */
  $(".yr").textContent = Math.max(2027, new Date().getFullYear());
})();
