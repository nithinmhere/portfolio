"use strict";

/* ═════════════════════════════ Tab 4: Org Chart View ═════════════════════════════
   Cards are html, lines are one SVG behind them. Both sit in .world, which is moved and scaled.
   Export draws the same layout on a canvas. */

const CARD = { w: 260, h: 156 };
const ZOOM = { min: 0.2, max: 2, fitMax: 0.8 };
let chart = null; // { layout, view: { x, y, k }, selected, el, world }

function chartToolbar() {
  const hasChart = Logic.chartNodes(db, ui.chart.deptId).length > 0;
  return `<label class="sr" for="chart-dept">Department</label><select class="input" id="chart-dept">${options(db.departments, ui.chart.deptId, "All departments")}</select>`
    + (hasChart ? `<label class="sr" for="chart-format">Export format</label><select class="input" id="chart-format">
        <option value="">Select format</option>
        ${["jpeg", "pdf"].map(f => `<option value="${f}"${ui.chart.format === f ? " selected" : ""}>${f.toUpperCase()}</option>`).join("")}
        <option disabled>Report (not available yet)</option></select>
      <button type="button" class="btn primary" id="chart-export" data-act="chart-export"${ui.chart.format ? "" : " disabled"}>${icon("download")}Export chart</button>` : "");
}

const cardFacts = p => ({
  name: p.name,
  dept: `Dep: ${nameOf("departments", p.deptId)}`,
  title: `(${nameOf("titles", p.titleId)})`,
  users: Logic.assignmentsOf(db, p.id).length,
  roles: p.roles.length,
});

// Down from the parent, across in the gap below it, then down to the child, with rounded corners.
function linePoints({ from, to }) {
  const [x1, y1, x2, y2] = [from.x + CARD.w / 2, from.y + CARD.h, to.x + CARD.w / 2, to.y];
  const mid = y1 + (250 - CARD.h) / 2;
  const r = Math.min(10, Math.abs(x2 - x1) / 2);
  return { x1, y1, x2, y2, mid, r, dir: Math.sign(x2 - x1) };
}
function linePath(line) {
  const { x1, y1, x2, y2, mid, r, dir } = linePoints(line);
  return dir
    ? `M${x1} ${y1}V${mid - r}Q${x1} ${mid} ${x1 + r * dir} ${mid}H${x2 - r * dir}Q${x2} ${mid} ${x2} ${mid + r}V${y2}`
    : `M${x1} ${y1}V${y2}`;
}

function chartBody() {
  const nodes = Logic.chartNodes(db, ui.chart.deptId);
  if (!nodes.length) {
    chart = null;
    return emptyState(db.positions.length ? `No positions in ${nameOf("departments", ui.chart.deptId)}` : "No positions yet in your organization");
  }
  const layout = Logic.layoutChart(nodes);
  chart = { layout, view: null, selected: null, width: layout.width + CARD.w, height: layout.height + CARD.h };
  const cards = layout.cards.map(c => {
    const f = cardFacts(Logic.position(db, c.id));
    return `<button type="button" class="card lv${Math.min(c.level, 5)}${c.dimmed ? " dimmed" : ""}" data-act="chart-card" data-id="${c.id}" aria-haspopup="dialog" aria-expanded="false">
      <b>${esc(f.name)}</b><span>${esc(f.dept)}</span><span>${esc(f.title)}</span>
      <span class="card-chips">${f.users ? `<i class="users">${plural(f.users, "User")}</i>` : '<i class="vacant">Vacant</i>'}${f.roles ? `<i class="roles-n">${plural(f.roles, "Role")}</i>` : ""}</span>
      <span class="sr">Level ${c.level}${c.parentId ? `, reports to ${esc(nameOf("positions", c.parentId))}` : ""}</span></button>`;
  }).join("");
  return `<div class="canvas" id="canvas" role="group" aria-label="Organization chart. Drag to move, scroll to zoom.">
    <div class="world"><svg class="lines" width="${chart.width}" height="${chart.height}" aria-hidden="true">${layout.lines.map(l => `<path d="${linePath(l)}"/>`).join("")}</svg>${cards}</div>
    <div class="zoom" role="group" aria-label="Zoom">
      <button type="button" data-act="chart-in" aria-label="Zoom in" title="Zoom in">${icon("plus")}</button>
      <button type="button" data-act="chart-out" aria-label="Zoom out" title="Zoom out">${icon("minus")}</button>
      <button type="button" data-act="chart-fit" aria-label="Fit chart" title="Fit chart">${icon("fit")}</button></div>
    <svg class="minimap" viewBox="-60 -60 ${chart.width + 120} ${chart.height + 120}" aria-hidden="true">${layout.cards.map(c => `<rect class="lv${Math.min(c.level, 5)}" x="${c.x}" y="${c.y}" width="${CARD.w}" height="${CARD.h}" rx="16"/>`).join("")}<rect class="window"/></svg>
  </div>`;
}

