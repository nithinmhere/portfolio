/* Builds js/body-data.js: the female and male bodies, from MakeHuman's base mesh and targets.
   The mesh, the targets and the skeleton weights are CC0 (https://github.com/makehumancommunity/makehuman, LICENSE.ASSETS.md).
   MakeHuman's program code is AGPL: none of it is used here.

   Run it from any folder that has the two build-time packages (both MIT), not from this one:
     npm i three three-mesh-bvh
     node <path to>/projects/pinpoint/demo/tools/build-body.mjs [folder to keep the downloads in]

   Both bodies share one list of triangles, so a mark kept as "triangle + place in it" fits either body. */
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";

const need = createRequire(join(process.cwd(), "noop.js"));
const load = name => import(pathToFileURL(need.resolve(name)).href);
const THREE = need("three");
const { MeshBVH } = await load("three-mesh-bvh").then(m => m.default ?? m);

const SOURCE = "https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/";
const cache = process.argv[2] || "makehuman-cache";
await mkdir(cache, { recursive: true });
async function file(path) {
  const local = join(cache, basename(path));
  if (!existsSync(local)) {
    const reply = await fetch(SOURCE + path);
    if (!reply.ok) throw new Error(`${reply.status} for ${path}`);
    await writeFile(local, await reply.text());
  }
  return readFile(local, "utf8");
}

/* ---------- Read the base mesh: the body and the two eyeballs ---------- */
const all = [], faces = [];
let group = "";
for (const line of (await file("3dobjs/base.obj")).split(/\r?\n/)) {
  if (line.startsWith("v ")) all.push(line.slice(2).trim().split(/\s+/).map(Number));
  else if (line.startsWith("g ")) group = line.slice(2).trim();
  else if (line.startsWith("f ") && /^(body|helper-[lr]-eye)$/.test(group)) faces.push(line.slice(2).trim().split(/\s+/).map(c => parseInt(c) - 1));
}
const used = [...new Set(faces.flat())].sort((a, b) => a - b);
const slot = new Map(used.map((v, i) => [v, i]));
const quads = faces.map(f => f.map(v => slot.get(v)));
const triangles = new Uint16Array(quads.flatMap(([a, b, c, d]) => d === undefined ? [a, b, c] : [a, b, c, a, c, d]));
const near = used.map(() => new Set());
quads.forEach(q => q.forEach((v, i) => { const w = q[(i + 1) % q.length]; near[v].add(w); near[w].add(v); }));

const skeleton = JSON.parse(await file("rigs/default.mhskel"));
const weights = JSON.parse(await file("rigs/default_weights.mhw")).weights;

/* ---------- Parts: which piece of the body a vertex belongs to, from the skeleton's weights ---------- */
const PARTS = ["head", "neck", "torso"];
for (const side of ["L", "R"]) for (const p of ["shoulder", "upperarm", "forearm", "hand", "thumb", "index", "middle", "ring", "little", "thigh", "shin", "foot", "bigtoe", "toes"]) PARTS.push(p + "." + side);
const partOf = bone => {
  const [name, side] = bone.split(".");
  const s = side ? "." + side : "";
  if (/^neck/.test(name)) return "neck";
  if (/^(spine|root|pelvis|breast)/.test(name)) return "torso";
  if (/^(clavicle|shoulder)/.test(name)) return "shoulder" + s;
  if (/^upperarm/.test(name)) return "upperarm" + s;
  if (/^lowerarm/.test(name)) return "forearm" + s;
  if (/^(wrist|metacarpal)/.test(name)) return "hand" + s;
  if (/^finger/.test(name)) return ["thumb", "index", "middle", "ring", "little"][name[6] - 1] + s;
  if (/^upperleg/.test(name)) return "thigh" + s;
  if (/^lowerleg/.test(name)) return "shin" + s;
  if (/^foot/.test(name)) return "foot" + s;
  if (/^toe1/.test(name)) return "bigtoe" + s;
  if (/^toe/.test(name)) return "toes" + s;
  return "head";
};
const votes = used.map(() => new Float32Array(PARTS.length));
const pull = {};   // bone name -> weight per vertex
for (const [bone, list] of Object.entries(weights)) {
  const part = PARTS.indexOf(partOf(bone));
  pull[bone] = new Float32Array(used.length);
  for (const [v, w] of list) if (slot.has(v)) { votes[slot.get(v)][part] += w; pull[bone][slot.get(v)] = w; }
}
const part = Uint8Array.from(votes, v => v.indexOf(Math.max(...v)));

