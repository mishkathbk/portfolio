// Dress the current avatar in the suit from another MetaPerson export of the same person.
// Keeps the current head (glasses, eyes, beard, jaw) and skeleton; swaps the outfit pieces
// (outfit_top / outfit_bottom / outfit_shoes) and the body for the suit export's `outfit` and
// matching `AvatarBody` (whose skin under the suit is already removed).
// Both exports share the MetaPerson skeleton; the suit one only sits a few mm higher
// (dress-shoe soles), so its geometry is shifted to match before binding to our bones.
//
// usage: node suit.mjs current.glb suit-export.glb out.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import * as THREE from "three";

const [CUR, SUIT, OUT] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const dst = await io.read(CUR);
const src = await io.read(SUIT);
const dRoot = dst.getRoot(), sRoot = src.getRoot();
const byName = (root, n) => root.listNodes().find((x) => x.getName() === n);
const worldPos = (node) => { const m = node.getWorldMatrix(); return [m[12], m[13], m[14]]; };

// vertical offset between the two skeletons (measured at the hips)
const dy = worldPos(byName(dRoot, "Hips"))[1] - worldPos(byName(sRoot, "Hips"))[1];
console.log(`suit: skeleton offset ${(dy * 1000).toFixed(1)} mm`);

// remove what the suit replaces
for (const n of ["outfit_top", "outfit_bottom", "outfit_shoes", "AvatarBody"]) {
  const node = byName(dRoot, n);
  if (!node) continue;
  const mesh = node.getMesh();
  node.dispose();
  if (mesh && mesh.listParents().every((p) => p === dRoot)) mesh.dispose();
}

const buffer = dRoot.listBuffers()[0];
const scene = dRoot.listScenes()[0];
const texCache = new Map();
const copyTex = (t) => {
  if (!t) return null;
  if (!texCache.has(t)) texCache.set(t, dst.createTexture(t.getName()).setImage(t.getImage().slice()).setMimeType(t.getMimeType()));
  return texCache.get(t);
};
const copyMaterial = (m) => {
  const n = dst.createMaterial(m.getName())
    .setBaseColorFactor(m.getBaseColorFactor()).setMetallicFactor(m.getMetallicFactor()).setRoughnessFactor(m.getRoughnessFactor())
    .setAlphaMode(m.getAlphaMode()).setAlphaCutoff(m.getAlphaCutoff()).setDoubleSided(m.getDoubleSided());
  if (m.getBaseColorTexture()) n.setBaseColorTexture(copyTex(m.getBaseColorTexture()));
  if (m.getNormalTexture()) n.setNormalTexture(copyTex(m.getNormalTexture())).setNormalScale(m.getNormalScale());
  if (m.getMetallicRoughnessTexture()) n.setMetallicRoughnessTexture(copyTex(m.getMetallicRoughnessTexture()));
  if (m.getOcclusionTexture()) n.setOcclusionTexture(copyTex(m.getOcclusionTexture()));
  return n;
};
const copyAccessor = (a, shiftY = false) => {
  const arr = a.getArray().slice();
  if (shiftY) for (let i = 1; i < arr.length; i += 3) arr[i] += dy;
  return dst.createAccessor().setType(a.getType()).setArray(arr).setNormalized(a.getNormalized()).setBuffer(buffer);
};

for (const name of ["outfit", "AvatarBody"]) {
  const sNode = byName(sRoot, name);
  const sMesh = sNode.getMesh(), sSkin = sNode.getSkin();
  const mesh = dst.createMesh(name);
  for (const sp of sMesh.listPrimitives()) {
    const p = dst.createPrimitive().setMode(sp.getMode());
    for (const sem of sp.listSemantics()) p.setAttribute(sem, copyAccessor(sp.getAttribute(sem), sem === "POSITION"));
    if (sp.getIndices()) p.setIndices(copyAccessor(sp.getIndices()));
    if (sp.getMaterial()) p.setMaterial(copyMaterial(sp.getMaterial()));
    mesh.addPrimitive(p);
  }
  // same joint order as the source skin, mapped onto our bones by name;
  // inverse bind matrices come from our skeleton's rest pose
  const skin = dst.createSkin(name + "_skin");
  const ibm = [];
  for (const sj of sSkin.listJoints()) {
    const j = byName(dRoot, sj.getName());
    if (!j) throw new Error(`bone ${sj.getName()} missing in current model`);
    skin.addJoint(j);
    ibm.push(...new THREE.Matrix4().fromArray(j.getWorldMatrix()).invert().toArray());
  }
  skin.setInverseBindMatrices(dst.createAccessor().setType("MAT4").setArray(new Float32Array(ibm)).setBuffer(buffer));
  skin.setSkeleton(byName(dRoot, "Hips"));
  const node = dst.createNode(name).setMesh(mesh).setSkin(skin);
  scene.addChild(node);
  console.log(`suit: added ${name} (${sMesh.listPrimitives()[0].getAttribute("POSITION").getCount()} verts, ${sSkin.listJoints().length} bones)`);
}

await io.write(OUT, dst);
