// Replace the suit with a white tee and darken the hair.
// usage: node tee.mjs in.glb out.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsSheen } from '@gltf-transform/extensions';
import sharp from 'sharp';

const [IN, OUT] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(IN);
const root = doc.getRoot();
const nodeBy = (n) => root.listNodes().find((x) => x.getName() === n);

const outfitNode = nodeBy('outfit');
const prim = outfitNode.getMesh().listPrimitives()[0];
const P = prim.getAttribute('POSITION'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0');
const N = P.getCount();
const pos = new Float32Array(N * 3), jo = new Uint16Array(N * 4), we = new Float32Array(N * 4);
{ const v = [], j = [], w = [];
  for (let i = 0; i < N; i++) { P.getElement(i, v); J.getElement(i, j); W.getElement(i, w);
    pos.set(v, i * 3); jo.set(j, i * 4); we.set(w, i * 4); } }

const jointNames0 = outfitNode.getSkin().listJoints().map((n) => n.getName());
const armIdx = new Set(jointNames0.map((n, i) => (/(Arm|Hand)/.test(n) ? i : -1)).filter((i) => i >= 0));
const isArmV = new Uint8Array(N);
for (let i = 0; i < N; i++) { let s = 0; for (let k = 0; k < 4; k++) if (armIdx.has(jo[i * 4 + k])) s += we[i * 4 + k]; isArmV[i] = s > 0.5 ? 1 : 0; }

const headPrim = nodeBy('AvatarHead').getMesh().listPrimitives()[0];
const HP = headPrim.getAttribute('POSITION');
const head = []; { const v = []; for (let i = 0; i < HP.getCount(); i++) { HP.getElement(i, v); head.push([...v]); } }

const wpos = (name) => { const m = nodeBy(name).getWorldMatrix(); return [m[12], m[13], m[14]]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / Math.hypot(...a));

const SEG = 72;
// radial envelope of points (given in local 2D coords a,b) -> SEG radii, smoothed
function envelope(pts2, shrink, smooth = 2) {
  const r = new Array(SEG).fill(-1);
  for (const [a, b] of pts2) {
    const th = Math.atan2(a, b); // 0 = +b direction
    const k = ((Math.round((th / (2 * Math.PI)) * SEG) % SEG) + SEG) % SEG;
    const d = Math.hypot(a, b);
    if (d > r[k]) r[k] = d;
  }
  // fill gaps by circular interpolation
  for (let k = 0; k < SEG; k++) if (r[k] < 0) {
    let a = k, b = k; while (r[(a + SEG) % SEG] < 0) a--; while (r[b % SEG] < 0) b++;
    const ra = r[(a + SEG) % SEG], rb = r[b % SEG];
    r[k] = ra + ((rb - ra) * (k - a)) / (b - a);
  }
  let out = r;
  for (let s = 0; s < smooth; s++) out = out.map((_, k) => (out[(k + SEG - 1) % SEG] + 2 * out[k] + out[(k + 1) % SEG]) / 4);
  return out.map((x) => Math.max(0.01, x - shrink));
}

// ---------- torso rings ----------
const rings = []; // {center:[x,y,z], radii, u:[..] (b dir), v:[..] (a dir)}
const FRONT = [0, 0, 1], SIDE = [1, 0, 0];
let lastCz = 0;
const ys = []; for (let y = 0.9; y <= 1.426; y += 0.025) ys.push(+y.toFixed(3));
for (const y of ys) {
  const xlim = y > 1.36 ? 0.18 : y > 1.3 ? 0.19 : 0.32;
  const sl = [];
  for (let i = 0; i < N; i++) { const py = pos[i * 3 + 1], px = pos[i * 3]; if (!isArmV[i] && Math.abs(py - y) < 0.012 && Math.abs(px) < xlim) sl.push([px, pos[i * 3 + 2]]); }
  const core = sl.filter((p) => Math.abs(p[0]) < 0.08);
  const cz = core.length ? (Math.min(...core.map((p) => p[1])) + Math.max(...core.map((p) => p[1]))) / 2 : lastCz;
  lastCz = cz;
  const radii = envelope(sl.map(([x, z]) => [x, z - cz]), y > 1.44 ? 0.006 : 0.011, 3);
  rings.push({ c: [0, y, cz], radii, b: FRONT, a: SIDE });
}
// smooth torso rings vertically (radii and centre) to remove creases
for (let pass = 0; pass < 3; pass++) {
  const prev = rings.map((r) => ({ radii: [...r.radii], cz: r.c[2] }));
  for (let i = 1; i < rings.length - 1; i++) {
    rings[i].radii = rings[i].radii.map((x, k) => (prev[i - 1].radii[k] + 2 * x + prev[i + 1].radii[k]) / 4);
    rings[i].c[2] = (prev[i - 1].cz + 2 * prev[i].cz + prev[i + 1].cz) / 4;
  }
}
// neck: collar following the bottom edge of the neck skin
{
  const nk = head.filter((p) => p[1] < 1.6 && p[2] < 0.09 || p[1] < 1.53);
  const low = nk.filter((p) => p[1] < 1.56);
  const cx = low.reduce((s, p) => s + p[0], 0) / low.length, cz = low.reduce((s, p) => s + p[2], 0) / low.length;
  // per-angle bottom edge of the neck
  const edgeY = new Array(SEG).fill(9), edgeR = new Array(SEG).fill(0);
  for (const p of low) {
    const th = Math.atan2(p[0] - cx, p[2] - cz), k = ((Math.round((th / (2 * Math.PI)) * SEG) % SEG) + SEG) % SEG;
    if (p[1] < edgeY[k]) { edgeY[k] = p[1]; edgeR[k] = Math.hypot(p[0] - cx, p[2] - cz); }
  }
  for (let k = 0; k < SEG; k++) if (edgeY[k] > 5) { edgeY[k] = edgeY[(k + SEG - 1) % SEG]; edgeR[k] = edgeR[(k + SEG - 1) % SEG]; }
  const sm = (arr) => arr.map((_, k) => (arr[(k + SEG - 2) % SEG] + arr[(k + SEG - 1) % SEG] + arr[k] + arr[(k + 1) % SEG] + arr[(k + 2) % SEG]) / 5);
  const eY = sm(sm(sm(edgeY))), eR = sm(sm(sm(edgeR)));
  const ringE = (dy, rs, ra, collar) => ({ c: [cx, 0, cz], ys: eY.map((y) => y + dy), radii: eR.map((r) => r * rs + ra), b: FRONT, a: SIDE, collar });
  const top = rings[rings.length - 1], n0 = ringE(-0.022, 1.32, 0.012);
  // rounded shoulder: rise quickly in height while staying wide, then curve in to the neck
  for (const [fh, fr] of [[0.35, 0.1], [0.7, 0.32]]) {
    rings.push({ c: [cx * fr + top.c[0] * (1 - fr), 0, cz * fr + top.c[2] * (1 - fr)],
      ys: n0.ys.map((y) => top.c[1] + (y - top.c[1]) * fh),
      radii: top.radii.map((r, k) => r + (n0.radii[k] - r) * fr), b: FRONT, a: SIDE });
  }
  rings.push(n0);
  rings.push(ringE(-0.004, 1.14, 0.006, true));
  rings.push(ringE(0.008, 1.08, 0.004, true));
  rings.push(ringE(0.004, 1.0, 0.0, true));
}

// ---------- sleeves ----------
function sleeve(side) {
  const A = wpos(side + 'Arm'), H = wpos(side + 'Hand');
  const L = Math.hypot(...sub(H, A)), d = norm(sub(H, A));
  const up = norm(sub([0, 0, 1], mul(d, d[2]))); // perpendicular, mostly forward
  const fw = cross(d, up);
  const out = [];
  for (let t = 0.0; t <= L - 0.035; t += 0.02) {
    const C = add(A, mul(d, t)), maxR = 0.1;
    const sl = [];
    for (let i = 0; i < N; i++) {
      if (!isArmV[i]) continue;
      const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], q = sub(p, C);
      if (Math.abs(dot(q, d)) > 0.012) continue;
      const a = dot(q, fw), b = dot(q, up);
      if (Math.hypot(a, b) < maxR) sl.push([a, b]);
    }
    if (sl.length < 12) continue;
    out.push({ c: C, radii: envelope(sl, 0.011, 3), b: up, a: fw });
  }
  // rounded shoulder cap above the joint
  if (out.length) {
    const f = out[0];
    for (const [dt, sc] of [[-0.06, 0.5], [-0.047, 0.78], [-0.032, 0.94], [-0.016, 1.0]]) {
      out.unshift({ c: add(f.c, mul(d, dt - 0)), radii: f.radii.map((r) => r * sc), b: f.b, a: f.a });
    }
    out.sort((p, q) => dot(sub(p.c, A), d) - dot(sub(q.c, A), d));
  }
  return out;
}