/* ---------- Shapes ---------- */
const add = async (shape, path, amount) => {
  for (const line of (await file("targets/" + path)).split(/\r?\n/)) {
    if (!line || line[0] === "#") continue;
    const [v, x, y, z] = line.trim().split(/\s+/).map(Number);
    shape[v][0] += x * amount; shape[v][1] += y * amount; shape[v][2] += z * amount;
  }
};
const moved = async path => new Set((await file("targets/" + path)).split(/\r?\n/).filter(l => l && l[0] !== "#").map(l => slot.get(parseInt(l))).filter(v => v !== undefined));

async function build(sex) {
  const shape = all.map(v => [...v]);
  for (const people of ["african", "asian", "caucasian"]) await add(shape, `macrodetails/${people}-${sex}-young.target`, 1 / 3);
  await add(shape, `macrodetails/proportions/${sex}-young-averagemuscle-averageweight-idealproportions.target`, .5);
  /* A little muscle: patients find their place by contours */
  await add(shape, `macrodetails/universal-${sex}-young-maxmuscle-averageweight.target`, sex === "male" ? .4 : .25);
  /* Closed eyes: a mannequin, not a portrait */
  for (const side of ["left", "right"]) await add(shape, `expression/units/caucasian/eye-${side}-closure.target`, 1);
  await add(shape, "breast/nipple-point-decr.target", 1);

  const joint = name => {
    const list = skeleton.joints[name];
    return new THREE.Vector3(...[0, 1, 2].map(a => list.reduce((s, v) => s + shape[v][a], 0) / list.length));
  };
  const head = bone => joint(skeleton.bones[bone].head), tail = bone => joint(skeleton.bones[bone].tail);
  const joints = {
    neck: head("neck01"), skull: head("head"), crown: tail("head"), chest: head("spine02"), waist: head("spine04"), pelvis: head("root")
  };
  for (const s of ["L", "R"]) Object.assign(joints, {
    ["shoulder." + s]: head("upperarm01." + s), ["elbow." + s]: head("lowerarm01." + s), ["wrist." + s]: head("wrist." + s),
    ["knuckles." + s]: head("finger3-1." + s), ["thumb." + s]: head("finger1-2." + s), ["index." + s]: head("finger2-2." + s),
    ["hip." + s]: head("upperleg01." + s), ["knee." + s]: head("lowerleg01." + s), ["ankle." + s]: head("foot." + s), ["toe." + s]: head("toe2-1." + s)
  });

  /* Lower the arms, so the body fits a tall window. The rest of the arm follows the shoulder. */
  let points = used.map(v => new THREE.Vector3(...shape[v]));
  const below = root => Object.keys(skeleton.bones).filter(b => { for (let x = b; x; x = skeleton.bones[x].parent) if (x === root) return true; return false; });
  for (const s of ["L", "R"]) {
    const pivot = joints["shoulder." + s].clone();
    const arm = joints["wrist." + s].clone().sub(pivot);
    const now = Math.atan2(Math.abs(arm.x), -arm.y), turn = (now - THREE.MathUtils.degToRad(23)) * (s === "L" ? -1 : 1);
    const bend = (p, share) => p.clone().sub(pivot).applyAxisAngle(new THREE.Vector3(0, 0, 1), turn * share).add(pivot);
    const full = below("upperarm01." + s), some = "shoulder01." + s;
    points = points.map((p, i) => {
      const w = full.reduce((sum, b) => sum + (pull[b]?.[i] || 0), 0), h = pull[some]?.[i] || 0;
      if (!w && !h) return p;
      return p.clone().multiplyScalar(1 - w - h).addScaledVector(bend(p, 1), w).addScaledVector(bend(p, .3), h);
    });
    for (const j of ["elbow", "wrist", "knuckles", "thumb", "index"]) joints[j + "." + s] = bend(joints[j + "." + s], 1);
  }

  /* Smooth what a body chart doesn't need: the chest and pelvis are plain, the face is only hinted at */
  const smooth = (amountOf, rounds) => {
    for (let r = 0; r < rounds; r++) points = points.map((p, i) => {
      const amount = amountOf[i];
      if (!amount) return p;
      const mean = new THREE.Vector3();
      near[i].forEach(n => mean.add(points[n]));
      return p.clone().lerp(mean.divideScalar(near[i].size), amount);
    });
  };
  const grow = (seed, rings) => {
    const amount = new Float32Array(used.length);
    let ring = [...seed];
    ring.forEach(v => { amount[v] = 1; });
    for (let r = 1; r <= rings; r++) {
      const next = new Set();
      ring.forEach(v => near[v].forEach(n => { if (!amount[n]) { amount[n] = 1 - r / (rings + 1); next.add(n); } }));
      ring = [...next];
    }
    return amount;
  };
  const tips = await moved("breast/nipple-size-decr.target");
  smooth(grow(tips, 1).map(a => a > 0 ? 1 : 0), 160);
  smooth(grow(tips, 6), 9);
  const middle = new THREE.Vector3(0, joints.pelvis.y - 1.35, .35);
  smooth(Float32Array.from(points, (p, i) => {
    if (!/torso|thigh/.test(PARTS[part[i]])) return 0;
    const d = Math.hypot((p.x - middle.x) / .38, (p.y - middle.y) / .75, (p.z - middle.z) / 1);
    return Math.max(0, Math.min(1, 1.6 * (1 - d)));
  }), 9);
  smooth(Float32Array.from(part, p => PARTS[p] === "head" ? .35 : 0), 3);

  /* Metres, feet on the floor, front facing +z, the patient's left on +x */
  const floor = Math.min(...points.map(p => p.y));
  const place = p => new THREE.Vector3(p.x / 10, (p.y - floor) / 10, p.z / 10);
  points = points.map(place);
  for (const j in joints) joints[j] = place(joints[j]).toArray().map(n => +n.toFixed(4));

  /* How much of the sky each vertex sees, for soft shading in the folds */
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points.flatMap(p => p.toArray())), 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(triangles), 1));
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal, tree = new MeshBVH(geometry), RAYS = 96;
  const rays = Array.from({ length: RAYS }, (_, i) => {   // cosine-weighted directions around +z
    const r = Math.sqrt((i + .5) / RAYS), a = i * 2.399963;
    return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r));
  });
  const up = new THREE.Vector3(0, 0, 1), turnTo = new THREE.Quaternion(), ray = new THREE.Ray();
  const open = Uint8Array.from(points, (p, i) => {
    const n = new THREE.Vector3().fromBufferAttribute(normals, i);
    turnTo.setFromUnitVectors(up, n);
    let free = 0;
    for (const d of rays) {
      ray.direction.copy(d).applyQuaternion(turnTo);
      ray.origin.copy(p).addScaledVector(n, .0012);
      const hit = tree.raycastFirst(ray, THREE.DoubleSide);
      free += hit ? Math.min(1, hit.distance / .5) ** .7 : 1;
    }
    return Math.round(255 * free / RAYS);
  });

  /* 16 bits per coordinate is a fortieth of a millimetre */
  const box = new THREE.Box3().setFromPoints(points), size = box.getSize(new THREE.Vector3()), step = Math.max(size.x, size.y, size.z) / 65535;
  const position = new Uint16Array(points.flatMap(p => p.clone().sub(box.min).divideScalar(step).toArray().map(Math.round)));
  console.log(sex, "height", size.y.toFixed(3), "width", size.x.toFixed(3), "vertices", points.length);
  return { min: box.min.toArray().map(n => +n.toFixed(6)), step, position: pack(position), open: pack(open), joints };
}
const pack = list => Buffer.from(list.buffer, list.byteOffset, list.byteLength).toString("base64");

const [female, male] = [await build("female"), await build("male")];
const data = { parts: PARTS, triangles: pack(triangles), part: pack(part), female, male };
const to = new URL("../js/body-data.js", import.meta.url);
await writeFile(to, `/* Made by tools/build-body.mjs from MakeHuman's CC0 base mesh. Don't edit by hand. */
const BODY_DATA = ${JSON.stringify(data)};
if (typeof module !== "undefined") module.exports = BODY_DATA;
`);
console.log("triangles", triangles.length / 3, "saved", to.pathname);