/* ───────────── View: move and zoom ───────────── */

// Runs after chartBody() is on the page. Positions are set here because the page allows no inline styles.
function mountChart() {
  const el = $("#canvas");
  if (!el) return;
  Object.assign(chart, { el, world: $(".world", el) });
  const cards = $$(".card", el);
  chart.layout.cards.forEach((c, i) => { cards[i].style.left = `${c.x}px`; cards[i].style.top = `${c.y}px`; });
  fitChart();
  new ResizeObserver((entries, observer) => {
    if (!el.isConnected) return observer.disconnect();
    if (chart.fitted) fitChart(); else applyView();
  }).observe(el);

  el.addEventListener("wheel", event => {
    if (event.target.closest(".panel")) return;
    event.preventDefault();
    const box = el.getBoundingClientRect();
    zoomBy(Math.exp(-event.deltaY * (event.deltaMode ? 0.05 : 0.0015)), event.clientX - box.left, event.clientY - box.top);
  }, { passive: false });
  setupDrag(el);
  $(".minimap", el).addEventListener("pointerdown", event => {
    const map = event.currentTarget;
    map.setPointerCapture(event.pointerId);
    const jump = e => {
      const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM().inverse());
      setView(el.clientWidth / 2 - at.x * chart.view.k, el.clientHeight / 2 - at.y * chart.view.k);
    };
    jump(event);
    map.onpointermove = e => { if (map.hasPointerCapture(e.pointerId)) jump(e); };
  });
  // Keep a card reached with the Tab key in view.
  el.addEventListener("focusin", event => {
    const card = event.target.closest(".card");
    if (!card?.matches(":focus-visible")) return;
    const c = chart.layout.cards[cards.indexOf(card)];
    const { x, y, k } = chart.view;
    const [left, top] = [c.x * k + x, c.y * k + y];
    if (left < 0 || top < 0 || left + CARD.w * k > el.clientWidth || top + CARD.h * k > el.clientHeight) {
      setView(el.clientWidth / 2 - (c.x + CARD.w / 2) * k, el.clientHeight / 2 - (c.y + CARD.h / 2) * k);
    }
  });
}

function setView(x, y, k = chart.view.k) {
  chart.view = { x, y, k };
  chart.fitted = false;
  applyView();
}
function applyView() {
  const { el, world, view: { x, y, k } } = chart;
  world.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
  el.style.backgroundPosition = `${x}px ${y}px`;
  el.style.backgroundSize = `${Math.max(12, 26 * k)}px ${Math.max(12, 26 * k)}px`;
  const win = $(".window", el);
  Object.entries({ x: -x / k, y: -y / k, width: el.clientWidth / k, height: el.clientHeight / k }).forEach(([name, value]) => win.setAttribute(name, value));
  placePanel();
}
function fitChart() {
  const { el, width, height } = chart;
  const [w, h] = [el.clientWidth, el.clientHeight];
  const k = Math.max(ZOOM.min, Math.min(ZOOM.fitMax, (w - 64) / width, (h - 56) / height));
  // If there is room, it moves left to stay clear of the minimap.
  const clear = w - $(".minimap", el).clientWidth - 28 - width * k;
  const centre = (w - width * k) / 2;
  setView(clear >= 24 ? Math.min(centre, clear) : centre, Math.max(28, (h - height * k) / 2), k);
  chart.fitted = true;
}
function zoomBy(factor, cx = chart.el.clientWidth / 2, cy = chart.el.clientHeight / 2) {
  const { x, y, k } = chart.view;
  const next = Math.max(ZOOM.min, Math.min(ZOOM.max, k * factor));
  setView(cx - (cx - x) * (next / k), cy - (cy - y) * (next / k), next);
}
act["chart-in"] = () => zoomBy(1.25);
act["chart-out"] = () => zoomBy(0.8);
act["chart-fit"] = () => fitChart();

