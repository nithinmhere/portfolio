/* Home page script, paired with stars.css: the pixels that gather into the hero pictures, the About card that grows into the page, the letters, the menu and the smooth scrolling.
   No libraries except Lenis (MIT, in assets/vendor/lenis). Without this script the page still shows everything, standing still. */
(() => {
  "use strict";

  /* ---------- Settings ---------- */
  const CARD = { early: 0.22, length: 0.9 };  // the card starts this much of a window before it is pinned, and is done after this much scrolling.
                                              // .about in stars.css is 100vh + (length - early) + a short rest, so change them together
  const LAG = 0.25;                           // seconds the animations trail behind the scroll, which makes them feel soft

  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  const clamp = value => Math.min(1, Math.max(0, value));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pinned = matchMedia("(min-width:577px) and (min-height:560px) and (prefers-reduced-motion:no-preference)");   // same as in stars.css
  root.classList.add("js");

  /* The hero, in pixels of scrolling: the white pixels gather into the first picture, it turns sharp and stays a while,
     and then each picture blurs into the next. The pictures themselves are in index.html (.pictures). */
  const GATHER = calm ? 0 : 600, SHARPEN = 120, STAY = 180, BLEND = 300;
  const pictures = [...document.querySelectorAll(".pictures img")], labels = document.querySelectorAll(".pictures figcaption");
  const HERO = GATHER + SHARPEN + STAY + (pictures.length - 1) * (BLEND + STAY);
  root.style.setProperty("--hero-room", HERO - 200 + "px");   // .dusk only starts to show about 200px after this

  const COLUMNS = 90, ROWS = 100;             // the pixels that make the first picture, in its own 9:10 shape
  const ADRIFT = 600;                         // and the ones that never join
  /* A 90 by 100 copy of healthcare.webp, for the colour of each pixel. It is in here as text because browsers don't let a script
     read the colours of an image file when the page is opened straight from a folder. Replace it together with the first picture. */
  const FIRST_SMALL = "data:image/webp;base64,UklGRnACAABXRUJQVlA4IGQCAACwDgCdASpaAGQAPj0ejEQiIaEU/OwAIAPEsoHYDjL1ARDEKacvXQyABWJwzGe7Mqv//AFDIB5f9F8hUZx8MQ8dsB5DX6AD0HsmzphpCiqsEX6UFKpBNLmcfiv8i7u1o7xIZObMdHjhVZkO4Rmj9G4SZOgW9uvD/O9GmiAQRqAA/u/5jw1//q0P/lof/LQ/c+//mwP5dfvR10RjCk5bG25/xtj7mZTcIESf407owuWAraLxYYYflfQv1jxX2Z6qR+qyLfPBMojIDNNnZ2zKonSt8EUQVuTlVEO1E86xEfyIQDrmbQ75Ub+QEC4Y0O6It8IyEr1AeIqJsP0k+StnSqQz1NamkCnhZwmYszbZ9fQG8gqVe9FMHE66vjwLf9XuP+v/P/FtiK1Ru0S7fdn7BDfAt8xIWj9+jlidVqIoeSdOUL61dhTGbwGH5N0ZepsulMa+xGbWNnFpINBPvN7CUkeXwbQ+NEXkTMe1C3jkwHH/RdELX6RnvtFYP0EIKrUa+8TtYtZYDx1o2sRXEpQ6u5kasuH2LzDTcJurzpsTU/3CavYVYyUM9IH+o8Gid4fx6iTp79KBPAYY3sdgMAQdqv+9HCO5a/bZ63m9X14t03hCi/tx7FTJ2nWH5sFB+lWhwi453mBG1ghhf2DvSCagqldHEjae49MDEnO2zH6SPqnMDC5VxUQXZs76ZZdW8PqEm3WVdreWjLuGYfMvoJtCybZXuPUIHhR7wEoT65FO723SvfQgRUWENoGqCU9rgDfL+L0W+jB8hfl+Sk6v6D/K6MU5K8wD4t9gBKy7H0h5KLq35rkAAAA=";

  /* ---------- Pixel sky ---------- */
  /* Every pixel knows two places: adrift in space and a soft white, or in its own spot in the first picture and in that spot's colour.
     The graphics card moves them from one to the other. A few never join, so there is always something adrift around the pictures. */
  function makeSky(canvas) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return null;   // the plain dark background stays, and the pictures still come and go

    /* from (3 numbers), spot (2), tint (3), wait (1), grain (1) */
    const SIZE = 10, count = ADRIFT + COLUMNS * ROWS;
    const data = new Float32Array(count * SIZE);
    for (let i = 0; i < count; i++) {
      const cell = i - ADRIFT, row = Math.floor(cell / COLUMNS);
      const r = 11 + Math.random() * 16, theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1);
      data.set([
        r * Math.cos(theta) * Math.sin(phi), r * Math.sin(theta) * Math.sin(phi), r * Math.cos(phi),
        (cell % COLUMNS + 0.5) / COLUMNS, (row + 0.5) / ROWS,
        1, 1, 1,
        cell < 0 ? 99 : Math.random() * 0.6 + (1 - row / ROWS) * 0.4,   // the picture builds up from the bottom; 99 never sets off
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
        float quiet = min(clear(p, title, tile * 6.0), clear(p, vec4(0.0, 0.0, view.x, bar), tile * 3.0));
        float faint = clamp(1.25 - away / 55.0, 0.35, 1.0) * mix(0.35, 1.0, quiet);
        paint = vec4(mix(vec3(0.76), tint, smoothstep(0.6, 1.0, t)), mix(faint, 1.0, t * t));
      }`;
    /* Points are drawn as squares, which is just what a pixel should be */
    const fragment = `
      precision mediump float;
      varying vec4 paint;
      void main() { gl_FragColor = paint; }`;

    let at;
    const upload = () => gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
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
      upload();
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

    /* The colours, read from the small copy of the first picture. Until then, or if that fails, the pixels stay white. */
    const small = new Image();
    small.onload = () => {
      const paper = document.createElement("canvas");
      paper.width = COLUMNS; paper.height = ROWS;
      const pen = paper.getContext("2d");
      pen.drawImage(small, 0, 0, COLUMNS, ROWS);
      const colours = pen.getImageData(0, 0, COLUMNS, ROWS).data;
      for (let i = 0; i < COLUMNS * ROWS; i++)
        for (let c = 0; c < 3; c++) data[(ADRIFT + i) * SIZE + 5 + c] = colours[i * 4 + c] / 255;
      if (!gl.isContextLost()) upload();
    };
    small.src = FIRST_SMALL;

    /* box is where the picture stands in the window, title where the headline does, and bar is the height of the menu. Once the real picture covers the joined pixels (covered), only the loose ones are drawn. */
    return (gather, angle, box, title, bar, covered) => {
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
      [["box", box], ["title", title]].forEach(([name, r]) => gl.uniform4f(at[name], r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr));
      gl.drawArrays(gl.POINTS, 0, covered ? ADRIFT : count);
    };
  }

  /* ---------- Hero pictures ---------- */
  /* at is how far the hero has been scrolled. The first picture takes over from the pixels; after that, each one blurs away
     while the next comes into focus on top of it. */
  function setPictures(at, width) {
    const last = pictures.length - 1;
    const turnTo = i => clamp((at - GATHER - SHARPEN - STAY - (i - 1) * (BLEND + STAY)) / BLEND);   // how far the change to picture i has come
    pictures.forEach((picture, i) => {
      const come = i ? turnTo(i) : 1, go = i < last ? turnTo(i + 1) : 0;
      const shown = (i ? clamp((come - 0.3) / 0.35) : clamp((at - GATHER) / SHARPEN)) * (go < 1);
      const soft = calm ? 0 : Math.max(easeInOut(clamp(go / 0.65)), 1 - easeInOut(clamp((come - 0.35) / 0.65)));
      labels[i].style.opacity = (i ? clamp((come - 0.65) / 0.35) : shown) * (1 - clamp(go / 0.3));   // gone before the next picture shows, back once it is there
      picture.style.visibility = shown ? "" : "hidden";
      picture.style.opacity = shown;
      picture.style.filter = soft ? `blur(${soft * width * 0.05}px)` : "none";
      picture.style.transform = soft ? `scale(${1 + soft * 0.14})` : "none";   // keeps the blurred edges outside the frame
    });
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
  const pictureFrame = $(".pictures"), title = $("#title");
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

  let seen = 0, grown = 0, angle = 0, last = 0, hung = "", drawn = "", wasPinned = false;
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
    seen += (clamp(scrollY / HERO) * HERO - seen) * (calm ? 1 : follow);
    if (!covered) {
      const box = pictureFrame.getBoundingClientRect();
      if (!calm) angle += dt * 0.05;
      if (draw) draw(calm ? 0 : clamp(seen / GATHER), angle, box, title.getBoundingClientRect(), bar.offsetHeight, !calm && seen >= GATHER + SHARPEN - 1 && pictures[0].naturalWidth > 0);
      const now = seen.toFixed(1) + "/" + box.width;
      if (now !== hung) { setPictures(Number(seen.toFixed(1)), box.width); hung = now; }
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
