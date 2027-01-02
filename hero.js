/* The hero (which is also the about section, #about) making itself. An AI drafts it in the site's own style, Nithin directs it (the headline,
   the layout, some motion), and what is left standing is the real section from index.html: the headline, picture
   and text are the same elements all the way through, only their layout changes (data-look, see "Hero" in style.css).
   Plays once per browser, when the section first comes into view; after that (remembered in localStorage) the page opens with the
   finished section. The prompt is only there while it plays. Skip ends it at any point, and the small replay button after
   the links starts it over. */
addEventListener("DOMContentLoaded", () => {
  const about = document.getElementById("about");
  if (!about || !about.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* What Nithin types and what the AI answers: [prompt, while working, when done] */
  const script = {
    draft: ["Design my hero section.", "Generating a first draft", "Here's a first draft."],
    words: ["Change it to “Human-led design. AI-assisted execution.”", "Changing the headline", "Changed."],
    place: ["Put this over there.", "Moving the picture", "Moved."],
    motion: ["Now add some motion.", "Adding motion", "How's that?"],
    done: "That's the one."
  };
  const firstTitle = ["UI/UX designer", "and developer."];   /* the AI's own headline, before Nithin gives it the real one */

  const make = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const me = about.querySelector(".me"), photo = me.querySelector(".photo"), frame = photo.querySelector(".frame"), img = frame.querySelector("img");
  const title = me.querySelector(".title"), lines = [...me.querySelectorAll(".ln")], bio = me.querySelector(".bio");

  /* Props. All decoration, so hidden from screen readers, which get the finished section from the start. */
  title.append(...firstTitle.map(text => make(`<span class="ln was" aria-hidden="true"><span>${text}</span></span>`)));
  const words = lines.map(l => l.firstElementChild), oldWords = [...title.querySelectorAll(".was > span")];
  const pick = make(`<span class="pick" aria-hidden="true"></span>`);
  const again = make(`<button class="again" type="button" aria-label="Replay animation"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M10.800 6a4.800 4.800 0 1 1-1.500-3.500M9.600 0v2.800H6.800"/></svg><span class="tip" aria-hidden="true">Replay animation</span></button>`);
  const desk = make(`<div class="desk">
    <span class="mark" aria-hidden="true"></span>
    <span class="hand" aria-hidden="true"><svg viewBox="0 0 20 22"><path d="M2 2l15 7.500-6.500 2L7.500 18z"/></svg><span>Nithin</span></span>
    <div class="prompt">
      <span class="halo" aria-hidden="true"></span>
      <b aria-hidden="true">Nithin</b><span class="say" aria-hidden="true"></span><span class="send" aria-hidden="true"><svg viewBox="0 0 14 14"><path d="M7 13V1.500M2 6.500l5-5 5 5"/></svg></span>
      <b aria-hidden="true">AI</b><span class="reply" aria-hidden="true"></span><button type="button" aria-label="Skip the animation">Skip</button>
    </div>
  </div>`);
  photo.append(pick);
  bio.querySelector(".links").append(again);
  const mark = desk.querySelector(".mark"), hand = desk.querySelector(".hand"), prompt = desk.querySelector(".prompt");
  const say = prompt.querySelector(".say"), send = prompt.querySelector(".send"), reply = prompt.querySelector(".reply"), skip = prompt.querySelector("button");

  /* ---- Timing. Every wait belongs to one showing; skipping starts a new number, and the old one stops at its next wait ---- */
  let showing = 0;
  const STOP = Symbol("stopped");
  let hold;   /* hold(ms), set for each showing */
  const out = "cubic-bezier(.16,1,.3,1)", both = "cubic-bezier(.65,0,.2,1)";
  const play = (el, frames, duration, more) => el.animate(frames, { duration, easing: out, fill: "both", ...more });
  const enter = (els, step = 80, duration = 700) => [...els].forEach((el, i) =>
    play(el, [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], duration, { delay: i * step, fill: "backwards" }));

  /* The AI writing: a band of colour runs through the words and leaves them behind in ink (.writing in style.css) */
  const write = (els, { delay = 0, step = 160, ms = 1500 } = {}) => els.forEach((el, i) => {
    el.classList.add("writing");
    play(el, { backgroundPosition: ["100% 100%", "0 0"] }, ms, { delay: delay + i * step, easing: "cubic-bezier(.4,0,.3,1)" })
      .onfinish = e => { el.classList.remove("writing"); e.target.cancel(); };
  });

  /* Where something is, measured from the section's corner */
  const spot = el => {
    const a = about.getBoundingClientRect(), b = el.getBoundingClientRect();
    return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
  };

  /* ---- The hand ---- */
  let at = { x: 0, y: 0 };
  const place = p => `translate(${p.x}px,${p.y}px)`;
  const go = (x, y, ms = 700, easing = both) => {
    const to = { x, y };
    hand.classList.toggle("flip", x > about.clientWidth - 90);   /* name tag on the other side near the edge */
    play(hand, [{ transform: place(at), opacity: 1 }, { transform: place(to), opacity: 1 }], ms, { easing });
    at = to;
    return hold(ms);
  };
  const arrive = from => {
    at = from;
    play(hand, [{ transform: place(at), opacity: 0 }, { transform: place(at), opacity: 1 }], 200);
  };
  const leave = () => play(hand, [{ transform: place(at), opacity: 1 }, { transform: place(at), opacity: 0 }], 250);
  /* Draws a box from its top left corner to its bottom right one, with the pointer on the corner */
  const drag = async (box, ms = 500) => {
    await go(box.x, box.y, 420);
    Object.assign(mark.style, { left: box.x + "px", top: box.y + "px" });
    play(mark, [{ width: 0, height: 0, opacity: 1 }, { width: box.w + "px", height: box.h + "px", opacity: 1 }], ms, { easing: both });
    await go(box.x + box.w, box.y + box.h, ms);
  };
  const letGo = el => play(el, { opacity: 0 }, 250);

  /* ---- The prompt ---- */
  const type = async text => {
    prompt.classList.remove("busy");
    say.textContent = "";
    await hold(120);
    for (const letter of text) {
      say.textContent += letter;
      await hold(letter === "." ? 90 : 14 + Math.random() * 18);
    }
    send.classList.add("on");
    await hold(200);
    press();
  };
  const press = () => {
    play(send, [{ transform: "scale(.86)" }, { transform: "none" }], 260);
    send.classList.remove("on");
  };
  const work = text => { prompt.classList.add("busy"); reply.textContent = text; };
  const answer = text => { prompt.classList.remove("busy"); reply.textContent = text; };

  /* ---- The photo being generated: a drop of liquid colour blooms, unfurls to the picture's shape, then melts away
     from the lower right outwards while the picture under it comes into focus. The colours are the ones in the silk.
     The shader only paints the colour, on a see-through canvas over the real photo. It never reads the photo's pixels, so it
     also works on a page opened from disk. Without WebGL the photo just comes into focus. ---- */
  const AROUND = 72;   /* room for the glow outside the photo */
  const liquid = `precision highp float;
    uniform vec2 size, box; uniform float dpr, time, born, grow, melt, sheen;
    void main() {
      vec2 p = gl_FragCoord.xy / dpr - size * .5;
      p.y = -p.y;

      /* The shape: a drop that becomes the picture's rectangle. d is the distance to its edge, negative inside */
      float drop = 46. * born;
      vec2 half_ = mix(vec2(drop), box * .5, grow);
      float round_ = mix(drop, 0., smoothstep(.5, 1., grow));
      vec2 e = abs(p) - half_ + round_;
      float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - round_;
      float a = atan(p.y, p.x);
      d += (sin(a * 3. + time * 2.1) + sin(a * 2. - time * 1.6) * 1.6) * 1.5 * born * (1. - grow);

      /* The colour: a few slow waves, each bending the next */
      vec2 q = p / box.x * mix(2.6, 1.25, grow) + vec2(.9, -.4);   /* finer while it is small, so the drop has all the colours */
      for (float i = 1.; i < 6.; i++)
        q += .55 / i * sin(i * 1.3 * q.yx + time * vec2(.62, .5) + i * vec2(1.3, 2.4));
      vec3 c = mix(vec3(.25, .72, .96), vec3(.62, .45, .97), .5 + .5 * sin(q.x * 1.6));
      c = mix(c, vec3(1., .62, .80), smoothstep(.25, .95, .5 + .5 * sin(q.y * 1.7 + 1.)));
      c = mix(c, vec3(1., .60, .40), smoothstep(.55, .95, .5 + .5 * sin((q.x + q.y) * 1.35 + 2.)));
      c = mix(c, vec3(1.), pow(.5 + .5 * sin(q.x * 1.9 - q.y * 1.5 + .6), 5.) * .55);

      vec3 around = c;

      /* Melting: from the lower right outwards, along the same waves, with light on the edge of what is left */
      float far = length((p - box * vec2(.144, .22)) / box.y) + .07 * sin(q.x * 1.8) + .06 * sin(q.y * 2.3);
      float front = melt * 1.35 - .2;
      float left = smoothstep(front - .16, front + .2, far);
      float inside = smoothstep(.7, -.7, d);
      c = mix(c, vec3(1.), left * (1. - left) * 1.5);
      c = mix(c, vec3(1.), smoothstep(-26., 0., d) * .38 * (1. - .85 * grow));

      /* One pass of light over the finished picture */
      float band = (p.x + p.y * .45) / box.x - mix(-1.3, 1.3, sheen);
      float shine = exp(-band * band * 26.) * .42 * step(.001, sheen);

      float cover = inside * max(left, shine);
      c = mix(vec3(1.), c, inside * left / max(cover, .001));
      float glow = (exp(-max(d, 0.) / 17.) * .6) * (1. - inside) * smoothstep(${AROUND}., 16., d) * born * (1. - smoothstep(.35, 1., melt));
      vec3 rgb = c * cover + around * glow;
      float alpha = cover + glow;
      rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 128. * alpha;   /* keeps the gradients from banding */
      gl_FragColor = vec4(min(rgb, alpha), alpha);
    }`;

  /* A canvas for the liquid. Compiling takes up to half a second, which the browser does in the background as long as nobody
     asks for the result, so this is called well before the canvas is needed, and only brushUp waits for it. */
  let brush;
  const fit = canvas => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round((photo.clientWidth + AROUND * 2) * dpr), h = Math.round((photo.clientHeight + AROUND * 2) * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    return dpr;
  };
  const prepare = () => {
    if (brush && !brush.gl.isContextLost()) return;   /* kept for the next showing */
    brush = null;
    const canvas = document.createElement("canvas");
    fit(canvas);   /* before there is a context: resizing one that is in use stalls the page */
    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return;
    canvas.className = "liquid";
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }"], [gl.FRAGMENT_SHADER, liquid]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "at");
    gl.linkProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   /* one triangle, larger than the canvas */
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    brush = { canvas, gl, program };
  };
  /* Sizes it to the photo and its glow. Gives a function that paints it, or nothing if the browser can't. */
  const brushUp = () => {
    prepare();
    if (!brush || !brush.gl.getProgramParameter(brush.program, brush.gl.LINK_STATUS)) return;
    const { canvas, gl, program } = brush, w = photo.clientWidth, h = photo.clientHeight, dpr = fit(canvas);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    const uniform = name => gl.getUniformLocation(program, name);
    gl.uniform2f(uniform("size"), w + AROUND * 2, h + AROUND * 2);
    gl.uniform2f(uniform("box"), w, h);
    gl.uniform1f(uniform("dpr"), dpr);
    const names = ["time", "born", "grow", "melt", "sheen"], places = names.map(uniform);
    return values => {
      names.forEach((name, i) => gl.uniform1f(places[i], values[name]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };

  let clear = () => {};   /* takes away whatever the generation has put on the page */
  const generate = mine => new Promise(done => {
    const paint = brushUp(), haze = img.cloneNode();
    const FULL = paint ? 1900 : 0, END = FULL + 2900;   /* when the colour has the photo's shape, and when all is done */
    haze.className = "haze";
    haze.alt = "";
    frame.append(haze);
    if (paint) pick.before(brush.canvas);
    clear = () => { haze.remove(); brush?.canvas.remove(); };

    if (paint) play(frame, { opacity: [0, 0] }, FULL, { fill: "none" });   /* nothing to see until it is covered */
    else play(frame, { opacity: [0, 1] }, 900);
    play(haze, { "--clear": ["-45%", "125%"] }, 2200, { delay: FULL + 450, easing: "cubic-bezier(.45,0,.3,1)" });
    play(img, { transform: ["scale(1.1)", "none"] }, 2600, { delay: FULL, fill: "backwards" });

    const part = (now, from, to) => Math.min(1, Math.max(0, (now - from) / (to - from)));
    const smooth = x => x * x * x * (x * (x * 6 - 15) + 10);
    const spring = x => 1 - Math.exp(-6 * x) * Math.cos(7 * x) * (1 - x);
    const start = performance.now();
    const step = () => {
      if (mine !== showing) return done();
      const now = performance.now() - start;
      paint?.({
        time: now / 1000 + 2,
        born: spring(part(now, 0, 900)),
        grow: smooth(part(now, 750, FULL)),
        melt: smooth(part(now, FULL, FULL + 2150)),
        sheen: part(now, FULL + 1550, END)
      });
      if (now < END) return requestAnimationFrame(step);
      clear();
      done();
    };
    step();
  });

  /* Change the layout, then slide each element from where it was to where it is now */
  const rearrange = (els, change, ms, step) => {
    const before = els.map(spot);
    change();
    els.forEach((el, i) => {
      const now = spot(el);
      play(el, [{ transform: `translate(${before[i].x - now.x}px,${before[i].y - now.y}px)` }, { transform: "none" }], ms, { easing: both, delay: i * step, fill: "backwards" });
    });
  };

  /* ---- The showing ---- */
  const calm = () => {
    about.getAnimations({ subtree: true }).forEach(a => a.animationName || a.cancel());   /* all but the ones in style.css */
    about.querySelectorAll(".writing").forEach(el => el.classList.remove("writing"));
  };
  const blank = () => {
    calm();
    about.dataset.look = "blank";
    title.classList.add("old");
  };
  const setUp = () => {
    about.style.minHeight = about.offsetHeight + "px";   /* the page below must not move while layouts change */
    about.classList.add("live");
    say.textContent = reply.textContent = "";
    prompt.classList.remove("busy");
    send.classList.remove("on");
  };
  const finish = () => {
    showing++;
    const focused = desk.contains(document.activeElement);
    clear();
    desk.remove();
    calm();
    delete about.dataset.look;
    title.classList.remove("old");
    about.classList.remove("live");
    about.style.minHeight = "";
    play(again, { opacity: [0, 1] }, 600, { fill: "none" });
    if (focused) again.focus({ preventScroll: true });   /* Skip is gone, so its focus moves on to the replay button */
  };

  const show = async replay => {
    const mine = ++showing;
    hold = ms => new Promise((ok, no) => setTimeout(() => mine === showing ? ok() : no(STOP), ms));
    try {
      about.append(desk);
      play(prompt, [{ opacity: 0, transform: "translateY(36px) scale(.94)" }, { opacity: 1, transform: "none" }], 800);
      prepare();
      if (replay) {
        /* What is there drifts off (no blur here: it stalls the page) */
        skip.focus({ preventScroll: true });
        if (about.getBoundingClientRect().top < 0) about.scrollIntoView({ behavior: "smooth" });
        [title, photo, bio].forEach((el, i) => play(el, { opacity: 0, transform: "translateY(-14px) scale(.985)" }, 560, { delay: i * 70, easing: "ease-in-out" }));
        await hold(720);
        blank();
      } else await hold(450);

      /* 1. The first draft */
      await type(script.draft[0]);
      work(script.draft[1]);
      await Promise.race([img.decode().catch(() => {}), hold(3000)]);
      await hold(0);
      about.dataset.look = "draft";
      write([...oldWords, ...bio.querySelectorAll("p:not(.links)")], { delay: img.naturalWidth ? 2500 : 0 });   /* starts while the picture is still coming into focus */
      await Promise.all([img.naturalWidth && generate(mine), hold(img.naturalWidth ? 4400 : 1900)]);
      await hold(0);
      answer(script.draft[2]);
      await hold(600);

      /* 2. The headline. The box goes around both lines of the AI's own one. */
      const room = about.clientWidth, around = (els, by) => {
        const all = els.map(spot), x = Math.max(6, Math.min(...all.map(s => s.x)) - by), y = Math.min(...all.map(s => s.y)) - by;
        return { x, y, w: Math.min(Math.max(...all.map(s => s.x + s.w)) + by, room - 12) - x, h: Math.max(...all.map(s => s.y + s.h)) + by - y };
      };
      const text = spot(bio);
      arrive({ x: room * .6, y: text.y + text.h });
      oldWords.forEach(w => { w.style.width = "fit-content"; });
      await drag(around(oldWords, 8));
      await type(script.words[0]);
      work(script.words[1]);
      letGo(mark);
      oldWords.forEach((w, i) => play(w, { opacity: 0, transform: "translateY(-40%)" }, 380, { delay: i * 60, easing: both }));
      await hold(460);
      title.classList.remove("old");
      write(words);
      await hold(1500);
      answer(script.words[2]);
      await hold(450);

      /* 3. This, over there. The target is the picture's own place in the finished layout. */
      delete about.dataset.look;
      const target = spot(photo);
      about.dataset.look = "draft";
      const p = spot(photo);
      await go(p.x + p.w * .6, p.y + p.h * .55, 480);
      play(pick, { opacity: [0, 1] }, 150);
      await hold(200);
      await drag(target);
      await type(script.place[0]);
      work(script.place[1]);
      leave();
      const old = play(bio, { opacity: 0 }, 250);
      await hold(250);
      rearrange([photo, ...lines], () => { delete about.dataset.look; }, 1100, 60);
      await hold(850);
      letGo(mark);
      old.cancel();
      enter(bio.children, 110);
      await hold(350);
      letGo(pick);
      answer(script.place[2]);
      await hold(250);

      /* 4. Motion: lines rise, the picture opens upwards */
      await type(script.motion[0]);
      work(script.motion[1]);
      play(frame, { clipPath: ["inset(0)", "inset(0 0 100%)"] }, 450, { easing: both });
      words.forEach((w, i) => play(w, { transform: ["none", "translateY(-120%)"] }, 400, { delay: i * 60, easing: both }));
      [...bio.children].forEach(b => play(b, { opacity: 0 }, 300));
      await hold(500);
      play(frame, { clipPath: ["inset(100% 0 0)", "inset(0)"] }, 1300);
      words.forEach((w, i) => play(w, { transform: ["translateY(110%) rotate(4deg)", "none"] }, 1300, { delay: i * 140 }));
      [...bio.children].forEach((b, i) => play(b, [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }], 1000, { delay: 350 + i * 140 }));
      await hold(1150);
      answer(script.motion[2]);
      await hold(150);
      await type(script.done);
      await hold(700);
      play(prompt, { opacity: 0, transform: "translateY(24px) scale(.96)" }, 420, { easing: both });
      play(again, { opacity: [0, 0] }, 420);   /* not before finish() fades it in */
      about.classList.remove("live");
      await hold(420);
      finish();
    } catch (e) {
      if (e === STOP) return;
      finish();   /* whatever went wrong, the visitor gets the section */
      throw e;
    }
  };

  /* Remembers, in this browser, that the visitor has had their showing. Where storage is blocked, it plays on every visit. */
  const KEY = "hero-seen";
  const seen = () => { try { return localStorage.getItem(KEY) !== null; } catch { return false; } };
  const remember = () => { try { localStorage.setItem(KEY, "1"); } catch { /* storage is blocked */ } };

  if (!seen()) {   /* otherwise the finished section just stays, with the replay button */
    setUp();
    blank();
    if (window.requestIdleCallback) requestIdleCallback(prepare); else setTimeout(prepare, 1000);
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      if (!about.classList.contains("live")) return;
      remember();
      show();
    }, { rootMargin: "0px 0px -40%" });
    watch.observe(about);
  }

  skip.addEventListener("click", finish);
  again.addEventListener("click", () => { setUp(); show(true); });

  /* The pointer and its boxes are measured for one width. If that changes halfway, go straight to the result.
     (Height alone changes all the time on phones, as the address bar comes and goes.) */
  let width = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === width) return;
    width = innerWidth;
    if (!about.classList.contains("live")) return;
    if (showing) finish();
    else { finish(); showing = 0; setUp(); blank(); }   /* not started yet: just measure again */
  });
});