// One pointer moves the chart, two pointers zoom it. A press that moves is not a click on a card.
function setupDrag(el) {
  const points = new Map();
  let moved = false;
  el.addEventListener("pointerdown", event => {
    if (event.button || event.target.closest(".panel, .zoom, .minimap")) return;
    points.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    if (points.size === 1) moved = false;
  });
  addEventListener("pointermove", event => {
    const p = points.get(event.pointerId);
    if (!p || !el.isConnected) return;
    const last = { x: p.x, y: p.y };
    if (!moved && Math.hypot(event.clientX - p.startX, event.clientY - p.startY) < 5) return;
    if (!moved) { moved = true; el.classList.add("dragging"); }
    Object.assign(p, { x: event.clientX, y: event.clientY });
    if (points.size === 1) return setView(chart.view.x + p.x - last.x, chart.view.y + p.y - last.y);
    const other = [...points].find(([id]) => id !== event.pointerId)[1];
    const box = el.getBoundingClientRect();
    zoomBy(Math.hypot(p.x - other.x, p.y - other.y) / Math.max(1, Math.hypot(last.x - other.x, last.y - other.y)), (p.x + other.x) / 2 - box.left, (p.y + other.y) / 2 - box.top);
  }, { signal: dragSignal() });
  const end = event => { points.delete(event.pointerId); if (!points.size) el.classList.remove("dragging"); };
  addEventListener("pointerup", end, { signal: dragSignal.current.signal });
  addEventListener("pointercancel", end, { signal: dragSignal.current.signal });
  el.addEventListener("click", event => { if (moved) { event.stopPropagation(); moved = false; } }, true);
}
// Drops the window listeners of the previous canvas each time the chart is drawn again.
function dragSignal() {
  dragSignal.current?.abort();
  dragSignal.current = new AbortController();
  return dragSignal.current.signal;
}

/* ───────────── Detail panel ───────────── */

act["chart-card"] = el => {
  closePanel();
  const p = Logic.position(db, el.dataset.id);
  const people = Logic.assignmentsOf(db, p.id);
  chart.selected = p.id;
  el.classList.add("selected");
  el.setAttribute("aria-expanded", "true");
  const panel = document.createElement("div");
  panel.className = "panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", p.name);
  panel.tabIndex = -1;
  panel.innerHTML = `<header><h3>${esc(p.name)}</h3><button type="button" class="icon-btn plain" data-act="chart-close" aria-label="Close">${icon("x")}</button></header>
    <p><span>Department</span>${esc(nameOf("departments", p.deptId))}</p>
    <p><span>Title / functional area</span>${esc(nameOf("titles", p.titleId))}</p>
    <h4>Users <span class="tag">${people.length}</span></h4>
    ${people.length ? `<ul>${people.map(a => `<li>${avatar(nameOf("users", a.userId), "xs")}${esc(nameOf("users", a.userId))}${a.primary ? primaryStar : ""}</li>`).join("")}</ul>` : chip("Vacant", "red")}
    <h4>Roles <span class="tag">${p.roles.length}</span></h4>
    ${p.roles.length ? `<ul>${roleNames(p).map(name => `<li>${esc(name)}</li>`).join("")}</ul>` : '<p class="faint">No roles assigned</p>'}`;
  chart.el.append(panel);
  placePanel();
  panel.focus({ preventScroll: true });
};

// Right of a card in the left half of the canvas, left of a card in the right half.
function placePanel() {
  const panel = $(".panel", chart.el);
  if (!panel) return;
  const c = chart.layout.cards.find(card => card.id === chart.selected);
  const { x, y, k } = chart.view;
  const [w, h] = [chart.el.clientWidth, chart.el.clientHeight];
  const [left, right] = [c.x * k + x, (c.x + CARD.w) * k + x];
  const clamp = (value, max) => Math.max(12, Math.min(value, max));
  panel.style.left = `${clamp((left + right) / 2 < w / 2 ? right + 12 : left - panel.offsetWidth - 12, w - panel.offsetWidth - 12)}px`;
  panel.style.top = `${clamp(c.y * k + y, h - panel.offsetHeight - 12)}px`;
}
function closePanel(refocus = false) {
  const panel = chart?.el && $(".panel", chart.el);
  if (!panel) return false;
  const card = $(".card.selected", chart.el);
  panel.remove();
  card.classList.remove("selected");
  card.setAttribute("aria-expanded", "false");
  chart.selected = null;
  if (refocus) card.focus({ preventScroll: true });
  return true;
}
act["chart-close"] = () => closePanel(true);

/* ───────────── Export ───────────── */

