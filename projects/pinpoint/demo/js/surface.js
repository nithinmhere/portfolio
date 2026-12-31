"use strict";

/* ═════════════════════════════ The body's surface ═════════════════════════════
   Reads a body from body-data.js and answers questions about it: what does a ray hit, where is a mark, what is the way
   from one mark to another. No page or WebGL code, so it can be tested with node --test.

   Space: metres, feet at y = 0, the front faces +z and the PATIENT'S LEFT is +x.
   A place on the skin is kept as { f, u, v }: a triangle and the position in it. Both bodies share their triangles,
   so the same place exists on either body. */

const Surface = (() => {
  const bytes = text => {
    const raw = atob(text), out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mix = (a, b, t) => add(a, sub(b, a), t);

  function create(data, sex) {
    const body = data[sex];
    const triangles = new Uint16Array(bytes(data.triangles).buffer);
    const partOf = bytes(data.part), open = bytes(body.open);
    const packed = new Uint16Array(bytes(body.position).buffer);
    const position = Float32Array.from(packed, (n, i) => n * body.step + body.min[i % 3]);
    const count = position.length / 3;

    /* Vertex normals, weighted by triangle size */
    const normal = new Float32Array(position.length);
    for (let t = 0; t < triangles.length; t += 3) {
      const [a, b, c] = [triangles[t] * 3, triangles[t + 1] * 3, triangles[t + 2] * 3];
      const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
      const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const i of [a, b, c]) { normal[i] += nx; normal[i + 1] += ny; normal[i + 2] += nz; }
    }
    for (let i = 0; i < normal.length; i += 3) {
      const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
      normal[i] /= l; normal[i + 1] /= l; normal[i + 2] /= l;
    }

    const point = i => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
    const facing = i => [normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]];
    const corners = f => [triangles[f * 3], triangles[f * 3 + 1], triangles[f * 3 + 2]];
    const valid = ref => !!ref && Number.isInteger(ref.f) && ref.f >= 0 && ref.f < triangles.length / 3 && ref.u >= 0 && ref.v >= 0 && ref.u + ref.v <= 1.000001;

    /* A kept place -> where it is on this body */
    function at(ref) {
      const [a, b, c] = corners(ref.f), w = 1 - ref.u - ref.v;
      const blend = read => { const [A, B, C] = [read(a), read(b), read(c)]; return [0, 1, 2].map(k => A[k] * w + B[k] * ref.u + C[k] * ref.v); };
      const closest = w >= ref.u && w >= ref.v ? a : ref.u >= ref.v ? b : c;
      return { point: blend(point), normal: unit(blend(facing)), part: data.parts[partOf[closest]], vertex: closest };
    }

    /* The first triangle a ray meets from outside. With inside: true, the first one it leaves through. */
    function hit(origin, direction, { inside = false, skip = 0 } = {}) {
      const [ox, oy, oz] = origin, [dx, dy, dz] = unit(direction);
      let best = Infinity, face = -1, bu = 0, bv = 0;
      for (let t = 0; t < triangles.length; t += 3) {
        const a = triangles[t] * 3, b = triangles[t + 1] * 3, c = triangles[t + 2] * 3;
        const ax = position[a], ay = position[a + 1], az = position[a + 2];
        const e1x = position[b] - ax, e1y = position[b + 1] - ay, e1z = position[b + 2] - az;
        const e2x = position[c] - ax, e2y = position[c + 1] - ay, e2z = position[c + 2] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (inside ? det > -1e-12 : det < 1e-12) continue;
        const k = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az;
        const u = (tx * px + ty * py + tz * pz) * k;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * k;
        if (v < 0 || u + v > 1) continue;
        const far = (e2x * qx + e2y * qy + e2z * qz) * k;
        if (far > skip && far < best) { best = far; face = t / 3; bu = u; bv = v; }
      }
      if (face < 0) return null;
      const ref = { f: face, u: +bu.toFixed(4), v: +bv.toFixed(4) };
      return { ref, distance: best, ...at(ref) };
    }

    /* How thick the body is under a place, straight in from the skin */
    function thickness(ref) {
      const p = at(ref), way = p.normal.map(n => -n);
      return hit(p.point, way, { inside: true, skip: .004 })?.distance ?? .02;
    }

    /* From a joint outwards: the skin you reach going from "from" in the direction "way". It starts inside the limb:
       coming in from outside, the inner side of the left thigh would be found on the right one. The head is the exception
       (outside: true): it has a mouth to get stuck in, and nothing beside it. */
    const outward = (from, way, outside = false) => outside ? hit(add(from, unit(way), .4), way.map(n => -n)) : hit(from, way, { inside: true });

    /* The way along the skin between two places: shortest path over the mesh, then evened out */
    let links;
    function path(from, to, gap = .016) {
      links ??= (() => {
        const next = Array.from({ length: count }, () => new Set());
        for (let t = 0; t < triangles.length; t += 3) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
          next[triangles[t + i]].add(triangles[t + j]); next[triangles[t + j]].add(triangles[t + i]);
        }
        return next.map(s => [...s]);
      })();
      const A = at(from), B = at(to), goal = B.vertex;
      const cost = new Float32Array(count).fill(Infinity), back = new Int32Array(count).fill(-1);
      const heap = [[0, A.vertex]];
      const push = item => { let i = heap.push(item) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => {
        const top = heap[0], last = heap.pop();
        if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i, l = 2 * i + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
        return top;
      };
      cost[A.vertex] = 0;
      const end = point(goal);
      while (heap.length) {
        const [, v] = pop();
        if (v === goal) break;
        const p = point(v);
        for (const n of links[v]) {
          const q = point(n), c = cost[v] + distance(p, q);
          if (c < cost[n]) { cost[n] = c; back[n] = v; push([c + distance(q, end), n]); }
        }
      }
      if (cost[goal] === Infinity) return [];
      let line = [];
      for (let v = goal; v >= 0; v = back[v]) line.unshift({ point: point(v), normal: facing(v) });
      line[0] = A; line[line.length - 1] = B;
      const even = (list, step) => {   // the same line with a point every "step"
        const out = [list[0]];
        let left = step;
        for (let i = 1; i < list.length; i++) {
          let a = list[i - 1], d = distance(a.point, list[i].point);
          while (d >= left) {
            const t = left / d;
            a = { point: mix(a.point, list[i].point, t), normal: unit(mix(a.normal, list[i].normal, t)) };
            out.push(a); d -= left; left = step;
          }
          left -= d;
        }
        return out;
      };
      line = even(line, .006);
      for (let round = 0; round < 12; round++) line = line.map((p, i) => i && i < line.length - 1
        ? { point: mix(p.point, mix(line[i - 1].point, line[i + 1].point, .5), .5), normal: unit(add(add(line[i - 1].normal, p.normal), line[i + 1].normal)) } : p);
      /* Evening out pulls the line under the skin on curves: put it back on top */
      return even(line, gap).map(p => {
        const top = hit(add(p.point, p.normal, .03), p.normal.map(n => -n));
        return top && top.distance < .06 ? { point: top.point, normal: top.normal } : p;
      });
    }

    let height = 0;
    for (let i = 1; i < position.length; i += 3) height = Math.max(height, position[i]);
    return { sex, triangles, position, normal, open, partOf, parts: data.parts, joints: body.joints, count, height, at, hit, thickness, outward, path, valid };
  }

  return { create, sub, add, dot, cross, unit, distance, mix };
})();

if (typeof module !== "undefined") module.exports = Surface;