// ---------- build geometry ----------
const P2 = [], UV = [], IDX = [], COL = [];
function tube(rs, closedFront = false) {
  const start = P2.length / 3;
  rs.forEach((r, i) => {
    for (let k = 0; k <= SEG; k++) {
      const th = ((k % SEG) / SEG) * 2 * Math.PI, rad = r.radii[k % SEG];
      const p = add(r.c, add(mul(r.a, Math.sin(th) * rad), mul(r.b, Math.cos(th) * rad)));
      if (r.ys) p[1] = r.ys[k % SEG];
      P2.push(...p); UV.push(k / SEG * 4, i * 0.25);
      const c = r.collar ? 0.9 : 1; COL.push(c, c, c, 1);
    }
  });
  const row = SEG + 1;
  for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < SEG; k++) {
    const a = start + i * row + k, b = a + 1, c2 = a + row, d2 = c2 + 1;
    IDX.push(a, c2, b, b, c2, d2);
  }
}
const torsoEnd = (() => { tube(rings); return P2.length / 3; })();
tube(sleeve('Left'));
tube(sleeve('Right'));

// normals: accumulate face normals, then orient outward later by winding (fixed below)
const V = P2.length / 3, NOR = new Float32Array(V * 3);
for (let i = 0; i < IDX.length; i += 3) {
  const [a, b, c] = [IDX[i], IDX[i + 1], IDX[i + 2]];
  const pa = P2.slice(a * 3, a * 3 + 3), pb = P2.slice(b * 3, b * 3 + 3), pc = P2.slice(c * 3, c * 3 + 3);
  const n = cross(sub(pb, pa), sub(pc, pa));
  for (const x of [a, b, c]) { NOR[x * 3] += n[0]; NOR[x * 3 + 1] += n[1]; NOR[x * 3 + 2] += n[2]; }
}
// make sure normals point away from the ring centre (flip whole mesh if needed)
{ let s = 0; for (let i = 0; i < Math.min(V, 2000); i++) { s += NOR[i * 3 + 2] * (P2[i * 3 + 2] - 0.0) + NOR[i * 3] * P2[i * 3]; }
  if (s < 0) { for (let i = 0; i < IDX.length; i += 3) { const t = IDX[i + 1]; IDX[i + 1] = IDX[i + 2]; IDX[i + 2] = t; } for (let i = 0; i < NOR.length; i++) NOR[i] = -NOR[i]; } }