function drawChart(scale) {
  const pad = 40;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((chart.width + pad * 2) * scale);
  canvas.height = Math.round((chart.height + pad * 2) * scale);
  const g = canvas.getContext("2d");
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const font = (weight, size) => { g.font = `${weight} ${size}px Geist, "Segoe UI", sans-serif`; };
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(scale, scale);
  g.translate(pad, pad);

  g.strokeStyle = css("--line-colour");
  g.lineWidth = 2;
  chart.layout.lines.forEach(line => g.stroke(new Path2D(linePath(line))));

  // Splits a text into lines that fit, ending the last one with "…" if it is still too long.
  const wrap = (text, width, max) => {
    const lines = [""];
    text.split(" ").forEach(word => {
      const next = `${lines.at(-1)} ${word}`.trim();
      if (!lines.at(-1) || lines.length === max || g.measureText(next).width <= width) lines[lines.length - 1] = next;
      else lines.push(word);
    });
    return lines.map(line => {
      if (g.measureText(line).width <= width) return line;
      while (line && g.measureText(`${line}…`).width > width) line = line.slice(0, -1);
      return `${line}…`;
    });
  };

  g.textAlign = "center";
  g.textBaseline = "middle";
  chart.layout.cards.forEach(c => {
    const f = cardFacts(Logic.position(db, c.id));
    const lv = Math.min(c.level, 5);
    const mid = c.x + CARD.w / 2;
    g.globalAlpha = 1;
    g.beginPath();
    g.roundRect(c.x, c.y, CARD.w, CARD.h, 14);
    g.fillStyle = "#fff";
    g.fill(); // hides the line under a dimmed card
    g.globalAlpha = c.dimmed ? 0.5 : 1;
    g.fillStyle = css(`--lv${lv}-bg`);
    g.fill();
    g.setLineDash(c.dimmed ? [6, 5] : []);
    g.strokeStyle = css(`--lv${lv}`);
    g.lineWidth = 2;
    g.stroke();
    g.setLineDash([]);

    font(600, 19);
    const name = wrap(f.name, CARD.w - 28, 2);
    let y = c.y + CARD.h / 2 - (name.length * 23 + 2 * 20 + 36) / 2;
    g.fillStyle = css("--text");
    name.forEach(line => { g.fillText(line, mid, y + 12); y += 23; });
    font(400, 15);
    g.fillStyle = css("--text-2");
    [f.dept, f.title].forEach(text => { g.fillText(wrap(text, CARD.w - 28, 1)[0], mid, y + 11); y += 20; });

    font(500, 14);
    const chips = [f.users ? [plural(f.users, "User"), "--green-ink", lv === 3 ? "--green-strong" : "--green-soft"] : ["Vacant", "--red-ink", "--red-soft"]];
    if (f.roles) chips.push([plural(f.roles, "Role"), "--text-2", "--white"]);
    const widths = chips.map(([text]) => g.measureText(text).width + 20);
    let x = mid - (widths.reduce((a, b) => a + b, 0) + 6 * (chips.length - 1)) / 2;
    chips.forEach(([text, ink, fill], i) => {
      g.beginPath();
      g.roundRect(x, y + 10, widths[i], 26, 8);
      g.fillStyle = css(fill);
      g.fill();
      g.fillStyle = css(ink);
      g.fillText(text, x + widths[i] / 2, y + 23.5);
      x += widths[i] + 6;
    });
  });
  return canvas;
}

act["chart-export"] = async el => {
  closePanel();
  const { format, deptId } = ui.chart;
  const day = Logic.today();
  el.disabled = true;
  try {
    await Promise.all([400, 500, 600].map(weight => document.fonts.load(`${weight} 16px Geist`)));
    // Browsers limit canvas size, so very wide charts are drawn at a lower scale.
    const canvas = drawChart(Math.min(2, 12000 / Math.max(chart.width, chart.height)));
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!jpeg) throw new Error("The browser could not create the image.");
    let file = jpeg;
    if (format === "pdf") {
      const parts = buildPdf({
        title: "Organizational Chart",
        subtitle: `${deptId ? nameOf("departments", deptId) : "All departments"}. Generated ${dateText(day)}.`,
        footer: "Confidential - Internal Use Only",
        jpeg: new Uint8Array(await jpeg.arrayBuffer()),
        width: canvas.width,
        height: canvas.height,
      });
      file = new Blob(parts, { type: "application/pdf" });
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `org-chart-${day}.${format}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    toast(`${link.download} downloaded.`);
  } catch (error) {
    console.error(error);
    toast("The chart could not be exported. Please try again.", "bad");
  } finally {
    el.disabled = false;
  }
};
