// Bake an "arms down" pose into the model as its new rest pose.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';
const [IN, OUT] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(IN);
const root = doc.getRoot();
const nodes = root.listNodes();
const local = (n) => new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale()));
const world = new Map();
const computeWorld = () => { world.clear(); const walk = (n, pm) => { const w = pm.clone().multiply(local(n)); world.set(n, w); n.listChildren().forEach((c) => walk(c, w)); };
  for (const sc of root.listScenes()) sc.listChildren().forEach((n) => walk(n, new THREE.Matrix4())); };
computeWorld();
const oldWorld = new Map([...world].map(([k, v]) => [k, v.clone()]));
const byName = (s) => nodes.find((n) => n.getName() === s);
const wp = (n) => new THREE.Vector3().setFromMatrixPosition(world.get(n));
const wq = (n) => { const q = new THREE.Quaternion(); world.get(n).decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; };
for (const [side, sx] of [['Left', 1], ['Right', -1]]) {
  const arm = byName(side + 'Arm'), fore = byName(side + 'ForeArm');
  const cur = wp(fore).sub(wp(arm)).normalize();
  const want = new THREE.Vector3(0.2 * sx, -1, 0.04).normalize();
  const dW = new THREE.Quaternion().setFromUnitVectors(cur, want);
  const parent = nodes.find((n) => n.listChildren().includes(arm));
  const q = wq(parent).invert().multiply(dW).multiply(wq(arm));
  arm.setRotation(q.toArray());
  computeWorld();
  const fq = new THREE.Quaternion(...fore.getRotation()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.1));
  fore.setRotation(fq.toArray());
  computeWorld();
}
// re-skin every skinned primitive into the new pose
const skinCache = new Map();
for (const skin of root.listSkins()) {
  const joints = skin.listJoints(), ibmAcc = skin.getInverseBindMatrices();
  skinCache.set(skin, joints.map((j, i) => world.get(j).clone().multiply(new THREE.Matrix4().fromArray(ibmAcc.getElement(i, [])))));
}
for (const n of nodes) {
  const skin = n.getSkin(), mesh = n.getMesh(); if (!skin || !mesh) continue;
  const skinM = skinCache.get(skin);
  for (const p of mesh.listPrimitives()) {
    const P = p.getAttribute('POSITION'), Nn = p.getAttribute('NORMAL'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0');
    const cnt = P.getCount(), v = new THREE.Vector3(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3();
    const Ms = [];
    for (let i = 0; i < cnt; i++) {
      const j = J.getElement(i, []), w = W.getElement(i, []);
      M.set(0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0);
      const e = M.elements;
      for (let k = 0; k < 4; k++) if (w[k] > 0) { const s = skinM[j[k]].elements; for (let t = 0; t < 16; t++) e[t] += s[t] * w[k]; }
      Ms.push(M.clone());
      v.fromArray(P.getElement(i, [])).applyMatrix4(M); P.setElement(i, v.toArray());
      if (Nn) { N3.setFromMatrix4(M); v.fromArray(Nn.getElement(i, [])).applyMatrix3(N3).normalize(); Nn.setElement(i, v.toArray()); }
    }
    for (const t of p.listTargets()) {
      const tp = t.getAttribute('POSITION'); if (!tp) continue;
      for (let i = 0; i < cnt; i++) { N3.setFromMatrix4(Ms[i]); v.fromArray(tp.getElement(i, [])).applyMatrix3(N3); tp.setElement(i, v.toArray()); }
    }
  }
}
for (const skin of root.listSkins()) { const acc = skin.getInverseBindMatrices(); skin.listJoints().forEach((j, i) => acc.setElement(i, world.get(j).clone().invert().toArray())); }
await io.write(OUT, doc);
console.log('reposed');
