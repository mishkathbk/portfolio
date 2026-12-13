// Paint a dark-brown iris onto the eyeball texture.
// The iris is the brown ring around the pupil (out to ~56px on a 512px texture);
// everything beyond it is sclera and is left untouched so the whites stay white.
// The ring is repainted dark brown with radial fibres and a darker limbal edge.
//
// usage: node darkeye.mjs in.glb out.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import sharp from "sharp";

const [IN, OUT] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(IN);

const PUPIL = 24 / 512;  // pupil radius as a fraction of texture width
const IRIS = 57 / 512;   // outer edge of the iris — beyond this is the white of the eye
const FEATHER = 5 / 512;

// cheap deterministic angular noise for iris fibres
const fib = (a) =>
  0.5 + 0.22 * Math.sin(a * 37) + 0.14 * Math.sin(a * 91 + 1.3) + 0.1 * Math.sin(a * 173 + 4.1) + 0.06 * Math.sin(a * 311 + 2.2);

const done = new Set();
for (const m of doc.getRoot().listMaterials()) {
  if (!/Eyeball/.test(m.getName())) continue;
  const t = m.getBaseColorTexture();
  if (!t || done.has(t)) continue;
  done.add(t);

  const { data, info } = await sharp(Buffer.from(t.getImage())).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels;

  // pupil centre = centroid of near-black pixels in the eyeball part of the atlas
  let sx = 0, sy = 0, n = 0;
  for (let y = Math.floor(H * 0.3); y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * C;
      if (data[i] + data[i + 1] + data[i + 2] < 30) { sx += x; sy += y; n++; }
    }
  const cx = sx / n, cy = sy / n;
  const rP = PUPIL * W, rI = IRIS * W, fe = FEATHER * W;
  console.log(`${m.getName()}: centre ${cx.toFixed(1)},${cy.toFixed(1)} iris r=${rI.toFixed(0)}px`);

  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > rI + fe) continue;
      const i = (y * W + x) * C;
      const a = Math.atan2(y - cy, x - cx);
      const u = Math.min(1, Math.max(0, (d - rP) / (rI - rP))); // 0 at pupil edge → 1 at limbus

      // base dark brown, a touch warmer/lighter mid-iris, darkest at the limbal ring
      let r = 52, g = 32, b = 20;
      const collarette = Math.exp(-((u - 0.35) ** 2) / 0.02) * 0.35;
      const limbal = Math.pow(u, 6) * 0.75;
      const shade = (0.62 + 0.5 * fib(a + u * 0.6) * (0.6 + u * 0.4) + collarette) * (1 - limbal);
      r *= shade; g *= shade; b *= shade;
      if (d < rP + 2) { const k = Math.max(0, (d - rP + 2) / 4); r *= k; g *= k; b *= k; } // soft pupil edge

      const w = d <= rI ? 1 : 1 - (d - rI) / fe; // blend into sclera
      data[i] = Math.round(data[i] * (1 - w) + r * w);
      data[i + 1] = Math.round(data[i + 1] * (1 - w) + g * w);
      data[i + 2] = Math.round(data[i + 2] * (1 - w) + b * w);
    }

  const out = await sharp(data, { raw: { width: W, height: H, channels: C } }).jpeg({ quality: 92 }).toBuffer();
  t.setImage(new Uint8Array(out));
}
await io.write(OUT, doc);
