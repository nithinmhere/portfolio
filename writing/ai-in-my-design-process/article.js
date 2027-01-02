/* Article page: the pixel sky, the pictures of the opening, the menu's colour, the letters, the drawings and the smooth scrolling.
   The sky, the pictures and the letters are the home page's (../../stars.js), fitted to this page: a change there has to be repeated here by hand.
   Smooth scrolling needs Lenis (MIT, in the portfolio's assets/vendor/lenis). Without this script the page still shows everything, standing still. */
(() => {
  "use strict";

  const root = document.documentElement;
  const $ = selector => document.querySelector(selector), $$ = selector => [...document.querySelectorAll(selector)];
  const clamp = value => Math.min(1, Math.max(0, value));
  const easeInOut = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");

  /* ---------- Settings ---------- */
  const LAG = 0.25;   // seconds the opening trails behind the scroll, which makes it feel soft
  /* The opening, in pixels of scrolling: the pixels gather into the sketch, it turns sharp and stays a while, and then each picture blurs into the next */
  const GATHER = calm ? 0 : 600, SHARPEN = 120, STAY = 180, BLEND = 300;
  const pictures = $$(".frame svg"), captions = $$(".frame figcaption");
  const HERO = GATHER + SHARPEN + STAY + (pictures.length - 1) * (BLEND + STAY);
  root.style.setProperty("--hero-room", HERO + "px");

  const COLUMNS = 90, ROWS = 100;   // the pixels over the first picture, which is 225 by 250
  const ADRIFT = 600, JOINING = 9000;   // how many never join it, and how many do

  /* ---------- Pixel sky ---------- */
  /* The first picture in 90 by 100 pixels: where there is something to see, and in which colour. The sketch is drawn again from its own paths. */
  function readSketch() {
    const paper = document.createElement("canvas");
    paper.width = COLUMNS; paper.height = ROWS;
    const pen = paper.getContext("2d", { willReadFrequently: true }), place = $(".frame use");
    pen.scale(COLUMNS / 225, ROWS / 250);
    pen.translate(place.x.baseVal.value, place.y.baseVal.value);
    for (const path of $$("#a-sketch path")) {
      const shape = new Path2D(path.getAttribute("d")), look = getComputedStyle(path);
      if (look.fill !== "none") { pen.fillStyle = look.fill; pen.fill(shape); }
      pen.strokeStyle = look.stroke;
      pen.stroke(shape);
    }
    const colours = pen.getImageData(0, 0, COLUMNS, ROWS).data, cells = [];
    for (let i = 0; i < COLUMNS * ROWS; i++)
      if (colours[i * 4 + 3] > 127) cells.push({ column: i % COLUMNS, row: Math.floor(i / COLUMNS), tint: [0, 1, 2].map(c => colours[i * 4 + c] / 255) });
    return cells;
  }

  /* Every pixel knows two places: adrift in space and a soft white, or in its own spot in the sketch and in that spot's colour.
     The graphics card moves them from one to the other. A few never join, so there is always something adrift. */
  function makeSky(canvas) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return null;   // the plain dark background stays, and the pictures still come and go

    /* from (3 numbers), spot (2), tint (3), wait (1), grain (1). The sketch has fewer spots than there are pixels, so some share one */
    const SIZE = 10, count = ADRIFT + JOINING, cells = readSketch();
    const data = new Float32Array(count * SIZE);
    for (let i = 0; i < count; i++) {
      const cell = i < ADRIFT || !cells.length ? null : cells[(i - ADRIFT) % cells.length];
      const r = 11 + Math.random() * 16, theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1);
      data.set([
        r * Math.cos(theta) * Math.sin(phi), r * Math.sin(theta) * Math.sin(phi), r * Math.cos(phi),
        cell ? (cell.column + 0.5) / COLUMNS : 0, cell ? (cell.row + 0.5) / ROWS : 0,
        ...(cell ? cell.tint : [1, 1, 1]),
        cell ? Math.random() * 0.6 + (1 - cell.row / ROWS) * 0.4 : 99,   // the picture builds up from the bottom; 99 never sets off
        0.7 + 2.2 * Math.random() ** 9   // its own size: most are tiny, a few are bigger
      ], i * SIZE);
    }

    const vertex = `
      attribute vec3 from, tint;
      attribute vec2 spot;
      attribute float wait, grain;
      uniform float gather, size, most, tile, bar;
      uniform vec2 turn, view;
      uniform vec4 box, title;
      varying vec4 paint;
      /* 0 on a text, 1 away from it */
      float clear(vec2 p, vec4 text, float edge) {
        vec2 off = max(max(text.xy - p, p - text.xy - text.zw), 0.0);
        return smoothstep(0.0, edge, length(off));
      }
      void main() {
        float t = clamp(gather * 1.7 - wait * 0.7, 0.0, 1.0);
        t = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(2.0 - 2.0 * t, 3.0) / 2.0;
        float away = 28.0 - turn.x * from.z + turn.y * from.x;
        vec2 adrift = vec2(turn.x * from.x + turn.y * from.z, from.y) * 1.7320508 / away * vec2(view.y / view.x, 1.0);
        vec2 joined = ((box.xy + spot * box.zw) / view * 2.0 - 1.0) * vec2(1.0, -1.0);
        gl_Position = vec4(mix(adrift, joined, t), 0.0, 1.0);
        gl_PointSize = mix(clamp(size * grain / away, 1.0, most), tile, t);
        /* Loose pixels are fainter further away, and behind the headline and the menu, so those stay easy to read */
        vec2 p = (gl_Position.xy * vec2(0.5, -0.5) + 0.5) * view;
        float quiet = min(clear(p, title, size * 2.0), clear(p, vec4(0.0, 0.0, view.x, bar), size));
        float faint = clamp(1.25 - away / 55.0, 0.35, 1.0) * mix(0.35, 1.0, quiet);
        paint = vec4(mix(vec3(0.76), tint, smoothstep(0.6, 1.0, t)), mix(faint, 1.0, t * t));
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
      [["from", 3, 0], ["spot", 2, 3], ["tint", 3, 5], ["wait", 1, 8], ["grain", 1, 9]].forEach(([name, length, start]) => {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, length, gl.FLOAT, false, SIZE * 4, start * 4);
      });
      at = Object.fromEntries(["gather", "size", "most", "tile", "bar", "turn", "view", "box", "title"].map(name => [name, gl.getUniformLocation(program, name)]));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(10 / 255, 10 / 255, 12 / 255, 1);
      return true;
    };
    if (!build()) return null;
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", build);

    /* box is where the picture stands in the window, text what has to stay easy to read, and bar the height of the menu.
       Once the real picture covers the joined pixels (covered), only the loose ones are drawn. */
    return (gather, angle, box, text, bar, covered) => {
      if (gl.isContextLost()) return;
      const dpr = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * dpr), height = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      const tile = box.height * dpr / ROWS;
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(at.gather, gather);
      gl.uniform1f(at.size, 0.035 * height);
      gl.uniform1f(at.most, 5 * dpr);
      gl.uniform1f(at.bar, bar * dpr);
      gl.uniform1f(at.tile, tile * (0.74 + 0.26 * clamp((gather - 0.8) / 0.2)) + gather);   // small gaps, which close at the end
      gl.uniform2f(at.turn, Math.cos(angle), Math.sin(angle));
      gl.uniform2f(at.view, width, height);
      [["box", box], ["title", text]].forEach(([name, r]) => gl.uniform4f(at[name], r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr));
      gl.drawArrays(gl.POINTS, 0, covered ? ADRIFT : count);
    };
  }

  /* ---------- The opening's pictures ---------- */
  /* at is how far the opening has been scrolled. The sketch takes over from the pixels; after that, each picture blurs away
     while the next comes into focus on top of it. */
  function setPictures(at, width) {
    const last = pictures.length - 1;
    const turnTo = i => clamp((at - GATHER - SHARPEN - STAY - (i - 1) * (BLEND + STAY)) / BLEND);   // how far the change to picture i has come
    pictures.forEach((picture, i) => {
      const come = i ? turnTo(i) : 1, go = i < last ? turnTo(i + 1) : 0;
      const shown = (i ? clamp((come - 0.3) / 0.35) : clamp((at - GATHER) / SHARPEN)) * (1 - clamp((go - 0.55) / 0.45));
      const soft = calm ? 0 : Math.max(easeInOut(clamp(go / 0.65)), 1 - easeInOut(clamp((come - 0.35) / 0.65)));
      captions[i].style.opacity = (i ? clamp((come - 0.65) / 0.35) : shown) * (1 - clamp(go / 0.3));   // gone before the next picture shows, back once it is there
      picture.style.opacity = shown;
      picture.style.filter = soft ? `blur(${soft * width * 0.05}px)` : "none";
      picture.style.transform = soft ? `scale(${1 + soft * 0.06})` : "none";
    });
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
    /* The opening's headline is there from the start, so it just starts */
    const title = headlines.shift();
    requestAnimationFrame(() => requestAnimationFrame(() => title.classList.add("seen")));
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
  const frame = $(".frame"), openingText = $(".opening-text"), closingText = $(".closing-text");
  const links = $$(".bar nav a"), parts = links.map(link => $(link.hash));
  const draw = makeSky($("#sky"));
  let seen = 0, angle = 0, last = 0, hung = "", current = -2;

  function tick(now) {
    const first = !last, dt = first ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    const high = innerHeight, menu = bar.offsetHeight;
    const white = paper.getBoundingClientRect(), black = night.getBoundingClientRect();

    /* The sky only needs drawing while some of it shows */
    seen += (clamp(scrollY / HERO) * HERO - seen) * (calm || first ? 1 : 1 - Math.exp(-dt / LAG));
    if (!calm) angle += dt * 0.05;
    const box = frame.getBoundingClientRect();
    if (white.top > 0) {
      if (draw) draw(calm ? 0 : clamp(seen / GATHER), angle, box, openingText.getBoundingClientRect(), menu, !calm && seen >= GATHER + SHARPEN - 1);
      const state = seen.toFixed(1) + "/" + box.width;
      if (state !== hung) { setPictures(Number(seen.toFixed(1)), box.width); hung = state; }
    } else if (draw && closing.getBoundingClientRect().top < high) draw(0, angle, box, closingText.getBoundingClientRect(), menu, false);

    if (!calm && white.top < high && white.bottom > 0) setStage(high);

    /* The menu, see .bar in article.css. While an edge between two grounds passes through it, its text inverts */
    const tone = black.top < 1 && black.bottom > menu ? "dark" : white.top < 1 && white.bottom > menu ? "light" : "sky";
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
