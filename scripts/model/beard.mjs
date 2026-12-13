// Groom the beard on the face texture:
//  1. keep it on the face — beard below the jawline (under the jaw / on the neck) is
//     replaced with neck skin, with a soft edge so it doesn't look razor-cut;
//  2. make the remaining beard and mustache darker and a little denser.
// The jawline is found from the 3D mesh (a chin-to-jaw-angle line in the side profile),
// rasterised into texture space, so it follows the real jaw rather than a guess.
//
// usage: node beard.mjs in.glb out.glb [darken=0.5] [thicken=0.15]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import sharp from "sharp";

const [IN, OUT, DARKEN = "0.5", THICKEN = "0.15"] = process.argv.slice(2);
const darken = parseFloat(DARKEN);   // 0..1 how far existing hair is pushed toward near-black
const thicken = parseFloat(THICKEN); // 0..1 how much gaps inside the beard get filled

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ell = (x, y, cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry); // <1 inside
const grain = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// lower-face area on a 1024×1024 MetaPerson head texture (lips, nostrils, eyes, ears excluded)
function regionMask(x, y) {
  let m = smooth(272, 292, x) * (1 - smooth(736, 756, x));
  m *= smooth(418, 440, y) * (1 - smooth(735, 815, y)); // long fade so the skin patch has no seam
  m *= 1 - (1 - smooth(470, 486, y)) * (1 - smooth(0.9, 1.15, ell(x, y, 512, 462, 120, 60)));
  m *= smooth(0.95, 1.2, ell(x, y, 512, 534, 64, 20));
  return m;
}

// Jawline in the head's side profile (metres, MetaPerson rig): from the underside of the
// chin to the jaw angle below the ear. Anything below this line is neck.
const CHIN = { z: 0.105, y: 1.549 };
const GONION = { z: 0.0, y: 1.592 };

/** Rasterise "this surface is below the jawline" into UV space. */
function neckMask(node, S) {
  const mask = new Float32Array(S * S);
  const prim = node.getMesh().listPrimitives()[0];
  const P = prim.getAttribute("POSITION"), T = prim.getAttribute("TEXCOORD_0"), I = prim.getIndices();
  const p = [], t = [];
  const vert = (i) => {
    P.getElement(i, p); T.getElement(i, t);
    const k = Math.min(1, Math.max(0, (p[2] - GONION.z) / (CHIN.z - GONION.z)));
    const jawY = GONION.y + (CHIN.y - GONION.y) * k;
    return { u: t[0] * S, v: t[1] * S, w: smooth(jawY + 0.005, jawY - 0.016, p[1]) };
  };
  for (let f = 0; f < I.getCount(); f += 3) {
    const a = vert(I.getScalar(f)), b = vert(I.getScalar(f + 1)), c = vert(I.getScalar(f + 2));
    const d = (b.v - c.v) * (a.u - c.u) + (c.u - b.u) * (a.v - c.v);
    if (Math.abs(d) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a.u, b.u, c.u))), x1 = Math.min(S - 1, Math.ceil(Math.max(a.u, b.u, c.u)));
    const y0 = Math.max(0, Math.floor(Math.min(a.v, b.v, c.v))), y1 = Math.min(S - 1, Math.ceil(Math.max(a.v, b.v, c.v)));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const l1 = ((b.v - c.v) * (x + 0.5 - c.u) + (c.u - b.u) * (y + 0.5 - c.v)) / d;
        const l2 = ((c.v - a.v) * (x + 0.5 - c.u) + (a.u - c.u) * (y + 0.5 - c.v)) / d;
        const l3 = 1 - l1 - l2;
        if (l1 < -0.01 || l2 < -0.01 || l3 < -0.01) continue;
        mask[y * S + x] = l1 * a.w + l2 * b.w + l3 * c.w;
      }
  }
  return mask;
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(IN);
const headNode = doc.getRoot().listNodes().find((n) => n.getName() === "AvatarHead");
for (const mat of doc.getRoot().listMaterials()) {
  if (mat.getName() !== "AvatarHead") continue;
  const tex = mat.getBaseColorTexture();
  const { data, info } = await sharp(Buffer.from(tex.getImage())).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels, k = 1024 / W;

  // neck mask, softened so the beard fades out just under the jawline
  const rawNeck = neckMask(headNode, W);
  const neck8 = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) neck8[i] = Math.round(Math.min(1, Math.max(0, rawNeck[i])) * 255);
  const neck = await sharp(neck8, { raw: { width: W, height: H, channels: 1 } }).blur(4 * (W / 1024)).extractChannel(0).raw().toBuffer(); // force 1 channel

  // neck skin colour, sampled from clean skin below the beard and smoothed sideways (no streaks)
  const col = [];
  const sy0 = Math.round(790 / k), sy1 = Math.round(840 / k);
  for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, c = 0;
    for (let y = sy0; y < sy1; y++) { const i = (y * W + x) * C; r += data[i]; g += data[i + 1]; b += data[i + 2]; c++; }
    col.push([r / c, g / c, b / c]);
  }
  const R = Math.round(28 / k), skin = [];
  for (let x = 0; x < W; x++) {
    const acc = [0, 0, 0]; let c = 0;
    for (let j = Math.max(0, x - R); j <= Math.min(W - 1, x + R); j++) { acc[0] += col[j][0]; acc[1] += col[j][1]; acc[2] += col[j][2]; c++; }
    skin.push(acc.map((v) => v / c));
  }

  // 1. remove beard below the jawline
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = y * W + x, i = p * C;
      const amt = (neck[p] / 255) * regionMask(x * k, y * k);
      if (amt <= 0) continue;
      const s = skin[x], n = 0.97 + grain(x, y) * 0.06; // faint skin grain
      for (let ch = 0; ch < 3; ch++) data[i + ch] = Math.round(data[i + ch] * (1 - amt) + s[ch] * n * amt);
    }

  // 2. darken + densify what's left on the face
  const SKIN = 168;
  const hair = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = y * W + x, i = p * C;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const dark = Math.min(1, Math.max(0, (SKIN - lum) / 95));
      const grey = Math.min(1, Math.max(0, 1 - (data[i] - data[i + 2]) / 38)) * Math.min(1, Math.max(0, (225 - lum) / 70));
      hair[p] = Math.round(Math.max(dark, grey) * regionMask(x * k, y * k) * (1 - neck[p] / 255) * 255);
    }
  const dens = await sharp(Buffer.from(hair), { raw: { width: W, height: H, channels: 1 } }).blur(7 * (W / 1024)).extractChannel(0).raw().toBuffer();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = y * W + x, i = p * C;
      const region = regionMask(x * k, y * k) * (1 - neck[p] / 255);
      if (region <= 0) continue;
      const h = hair[p] / 255, d = dens[p] / 255;
      const fill = smooth(0.3, 0.6, d) * thicken * (0.55 + 0.45 * grain(x, y)) * region;
      const amt = Math.min(1, Math.max(h * darken, fill));
      if (amt <= 0) continue;
      const v = 0.55 + ((data[i] + data[i + 1] + data[i + 2]) / 765) * 0.6; // keep strand detail
      const tc = [26 * v, 20 * v, 17 * v];
      for (let ch = 0; ch < 3; ch++) data[i + ch] = Math.round(data[i + ch] * (1 - amt) + tc[ch] * amt);
    }

  const out = await sharp(data, { raw: { width: W, height: H, channels: C } }).jpeg({ quality: 92 }).toBuffer();
  tex.setImage(new Uint8Array(out));
  console.log(`beard: kept to the face, darkened ×${darken}, thickened ×${thicken}`);
}
await io.write(OUT, doc);
