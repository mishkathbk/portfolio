// Slim the jawline a little by pulling lower-face vertices toward the centre line.
// Only the band between the under-chin and the cheekbones is touched, and only the
// front of the head, so the ears, cheekbones and the neck seam with the body stay put.
//
// usage: node jaw.mjs in.glb out.glb [amount=0.03]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";

const [IN, OUT, AMOUNT = "0.03"] = process.argv.slice(2);
const amount = parseFloat(AMOUNT); // 0.05 = jaw up to 5% narrower

// heights in metres (MetaPerson rig: eyes ≈ 1.675, mouth ≈ 1.61, chin ≈ 1.57)
const Y0 = 1.555, Y1 = 1.59, Y2 = 1.62, Y3 = 1.655;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(IN);
let moved = 0;
for (const node of doc.getRoot().listNodes()) {
  if (node.getName() !== "AvatarHead" || !node.getMesh()) continue;
  for (const prim of node.getMesh().listPrimitives()) {
    const P = prim.getAttribute("POSITION");
    const v = [];
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, v);
      const [x, y, z] = v;
      // rises under the chin, full across the jaw, fades out toward the cheekbones
      const wy = smooth(Y0, Y1, y) * (1 - smooth(Y2, Y3, y));
      const wz = smooth(-0.035, 0.0, z); // front of the head only (not the back of the neck)
      const w = wy * wz;
      if (w <= 0) continue;
      v[0] = x * (1 - amount * w);
      P.setElement(i, v);
      moved++;
    }
  }
}
console.log(`jaw: adjusted ${moved} vertices by up to ${(amount * 100).toFixed(1)}%`);
await io.write(OUT, doc);