for (let i = 0; i < V; i++) { const l = Math.hypot(NOR[i * 3], NOR[i * 3 + 1], NOR[i * 3 + 2]) || 1; NOR[i * 3] /= l; NOR[i * 3 + 1] /= l; NOR[i * 3 + 2] /= l; }

// skin weights from the K nearest suit vertices (torso never follows the arm bones)
const jointNames = outfitNode.getSkin().listJoints().map((n) => n.getName());
const armJoint = new Set(jointNames.map((n, i) => (/(Arm|Hand)/.test(n) ? i : -1)).filter((i) => i >= 0));
const K = 8;
const JO = new Uint16Array(V * 4), WE = new Float32Array(V * 4);
for (let v = 0; v < V; v++) {
  const px = P2[v * 3], py = P2[v * 3 + 1], pz = P2[v * 3 + 2];
  const best = []; // [d2, idx]
  const wantArm = v >= torsoEnd;
  for (let i = 0; i < N; i++) {
    if (isArmV[i] !== (wantArm ? 1 : 0)) continue;
    const dx = pos[i * 3] - px, dy = pos[i * 3 + 1] - py, dz = pos[i * 3 + 2] - pz, d2 = dx * dx + dy * dy + dz * dz;
    if (best.length < K) { best.push([d2, i]); best.sort((a, b) => a[0] - b[0]); }
    else if (d2 < best[K - 1][0]) { best[K - 1] = [d2, i]; best.sort((a, b) => a[0] - b[0]); }
  }
  const acc = new Map();
  const isTorso = v < torsoEnd;
  for (const [d2, i] of best) { const f = 1 / (Math.sqrt(d2) + 0.003); for (let k = 0; k < 4; k++) { const w = we[i * 4 + k]; if (w > 0 && !(isTorso && armJoint.has(jo[i * 4 + k]))) acc.set(jo[i * 4 + k], (acc.get(jo[i * 4 + k]) || 0) + w * f); } }
  const top = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const s = top.reduce((t, e) => t + e[1], 0);
  top.forEach(([j, w], k) => { JO[v * 4 + k] = j; WE[v * 4 + k] = w / s; });
}

