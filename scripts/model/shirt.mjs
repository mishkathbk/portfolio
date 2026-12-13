// Recolour the avatar's T-shirt to a single solid colour.
// The original texture's light and shade (folds, seams) is kept and multiplied over the colour,
// so it still reads as real fabric.
//
// usage: node shirt.mjs in.glb out.glb [hex=#1c1b1f]
//   default: soft black — real black cotton is never pure #000; folds get deeper shadows and a faint sheen
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import sharp from "sharp";

const [IN, OUT, HEX = "#1c1b1f"] = process.argv.slice(2);
const base = [1, 3, 5].map((i) => parseInt(HEX.slice(i, i + 2), 16));
const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(IN);
for (const mat of doc.getRoot().listMaterials()) {
  if (mat.getName() !== "outfit_top") continue;
  const tex = mat.getBaseColorTexture();
  const { data, info } = await sharp(Buffer.from(tex.getImage())).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels;

  // average brightness, so shading is relative to the fabric's own mid-tone
  let sum = 0;
  for (let i = 0; i < W * H; i++) sum += (data[i * C] + data[i * C + 1] + data[i * C + 2]) / 3;
  const mean = sum / (W * H);

  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * C;
      const rel = ((data[i] + data[i + 1] + data[i + 2]) / 3) / mean;
      const shade = Math.min(1.8, Math.max(0.3, Math.pow(rel, 1.35))); // stronger contrast so folds read on dark fabric
      const sheen = Math.max(0, rel - 1.05) * 46;                       // raised folds catch a soft, slightly cool highlight
      const grain = 0.96 + hash(x, y) * 0.08;                           // faint cotton grain
      const cool = [0.95, 0.97, 1.05];
      for (let ch = 0; ch < 3; ch++) data[i + ch] = Math.max(0, Math.min(255, Math.round((base[ch] * shade + sheen * cool[ch]) * grain)));
    }

  const out = await sharp(data, { raw: { width: W, height: H, channels: C } }).jpeg({ quality: 92 }).toBuffer();
  tex.setImage(new Uint8Array(out));
  console.log(`shirt: solid ${HEX} on ${W}×${H} texture`);
}
await io.write(OUT, doc);
