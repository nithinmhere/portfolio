"use strict";

/* ═════════════════════════════ The 3D stage ═════════════════════════════
   Draws the body with its marks and turns pointer input into places on the skin. It knows nothing about patients:
   app.js tells it what to show, and it calls back when a place is picked, a pin is chosen or a pin is moved.

   Marks are painted by the body's own shader, so they follow every curve and are part of the skin, not stickers on it. */

const Stage = (() => {
  const S = Surface, MAX = 16, DRAW = { solid: 0, stripes: 1, cross: 2, rings: 3, dots: 4, lines: 5 };
  const VIEWS = { front: 0, back: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };   // the camera's angle around the body
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const HEAD = `
    varying vec3 vSkin; varying vec3 vOut; varying float vLimb; varying float vOpen;`;
  const MARKS = `
    uniform vec4 uMark[${MAX}];   // where, radius
    uniform vec3 uFace[${MAX}];   // the way the skin faces there
    uniform vec3 uTint[${MAX}];
    uniform vec4 uKind[${MAX}];   // how it is drawn, strength, selected, limb
    uniform vec4 uCore[${MAX}];   // where it is under the skin, radius
    uniform int uCount;
    uniform vec4 uHover; uniform float uHoverLimb;
    uniform float uGhost; uniform float uFlat;

    float line(float x, float width) { float w = max(fwidth(x), 1e-5) * 1.2; return 1.0 - smoothstep(width - w, width + w, abs(fract(x) - .5) * 2.0); }
    float drawn(float kind, vec2 q, float d, float r) {
      float gap = max(.0062, r * .24);
      if (kind < .5) return 1.0;
      if (kind < 1.5) return line((q.x + q.y) / gap * .8, .5);
      if (kind < 2.5) return max(line((q.x + q.y) / gap * .72, .3), line((q.x - q.y) / gap * .72, .3));
      if (kind < 3.5) return line(d / gap * .9 + .5, .5);
      if (kind < 4.5) { vec2 c = fract(q / gap * 1.05) - .5; float l = length(c), w = max(fwidth(q.x / gap), 1e-5) * 1.2; return 1.0 - smoothstep(.3 - w, .3 + w, l); }
      return line(q.y / gap * .95, .42);
    }
    bool apart(float a, float b) { return a > .5 && b > .5 && abs(a - b) > .5; }   // the other leg is close, but not the same place`;
  const PAINT = `
    vec3 look = normalize(vViewPosition), skinNormal = normalize(vNormal);
    float facing = uFlat > .5 ? abs(skinNormal.z) : clamp(dot(skinNormal, look), 0.0, 1.0);
    vec3 paper = mix(vec3(.13, .19, .25), vec3(.93, .95, .965), smoothstep(.12, .42, facing) * mix(.55, 1.0, smoothstep(.12, .6, vOpen)));
    outgoingLight = mix(outgoingLight, paper, uFlat);
    /* See-through: like glass, clear where it faces you and drawn by its edges */
    outgoingLight = mix(outgoingLight, mix(vec3(.62, .72, .8), vec3(.045, .1, .19), smoothstep(.15, .9, 1.0 - facing)), uGhost * .92);
    float shade = clamp(dot(outgoingLight, vec3(.333)) * 1.25, .45, 1.12);
    float shown = 0.0;
    vec3 rayWay = normalize(vSkin - cameraPosition);
    for (int i = 0; i < ${MAX}; i++) {
      if (i >= uCount) break;
      vec4 m = uMark[i], k = uKind[i];
      vec3 away = vSkin - m.xyz, n = uFace[i];
      float d = length(away), r = m.w;
      if (d < r * 1.15 && !apart(k.w, vLimb)) {
        float side = smoothstep(-.3, .15, dot(normalize(vOut), n));
        vec3 tx = normalize(cross(abs(n.y) < .9 ? vec3(0, 1, 0) : vec3(0, 0, 1), n)), ty = cross(n, tx);
        float ink = drawn(k.x, vec2(dot(away, tx), dot(away, ty)), d, r);
        float area = k.x < .5 ? 1.0 - smoothstep(r * .35, r, d) : 1.0 - smoothstep(r * .86, r, d);
        float deep = k.z * uGhost;
        float cover = side * area * mix(k.x < .5 ? .0 : .34, .96, ink) * k.y * (1.0 - .82 * deep);
        outgoingLight = mix(outgoingLight, uTint[i] * mix(mix(shade, 1.0, .3), 1.0, uFlat), cover);
        shown = max(shown, cover);
        float w = max(fwidth(d), 1e-6) * 1.1, edge = 1.0 - smoothstep(w, w * 2.2, abs(d - r));
        outgoingLight = mix(outgoingLight, vec3(.02, .05, .09), edge * side * k.z * .85);
        shown = max(shown, edge * side * k.z);
      }
      /* Under the skin: a glow around the sore spot, seen along the line of sight */
      if (k.z * uGhost > .001) {
        vec4 c = uCore[i];
        vec3 to = c.xyz - cameraPosition;
        float off = length(to - rayWay * dot(to, rayWay));
        float q = off / c.w, halo = exp(-q * q * .62), core = exp(-q * q * 5.0);
        float glow = min(1.0, halo * .92 + core * .3) * k.z * uGhost;
        outgoingLight = mix(outgoingLight, mix(uTint[i], vec3(1.0, .9, .74), core * .55), glow);
        shown = max(shown, glow);
      }
    }
    if (uHover.w > 0.0 && !apart(uHoverLimb, vLimb)) {
      float d = distance(vSkin, uHover.xyz), w = max(fwidth(d), 1e-6) * .9;
      float ring = 1.0 - smoothstep(w, w * 2.2, abs(d - uHover.w));
      outgoingLight = mix(outgoingLight, vec3(.05, .09, .5), max(ring * .8, (1.0 - step(uHover.w, d)) * .1));
      shown = max(shown, ring);
    }
    diffuseColor.a = mix(1.0, clamp(max(.16 + .74 * pow(1.0 - facing, 2.0), shown), 0.0, 1.0), uGhost);
    #include <opaque_fragment>`;

  function create({ host, canvas, pins, tip, tags, bodies, draws, onPlace, onSelect, onMove, onView, nameOf }) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.autoClear = false;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8f9bb0, 1.7));
    const key = new THREE.DirectionalLight(0xfff1e0, 2.3), rim = new THREE.DirectionalLight(0xd5e4ff, 1.3);
    scene.add(key, key.target, rim, rim.target);

    const uniforms = {
      uMark: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uFace: { value: Array.from({ length: MAX }, () => new THREE.Vector3()) },
      uTint: { value: Array.from({ length: MAX }, () => new THREE.Color()) }, uKind: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) },
      uCore: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uCount: { value: 0 },
      uHover: { value: new THREE.Vector4(0, 0, 0, 0) }, uHoverLimb: { value: 0 }, uGhost: { value: 0 }, uFlat: { value: 0 }
    };
    const skin = new THREE.MeshStandardMaterial({ color: 0xe9ddcd, roughness: .78, vertexColors: true, transparent: true });
    skin.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float limb; attribute float open;" + HEAD)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkin = position; vOut = normal; vLimb = limb; vOpen = open;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>" + HEAD + MARKS).replace("#include <opaque_fragment>", PAINT);
    };
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), skin);
    /* Drawn first, into the depth buffer only: a see-through body then shows its nearest skin and nothing behind it */
    const veil = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }));
    mesh.renderOrder = 2; veil.renderOrder = 1; veil.visible = false;
    scene.add(veil, mesh);

    const limbOf = part => /^(shoulder|upperarm|forearm|hand|thumb|index|middle|ring|little)\.(L|R)/.test(part) ? (part.endsWith("L") ? 1 : 2) : /^(thigh|shin|foot|bigtoe|toes)\./.test(part) ? (part.endsWith("L") ? 3 : 4) : 0;
    const geometries = {};
    for (const sex in bodies) {
      const b = bodies[sex], g = geometries[sex] = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(b.position, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(b.normal, 3));
      g.setAttribute("limb", new THREE.BufferAttribute(Float32Array.from(b.partOf, p => limbOf(b.parts[p])), 1));
      g.setAttribute("open", new THREE.BufferAttribute(Float32Array.from(b.open, o => o / 255), 1));
      const colors = new Float32Array(b.count * 3);   // folds are darker and a little warmer
      b.open.forEach((o, i) => { const k = o / 255; colors.set([.36 + .64 * k, .3 + .7 * k, .27 + .73 * k], i * 3); });
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      g.setIndex(new THREE.BufferAttribute(b.triangles, 1));
      g.computeBoundingSphere();
    }

    /* Soft shadow on the floor */
    const blot = document.createElement("canvas");
    blot.width = blot.height = 128;
    const ink = blot.getContext("2d"), fade = ink.createRadialGradient(64, 64, 4, 64, 64, 64);
    fade.addColorStop(0, "rgba(38,54,72,.42)"); fade.addColorStop(.5, "rgba(38,54,72,.16)"); fade.addColorStop(1, "rgba(38,54,72,0)");
    ink.fillStyle = fade; ink.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(.62, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blot), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.scale.y = .62; shadow.position.y = -.002;
    scene.add(shadow);

    /* The trail from a mark to where it spreads */
    const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial(), 420);
    beads.frustumCulled = false; beads.count = 0;
    scene.add(beads);

    const camera = new THREE.PerspectiveCamera(24, 1, .05, 30), sheet = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10);
    const controls = new THREE.OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: !still.matches, dampingFactor: .12, enablePan: false, minDistance: .55, maxDistance: 7, minPolarAngle: .5, maxPolarAngle: 2.2, zoomToCursor: true, rotateSpeed: .75, zoomSpeed: 1.1 });

    let sex = Object.keys(bodies)[0], body = bodies[sex], marks = [], selected = null, editable = false, flat = false;
    let width = 1, height = 1, inset = { top: 0, bottom: 0 }, dirty = true, flight = null, ghostTo = 0, viewName = "", homeDistance = 4;

    /* ───────────── Camera ───────────── */

    function home() {
      const tall = body.height * 1.06, wide = Math.max(.86, body.height * .5), half = Math.tan(camera.fov * Math.PI / 360);
      const room = Math.max(120, height - inset.top - inset.bottom);
      homeDistance = Math.max(tall / 2 / half * (height / room), wide / 2 / half / camera.aspect) + .12;
      const unit = 2 * homeDistance * half / height;   // metres per pixel
      return { target: new THREE.Vector3(0, body.height / 2 + (inset.top - inset.bottom) / 2 * unit, 0), distance: homeDistance };
    }
    const angles = () => {
      const o = camera.position.clone().sub(controls.target), r = o.length();
      return { r, theta: Math.atan2(o.x, o.z), phi: Math.acos(o.y / r) };
    };
    const standing = (t, r, theta, phi) => [t.x + r * Math.sin(phi) * Math.sin(theta), t.y + r * Math.cos(phi), t.z + r * Math.sin(phi) * Math.cos(theta)];
    function place(target, r, theta, phi) {
      controls.target.copy(target);
      camera.position.set(...standing(target, r, theta, phi));
      camera.lookAt(target);
      dirty = true;
    }
    function fly(target, r, theta, phi = 1.53, quick = false) {
      if (quick || still.matches || document.hidden) { flight = null; place(target, r, theta, phi); return; }
      const from = { ...angles(), target: controls.target.clone() };
      let turn = (theta - from.theta) % (2 * Math.PI);
      if (turn > Math.PI) turn -= 2 * Math.PI; else if (turn < -Math.PI) turn += 2 * Math.PI;
      flight = { from, target, r, turn, phi, start: performance.now(), time: 700 + 260 * Math.abs(turn) };
    }
    /* "turn" stands a little to the side, where a body looks most like a body */
    function view(name, { quick, turn = 0 } = {}) {
      if (flat) return;
      const h = home();
      fly(h.target, h.distance, VIEWS[name] + turn, 1.53, quick);
    }
    /* Turn to a place and come closer. "wide" is how many metres of body stay in view; hands, feet and the head need fewer. */
    function focus(ref, { wide = .85, quick } = {}) {
      if (flat || !ref) return;
      const p = body.at(ref), n = p.normal, level = Math.hypot(n[0], n[2]);
      if (/^(hand|thumb|index|middle|ring|little|foot|bigtoe|toes|head)/.test(p.part)) wide *= .7;
      const half = Math.tan(camera.fov * Math.PI / 360);
      const r = Math.max(controls.minDistance, Math.min(homeDistance, wide / 2 / half / Math.min(1, camera.aspect)));
      const unit = 2 * r * half / height;
      const seen = unit * height, y = clamp(p.point[1], seen * .3, body.height - seen * .3);   // no empty room above the head or under the feet
      const target = new THREE.Vector3(p.point[0] * .85, y + (inset.top - inset.bottom) / 2 * unit, p.point[2] * .5);
      const phi = Math.PI / 2 - Math.max(-.35, Math.min(.6, n[1] * .6));
      /* Straight on if nothing is in the way (a hand can hide the other wrist), or else the nearest angle that sees it */
      const straight = level > .3 ? Math.atan2(n[0], n[2]) : n[2] < -.05 ? Math.PI : angles().theta;
      const sees = a => {
        const eye = standing(target, r, a, phi), to = S.sub(p.point, eye), first = body.hit(eye, to);
        return first && first.distance > Math.hypot(...to) - .012;
      };
      /* and a little further on, so the mark isn't right behind an edge */
      const turns = [0, .2, -.2, .4, -.4, .6, -.6, .8, -.8, 1, -1, 1.2, -1.2, 1.4, -1.4];
      const clear = turns.find(t => sees(straight + t) && sees(straight + t - .08) && sees(straight + t + .08)) ?? turns.find(t => sees(straight + t)) ?? 0;
      fly(target, r, straight + clear, phi, quick);
    }
    function zoom(factor) {
      if (flat) return;
      const a = angles();
      fly(controls.target.clone(), Math.max(controls.minDistance, Math.min(controls.maxDistance, a.r * factor)), a.theta, a.phi);
    }
    controls.addEventListener("start", () => { flight = null; canvas.classList.add("turning"); });
    controls.addEventListener("end", () => canvas.classList.remove("turning"));
    controls.addEventListener("change", () => {
      const t = controls.target, x = clamp(t.x, -.42, .42), y = clamp(t.y, -.1, body.height + .1), z = clamp(t.z, -.25, .3);
      if (x !== t.x || y !== t.y || z !== t.z) { const by = new THREE.Vector3(x - t.x, y - t.y, z - t.z); t.add(by); camera.position.add(by); }
      dirty = true;
    });
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    /* ───────────── From the screen to the skin ───────────── */

    /* The flat chart shows the front on the left half and the back on the right half */
    function sheetFor(back, w, h, pad = 0) {
      const room = Math.max(120, h - inset.top - inset.bottom), tall = Math.max(body.height * 1.06 * h / room, body.height * .56 * h / w), wide = tall * w / h;
      const y = body.height / 2 + (inset.top - inset.bottom) / 2 * (tall / h) * (pad ? 0 : 1);
      Object.assign(sheet, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2 });
      sheet.position.set(0, y, back ? -4 : 4);
      sheet.rotation.set(0, back ? Math.PI : 0, 0);
      sheet.updateProjectionMatrix(); sheet.updateMatrixWorld(true);
      return sheet;
    }
    const aim = new THREE.Vector3(), start = new THREE.Vector3();
    function pick(clientX, clientY) {
      const box = canvas.getBoundingClientRect();
      let x = clientX - box.left, y = clientY - box.top;
      if (x < 0 || y < 0 || x > width || y > height) return null;
      if (flat) {
        const half = width / 2, back = x > half, cam = sheetFor(back, half, height);
        start.set((back ? x - half : x) / half * 2 - 1, 1 - y / height * 2, -1).unproject(cam);
        return body.hit(start.toArray(), [0, 0, back ? 1 : -1]);
      }
      aim.set(x / width * 2 - 1, 1 - y / height * 2, .5).unproject(camera).sub(camera.position);
      return body.hit(camera.position.toArray(), aim.toArray());
    }
    /* Where a place is on the screen, and whether the body hides it */
    const spot = new THREE.Vector3();
    function project(p) {
      spot.fromArray(S.add(p.point, p.normal, .004));
      if (flat) {
        const back = p.normal[2] < 0, half = width / 2;
        spot.project(sheetFor(back, half, height));
        return { x: (spot.x + 1) / 2 * half + (back ? half : 0), y: (1 - spot.y) / 2 * height, hidden: false };
      }
      const eye = camera.position.toArray(), to = S.sub(spot.toArray(), eye), first = body.hit(eye, to);
      const hidden = !!first && first.distance < Math.hypot(...to) - .012;
      spot.project(camera);
      return { x: (spot.x + 1) / 2 * width, y: (1 - spot.y) / 2 * height, hidden };
    }

    /* ───────────── What is shown ───────────── */

    const trails = new Map(), matrix = new THREE.Matrix4(), tint = new THREE.Color();
    const trail = m => {
      const name = sex + JSON.stringify([m.at, m.spread]);
      if (!trails.has(name)) { if (trails.size > 60) trails.clear(); trails.set(name, body.path(m.at, m.spread)); }
      return trails.get(name);
    };
    function paint() {
      let n = 0, b = 0;
      const put = (ref, size, color, draw, strength, chosen, depth) => {
        if (n >= MAX) return;
        const p = body.at(ref);
        uniforms.uMark.value[n].set(...p.point, size);
        uniforms.uFace.value[n].set(...p.normal);
        uniforms.uTint.value[n].set(color);
        uniforms.uKind.value[n].set(DRAW[draw] ?? 0, strength, chosen ? 1 : 0, limbOf(p.part));
        const under = chosen ? Math.min(depth === "deep" ? .062 : .032, body.thickness(ref) * .48) : .01;
        uniforms.uCore.value[n].set(...S.add(p.point, p.normal, -under), Math.max(.024, size * 1.05));
        n++;
      };
      const list = [...marks].sort((x, y) => (x.id === selected) - (y.id === selected));   // the chosen one is painted last, on top
      for (const m of list) {
        const color = Logic.color(m.level), chosen = m.id === selected;
        if (m.spread) {
          put(m.spread, Math.max(.022, m.size * .7), color, "solid", .6, false);
          const way = trail(m), from = m.size * .9;
          way.forEach((p, i) => {
            if (b >= 420 || S.distance(p.point, way[0].point) < from) return;
            const r = .0058 - .0016 * i / way.length, at = S.add(p.point, p.normal, r * .5);
            matrix.makeScale(r, r, r).setPosition(...at);
            beads.setMatrixAt(b, matrix); beads.setColorAt(b, tint.set(color)); b++;
          });
        }
        put(m.at, m.size, color, draws(m), m.level === 0 ? .45 : 1, chosen, m.depth);
      }
      uniforms.uCount.value = n;
      beads.count = b; beads.instanceMatrix.needsUpdate = true;
      if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
      const chosen = marks.find(m => m.id === selected);
      ghostTo = !flat && chosen && Logic.inside(chosen) ? 1 : 0;
      dirty = true;
    }

    /* Pins are real buttons, so they work with a keyboard and a screen reader */
    const buttons = new Map();
    function syncPins() {
      const keep = new Set(marks.map(m => m.id));
      buttons.forEach((el, id) => { if (!keep.has(id)) { el.remove(); buttons.delete(id); } });
      marks.forEach((m, i) => {
        let el = buttons.get(m.id);
        if (!el) {
          el = document.createElement("button");
          el.type = "button"; el.dataset.id = m.id;
          el.append(document.createElement("i"), document.createElement("span"));
          buttons.set(m.id, el); pins.append(el);
          grab(el, m.id);
        }
        el.className = `pin lv-${m.level ?? "x"}${m.id === selected ? " on" : ""}`;
        el.lastChild.textContent = i + 1;
        el.setAttribute("aria-pressed", m.id === selected);
        el.setAttribute("aria-label", `Mark ${i + 1}: ${m.name}, ${m.level == null ? "not rated yet" : m.level + " of 10"}`);
      });
    }
    /* A pin stands beside its mark, away from the middle of the body, with a line to it: what is painted stays visible */
    const offsets = new Map();
    function movePins() {
      marks.forEach(m => {
        const el = buttons.get(m.id), spotted = body.at(m.at), p = project(spotted);
        const middle = flat ? (spotted.normal[2] < 0 ? .75 : .25) * width : (() => { spot.set(0, spotted.point[1], 0).project(camera); return (spot.x + 1) / 2 * width; })();
        const scale = flat ? height / (sheet.top - sheet.bottom) : height / 2 / Math.tan(camera.fov * Math.PI / 360) / S.distance(camera.position.toArray(), spotted.point);
        const far = m.size * scale + 24, way = p.x < middle - 1 ? -1 : 1, dx = way * far * .9, dy = -far * .43;
        offsets.set(m.id, [dx, dy]);
        el.style.transform = `translate(${(p.x + dx).toFixed(1)}px, ${(p.y + dy).toFixed(1)}px)`;
        el.firstChild.style.width = far.toFixed(1) + "px";
        el.firstChild.style.transform = `rotate(${Math.atan2(-dy, -dx).toFixed(3)}rad)`;
        el.classList.toggle("behind", p.hidden);
        el.hidden = p.x < -20 || p.y < -20 || p.x > width + 20 || p.y > height + 20;
      });
      /* Left and right: always the patient's, at the edge when zoomed in */
      const at = (el, x, on, y) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.style.opacity = on; };
      if (flat) {
        const reach = Math.max(60, body.height * .155 * height / (sheetFor(false, width / 2, height).top - sheet.bottom)), y = inset.top + (height - inset.top - inset.bottom) * .1;
        at(tags.right, width / 4 - reach, 1, y); at(tags.left, width / 4 + reach, 1, y);
        at(tags.left2, width * .75 - reach, 1, y); at(tags.right2, width * .75 + reach, 1, y);
        return;
      }
      tags.left2.style.opacity = tags.right2.style.opacity = 0;
      const cos = Math.cos(angles().theta), show = Math.max(0, Math.min(1, (Math.abs(cos) - .3) * 3));
      for (const [el, x] of [[tags.left, 1], [tags.right, -1]]) {
        spot.set(x * body.height * .285, body.height * .69, 0).project(camera);
        const px = (spot.x + 1) / 2 * width, py = (1 - spot.y) / 2 * height;
        const close = Math.max(0, Math.min(1, (.95 - angles().r / homeDistance) * 4)), edge = x * cos > 0 ? width - 48 : 48;   // zoomed in: at the edges, off the body
        at(el, Math.max(48, Math.min(width - 48, px + (edge - px) * close)), show, py + (height * .42 - py) * close);
      }
    }

    function grab(el, id) {
      let from = null, moved = false, place = null, held = [0, 0];
      el.addEventListener("pointerdown", e => { if (e.button) return; from = [e.clientX, e.clientY]; held = offsets.get(id); moved = false; el.setPointerCapture(e.pointerId); });
      el.addEventListener("pointermove", e => {
        if (!from || !editable) return;
        if (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6) return;
        moved = true; el.classList.add("moving");
        place = pick(e.clientX - held[0], e.clientY - held[1]);   // the pin is beside the mark: a finger never covers the place
        const m = marks.find(m => m.id === id);
        if (place && m) { m.at = place.ref; paint(); label(e, place); }
      });
      const drop = e => {
        if (!from) return;
        from = null; el.classList.remove("moving"); tip.hidden = true;
        if (moved && place && e.type !== "pointercancel") onMove(id, place.ref);
      };
      el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop);
      el.addEventListener("click", () => { if (moved) { moved = false; return; } onSelect(id); });
    }

    function label(e, place) {
      const box = host.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      tip.hidden = false; tip.textContent = nameOf(place, body);
      const flip = x > box.width - tip.offsetWidth - 40;
      tip.style.transform = `translate(${flip ? x - tip.offsetWidth - 18 : x + 18}px, ${Math.max(8, y - 34)}px)`;
    }
    const leave = () => { tip.hidden = true; if (uniforms.uHover.value.w) { uniforms.uHover.value.w = 0; dirty = true; } canvas.classList.remove("over"); };

    let down = null, waiting = null, last = null, fingers = 0;
    canvas.addEventListener("pointerdown", e => { fingers++; down = fingers === 1 && !e.button ? [e.clientX, e.clientY] : null; leave(); });
    canvas.addEventListener("pointermove", e => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) down = null;
      if (e.pointerType !== "mouse" || e.buttons || !editable) return;
      last = e;
      waiting ??= requestAnimationFrame(() => {
        waiting = null;
        if (flight) return;
        const p = pick(last.clientX, last.clientY);
        if (!p) return leave();
        uniforms.uHover.value.set(...p.point, .02); uniforms.uHoverLimb.value = limbOf(p.part);
        canvas.classList.add("over"); label(last, p); dirty = true;
      });
    });
    canvas.addEventListener("pointerleave", () => { cancelAnimationFrame(waiting); waiting = null; leave(); });
    const up = e => {
      fingers = Math.max(0, fingers - 1);
      if (!down || e.type === "pointercancel") { down = null; return; }
      down = null;
      const p = pick(e.clientX, e.clientY);
      if (p && editable) { leave(); onPlace(p.ref); } else if (!p) onSelect(null);
    };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);

    /* ───────────── Drawing ───────────── */

    function draw() {
      renderer.setScissorTest(false); renderer.setViewport(0, 0, width, height);
      renderer.clear();
      if (flat) {
        const half = Math.floor(width / 2);
        renderer.setScissorTest(true);
        for (const back of [false, true]) {
          renderer.setViewport(back ? half : 0, 0, half, height); renderer.setScissor(back ? half : 0, 0, half, height);
          renderer.render(scene, sheetFor(back, half, height));
        }
        return;
      }
      const a = angles();   // the light comes with the viewer, so the side you look at is never dark
      key.position.set(Math.sin(a.theta - .75) * 3, 3.1, Math.cos(a.theta - .75) * 3);
      rim.position.set(Math.sin(a.theta + 2.4) * 3, 1.8, Math.cos(a.theta + 2.4) * 3);
      renderer.render(scene, camera);
    }
    let clock = performance.now();
    function tick(now) {
      requestAnimationFrame(tick);
      const step = Math.min(50, now - clock); clock = now;
      if (flight) {
        const t = Math.min(1, (now - flight.start) / flight.time), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, f = flight.from;
        place(f.target.clone().lerp(flight.target, e), f.r + (flight.r - f.r) * e, f.theta + flight.turn * e, f.phi + (flight.phi - f.phi) * e);
        if (t === 1) flight = null;
      } else if (!flat) controls.update();
      const g = uniforms.uGhost;
      if (g.value !== ghostTo) {
        g.value = still.matches || Math.abs(ghostTo - g.value) < .01 ? ghostTo : g.value + (ghostTo - g.value) * Math.min(1, step / 130);
        veil.visible = g.value > 0; dirty = true;
      }
      if (!dirty) return;
      dirty = false;
      draw(); movePins();
      const a = angles().theta;
      const name = flat ? "" : Object.keys(VIEWS).find(v => Math.abs(Math.atan2(Math.sin(a - VIEWS[v]), Math.cos(a - VIEWS[v]))) < .3) || "";
      if (name !== viewName) onView(viewName = name);
    }

    function resize() {
      const box = host.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const first = width === 1, near = angles().r / homeDistance;
      width = Math.round(box.width); height = Math.round(box.height);
      renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(width, height, false);
      camera.aspect = width / height; camera.updateProjectionMatrix();
      const h = home();
      if (first) place(h.target, h.distance, .32, 1.53);
      else if (near > .93 && !flight) { place(h.target, h.distance, angles().theta, angles().phi); }
      dirty = true;
      draw(); movePins();   // in the same frame as the new size, so the canvas never flashes empty
    }
    new ResizeObserver(resize).observe(host);

    /* ───────────── Pictures for the printed summary and the body choice ───────────── */

    function snapshot({ of = sex, back = false, w = 420, h = 760, list = [], solid = false } = {}) {
      const kept = { sex, marks, selected, flat, inset, ghost: uniforms.uGhost.value, hover: uniforms.uHover.value.w, veil: veil.visible, ratio: renderer.getPixelRatio() };
      sex = of; body = bodies[of]; mesh.geometry = veil.geometry = geometries[of];
      marks = list; selected = null; flat = !solid; inset = { top: 0, bottom: 0 };
      uniforms.uFlat.value = solid ? 0 : 1; uniforms.uHover.value.w = 0; shadow.visible = false; paint(); uniforms.uGhost.value = 0; veil.visible = false;
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.clear();
      if (solid) { key.position.set(-2, 3, 2.4); rim.position.set(2, 1.8, -2); }
      const cam = sheetFor(back, w, h, 1);
      renderer.render(scene, cam);
      const out = document.createElement("canvas");
      out.width = w; out.height = h;
      const c = out.getContext("2d");
      c.drawImage(canvas, 0, 0);
      c.font = `700 ${Math.round(w / 21)}px "Atkinson Hyperlegible Next", sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      list.forEach((m, i) => {
        const p = body.at(m.at);
        if (p.normal[2] < 0 !== back) return;
        spot.fromArray(p.point).project(cam);
        const x = (spot.x + 1) / 2 * w, y = (1 - spot.y) / 2 * h, r = w / 26, side = p.point[0] * (back ? -1 : 1) > 0 ? 1 : -1;
        const far = Math.max(r * 2.2, m.size / (sheet.right * 2) * w + r * 1.3);
        c.beginPath(); c.arc(x + side * far, y, r, 0, 7); c.fillStyle = Logic.INK; c.fill();
        c.fillStyle = "#fff"; c.fillText(i + 1, x + side * far, y + 1);
      });
      ({ sex, marks, selected, flat, inset } = kept);
      body = bodies[sex]; mesh.geometry = veil.geometry = geometries[sex];
      uniforms.uFlat.value = flat ? 1 : 0; uniforms.uHover.value.w = kept.hover; shadow.visible = !flat;
      paint(); uniforms.uGhost.value = kept.ghost; veil.visible = kept.veil;
      renderer.setPixelRatio(kept.ratio); renderer.setSize(width, height, false);
      draw();
      return out.toDataURL("image/png");
    }

    mesh.geometry = veil.geometry = geometries[sex];
    resize();
    requestAnimationFrame(tick);

    return {
      setBody(next) {
        if (next === sex) return;
        sex = next; body = bodies[sex]; mesh.geometry = veil.geometry = geometries[sex];
        flight = null; const h = home(); place(h.target, h.distance, .32, 1.53);
      },
      show(state) { marks = state.marks.map(m => ({ ...m })); selected = state.selected; editable = state.editable; canvas.classList.toggle("editable", editable); syncPins(); paint(); },
      setFlat(on) {
        flat = on; flight = null; controls.enabled = !on; uniforms.uFlat.value = on ? 1 : 0; shadow.visible = !on;
        host.classList.toggle("flat", on); leave(); paint(); if (on) { uniforms.uGhost.value = 0; veil.visible = false; }
      },
      /* The room taken by what lies over the stage, at the top and bottom. Measures the stage again too. */
      setInset(next) { const near = angles().r / homeDistance; inset = next; resize(); const h = home(); if (near > .93 && !flight) place(h.target, h.distance, angles().theta, angles().phi); dirty = true; },
      view, focus, zoom, snapshot, get flat() { return flat; }, get body() { return body; }, get busy() { return !!flight || uniforms.uGhost.value !== ghostTo; }
    };
  }

  return { create };
})();