// ---------- write primitive ----------
const buf = root.listBuffers()[0];
const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
const mat = doc.createMaterial('tshirt').setBaseColorFactor([0.8, 0.8, 0.8, 1]).setRoughnessFactor(0.92).setMetallicFactor(0).setDoubleSided(true);
const sheen = doc.createExtension(KHRMaterialsSheen).createSheen().setSheenColorFactor([0.35, 0.35, 0.37]).setSheenRoughnessFactor(0.6);
mat.setExtension('KHR_materials_sheen', sheen);
const tp = doc.createPrimitive()
  .setAttribute('POSITION', acc('VEC3', new Float32Array(P2)))
  .setAttribute('NORMAL', acc('VEC3', NOR))
  .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV)))
  .setAttribute('COLOR_0', acc('VEC4', new Float32Array(COL)))
  .setAttribute('JOINTS_0', acc('VEC4', JO))
  .setAttribute('WEIGHTS_0', acc('VEC4', WE))
  .setIndices(acc('SCALAR', new Uint32Array(IDX)))
  .setMaterial(mat);
const teeNode = doc.createNode('tshirt').setMesh(doc.createMesh('tshirt').addPrimitive(tp)).setSkin(outfitNode.getSkin());
(outfitNode.getParentNode() || root.listScenes()[0]).addChild(teeNode);
if (!outfitNode.getParentNode()) root.listScenes()[0].addChild(teeNode);
outfitNode.getMesh().dispose();
outfitNode.dispose();

// ---------- darker hair ----------
const headMat = headPrim.getMaterial();
const tex = headMat.getBaseColorTexture();
const img = sharp(Buffer.from(tex.getImage()));
const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // only dark, hair-like texels; smooth falloff so skin is untouched
  const t = Math.min(1, Math.max(0, (0.3 - L) / 0.12));
  if (t <= 0) continue;
  const dark = 0.62, grey = L;
  const nr = (r * 0.45 + grey * 0.55) * dark, ng = (g * 0.45 + grey * 0.55) * dark, nb = (b * 0.45 + grey * 0.55) * dark * 1.04;
  data[i] = Math.round((r + (nr - r) * t) * 255); data[i + 1] = Math.round((g + (ng - g) * t) * 255); data[i + 2] = Math.round(Math.min(1, b + (nb - b) * t) * 255);
}
const png = await sharp(data, { raw: info }).png().toBuffer();
tex.setImage(new Uint8Array(png)).setMimeType('image/png');

await io.write(OUT, doc);
console.log('tee verts', V, 'tris', IDX.length / 3, 'rings', rings.length);
