"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const MODEL_URL = process.env.NEXT_PUBLIC_MODEL_URL || "/models/mishkath.glb";

/** Facial expressions built from the model's ARKit blendshapes. */
export const EXPRESSIONS: Record<string, Record<string, number>> = {
  smile: { mouthSmileLeft: 0.75, mouthSmileRight: 0.75, cheekSquintLeft: 0.4, cheekSquintRight: 0.4, eyeSquintLeft: 0.3, eyeSquintRight: 0.3, browInnerUp: 0.25 },
  wow: { eyeWideLeft: 0.8, eyeWideRight: 0.8, browInnerUp: 0.9, browOuterUpLeft: 0.8, browOuterUpRight: 0.8, jawOpen: 0.35, mouthFunnel: 0.35 },
  wink: { eyeBlinkLeft: 1, mouthSmileLeft: 0.85, mouthSmileRight: 0.35, cheekSquintLeft: 0.6, browDownLeft: 0.3, browOuterUpRight: 0.4 },
  hmm: { browDownLeft: 0.55, browOuterUpRight: 0.65, mouthLeft: 0.45, mouthPressLeft: 0.3, eyeSquintLeft: 0.25 },
  laugh: { mouthSmileLeft: 1, mouthSmileRight: 1, jawOpen: 0.32, cheekSquintLeft: 0.7, cheekSquintRight: 0.7, eyeSquintLeft: 0.6, eyeSquintRight: 0.6, browInnerUp: 0.3 },
};

export type Reaction = { id: number; ex: keyof typeof EXPRESSIONS; tilt: number; until: number };

type ModelProps = {
  reaction: React.RefObject<Reaction | null>;
  onHit: () => void;
  onReady: () => void;
  reducedMotion: boolean;
};

const ANIMATED_BONES = ["Spine1", "Spine2", "Neck", "Neck1", "Head", "LeftEye", "RightEye", "LeftShoulder", "RightShoulder"];

/** Rotate an upper-arm bone so the arm hangs at the side instead of a T/A-pose. */
function lowerArm(bones: Record<string, THREE.Bone>, side: "Left" | "Right") {
  const arm = bones[side + "Arm"], fore = bones[side + "ForeArm"];
  if (!arm || !fore || !arm.parent) return;
  const sx = side === "Left" ? 1 : -1;
  const a = new THREE.Vector3(), f = new THREE.Vector3();
  arm.getWorldPosition(a);
  fore.getWorldPosition(f);
  const cur = f.sub(a).normalize();
  if (cur.y < -0.7) return; // model already exported with arms down
  const want = new THREE.Vector3(0.16 * sx, -1, 0.06).normalize();
  const dW = new THREE.Quaternion().setFromUnitVectors(cur, want);
  const pW = new THREE.Quaternion(); arm.parent.getWorldQuaternion(pW);
  const bW = new THREE.Quaternion(); arm.getWorldQuaternion(bW);
  arm.quaternion.copy(pW.invert().multiply(dW).multiply(bW));
  arm.updateMatrixWorld(true);
  fore.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.12));
}

function Model({ reaction, onHit, onReady, reducedMotion }: ModelProps) {
  const { scene } = useGLTF(MODEL_URL, false, true);
  const { camera, size, gl } = useThree();

  // One-time rig preparation (guarded so React StrictMode can't apply it twice)
  const rig = useMemo(() => {
    const bones: Record<string, THREE.Bone> = {};
    const morphs: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.frustumCulled = false;
        if (m.morphTargetDictionary) morphs.push(m);
        const mat = m.material as THREE.MeshStandardMaterial;
        if (/Cornea/i.test(m.name)) {
          m.visible = false;
        } else if (/Eyeball/i.test(m.name)) {
          // wet, glossy eye so it picks up catchlights from the key light
          mat.metalness = 0; mat.metalnessMap = null;
          mat.roughness = 0.6; mat.roughnessMap = null; // glossier eyes pick up the lilac rim lights as a purple sheen
          mat.envMapIntensity = 0.15; // strong reflections wash the dark iris out to grey
          // No shadows in this scene, so the lilac rim lights behind the head would hit the eyes
          // and tint them purple. Fade out any directional light coming from behind (view space z < 0).
          mat.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <lights_fragment_begin>",
              THREE.ShaderChunk.lights_fragment_begin.replace(
                "getDirectionalLightInfo( directionalLight, directLight );",
                "getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= smoothstep( -0.05, 0.45, directLight.direction.z );"
              )
            );
          };
          mat.needsUpdate = true;
        } else if (/glasses/i.test(m.name)) {
          // clear lenses: no metal, faint reflections so the eyes behind stay dark and visible
          mat.metalness = 0; mat.metalnessMap = null;
          mat.envMapIntensity = 0.12;
          mat.depthWrite = false;
          mat.needsUpdate = true;
        } else if (mat && "metalness" in mat) {
          // the export marks skin, hair and clothes as metal, which makes them grey and flat
          mat.metalness = 0;
          mat.metalnessMap = null;
          mat.envMapIntensity = /Head|Body/i.test(m.name) ? 0.8 : 0.6;
          mat.needsUpdate = true;
        }
      }
    });
    if (!scene.userData.prepared) {
      scene.updateMatrixWorld(true);
      lowerArm(bones, "Left");
      lowerArm(bones, "Right");
      const base: Record<string, THREE.Quaternion> = {};
      for (const n of ANIMATED_BONES) if (bones[n]) base[n] = bones[n].quaternion.clone();
      scene.userData.base = base;
      scene.userData.prepared = true;
    }
    scene.updateMatrixWorld(true);
    const head = new THREE.Vector3();
    bones.Head?.getWorldPosition(head);
    return { bones, morphs, base: scene.userData.base as Record<string, THREE.Quaternion>, head };
  }, [scene]);

  // Frame the camera so the face is always large and fully visible,
  // sitting in the upper-middle of the viewport (text goes under the chin).
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const faceCenter = rig.head.clone().add(new THREE.Vector3(0, 0.05, 0));
    // vertical span visible: face (~0.27m) takes ~34% of height, but never let the
    // face get wider than ~55% of the viewport on narrow/portrait screens
    // head-and-shoulders portrait: the face takes ~39% of the height, leaving shoulders and upper chest in view on desktop
    const visH = Math.max(0.27 / (aspect < 0.8 ? 0.36 : 0.39), 0.2 / 0.6 / aspect);
    const fov = 24;
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const faceScreenY = aspect < 0.8 ? 0.33 : 0.35; // fraction from top (leaves headroom under the nav)
    const look = faceCenter.clone().add(new THREE.Vector3(0, -(0.5 - faceScreenY) * visH, 0));
    cam.fov = fov;
    cam.near = 0.05; cam.far = 20;
    cam.position.set(look.x, look.y + 0.015, look.z + dist);
    cam.lookAt(look);
    cam.updateProjectionMatrix();
  }, [camera, size, rig]);

  useEffect(() => { onReady(); }, [onReady]);

  // Pointer tracking relative to the face position on screen
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, last: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      const p = pointer.current;
      if (r.bottom < 0 || e.clientY < r.top || e.clientY > r.bottom) return;
      const hp = rig.head.clone().project(camera);
      const hx = ((hp.x + 1) / 2) * r.width + r.left;
      const hy = ((1 - hp.y) / 2) * r.height + r.top;
      p.tx = THREE.MathUtils.clamp((e.clientX - hx) / (r.width * 0.5), -1, 1);
      p.ty = THREE.MathUtils.clamp((e.clientY - hy) / (r.height * 0.5), -1, 1);
      p.last = performance.now();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl, camera, rig]);

  const state = useRef({
    m: {} as Record<string, number>,
    tilt: 0,
    blinkIn: 1.5,
    blinkT: -1,
    wander: { x: 0, y: 0, t: 0 },
    t: 0,
    eye: { x: 0, y: 0 },        // where the eyes point (fast)
    head: { x: 0, y: 0 },       // where the head points (slow)
    sacc: { x: 0, y: 0, next: 1 }, // tiny idle eye flicks
    lastGaze: { x: 0, y: 0 },
  });

  const q = useMemo(() => new THREE.Quaternion(), []);
  const eul = useMemo(() => new THREE.Euler(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current, p = pointer.current, { bones, base, morphs } = rig;
    s.t += dt;
    const t = s.t;
    const rot = (name: string, x: number, y: number, z: number) => {
      const b = bones[name];
      if (!b || !base[name]) return;
      eul.set(x, y, z, "YXZ");
      b.quaternion.copy(base[name]).multiply(q.setFromEuler(eul));
    };

    // look around on its own when the pointer is idle (and on touch screens)
    if (performance.now() - p.last > 3500) {
      if (t > s.wander.t) s.wander = { x: (Math.random() - 0.5) * 0.9, y: (Math.random() - 0.5) * 0.45, t: t + 1.8 + Math.random() * 2.4 };
      p.tx = s.wander.x; p.ty = s.wander.y;
    }
    p.x = p.tx; p.y = p.ty;

    // micro-saccades: small quick eye flicks every so often
    if (!reducedMotion && t > s.sacc.next) {
      s.sacc.x = (Math.random() - 0.5) * 0.08;
      s.sacc.y = (Math.random() - 0.5) * 0.05;
      s.sacc.next = t + 0.5 + Math.random() * 1.6;
    }

    // eyes lead (fast), head follows (slow) — like a real person
    const ek1 = 1 - Math.exp(-dt * 22), hk = 1 - Math.exp(-dt * 3.2);
    s.eye.x += (p.tx + s.sacc.x - s.eye.x) * ek1;
    s.eye.y += (p.ty + s.sacc.y - s.eye.y) * ek1;
    s.head.x += (p.tx - s.head.x) * hk;
    s.head.y += (p.ty - s.head.y) * hk;

    // big glance → natural blink
    if (Math.hypot(p.tx - s.lastGaze.x, p.ty - s.lastGaze.y) > 0.55 && s.blinkT < 0) {
      s.blinkT = 0; s.blinkIn = 2 + Math.random() * 3;
    }
    s.lastGaze.x = p.tx; s.lastGaze.y = p.ty;

    const r = reaction.current;
    const active = r && performance.now() < r.until;
    const tiltTarget = active ? r!.tilt : 0;
    s.tilt += (tiltTarget - s.tilt) * (1 - Math.exp(-dt * 6));

    const br = reducedMotion ? 0 : Math.sin(t * 1.6);
    const sway = reducedMotion ? 0 : Math.sin(t * 0.7) * 0.015;
    const hx = s.head.x, hy = s.head.y;
    const yaw = hx * 0.5, pitch = hy * 0.28;
    rot("Spine1", br * 0.014, yaw * 0.08, sway * 0.5);
    rot("Spine2", br * 0.012, yaw * 0.1, 0);
    rot("Neck", pitch * 0.3, yaw * 0.3, s.tilt * 0.3);
    rot("Neck1", pitch * 0.2, yaw * 0.2, s.tilt * 0.2);
    rot("Head", pitch * 0.5 + br * 0.005, yaw * 0.4, s.tilt * 0.5 + sway);
    rot("LeftShoulder", 0, 0, br * 0.018);
    rot("RightShoulder", 0, 0, -br * 0.018);
    // eyes cover the remaining angle the head hasn't turned yet, clamped to a natural range
    const ex = THREE.MathUtils.clamp(s.eye.x - hx * 0.55, -0.95, 0.95), ey = THREE.MathUtils.clamp(s.eye.y - hy * 0.5, -0.85, 0.85);
    rot("LeftEye", ey * 0.2, ex * 0.3, 0);
    rot("RightEye", ey * 0.2, ex * 0.3, 0);
    p.x = ex; p.y = ey; // eyelid shapes below follow the eyes

    // eyelids follow the gaze
    const look: Record<string, number> = {
      eyeLookOutLeft: Math.max(0, p.x) * 0.5, eyeLookInRight: Math.max(0, p.x) * 0.5,
      eyeLookInLeft: Math.max(0, -p.x) * 0.5, eyeLookOutRight: Math.max(0, -p.x) * 0.5,
      eyeLookDownLeft: Math.max(0, p.y) * 0.6, eyeLookDownRight: Math.max(0, p.y) * 0.6,
      eyeLookUpLeft: Math.max(0, -p.y) * 0.5, eyeLookUpRight: Math.max(0, -p.y) * 0.5,
    };

    // natural blinking
    s.blinkIn -= dt;
    if (s.blinkIn <= 0 && s.blinkT < 0) { s.blinkT = 0; s.blinkIn = 2 + Math.random() * 3.5; }
    let blink = 0;
    if (s.blinkT >= 0) {
      s.blinkT += dt;
      blink = Math.sin(Math.min(s.blinkT / 0.16, 1) * Math.PI);
      if (s.blinkT > 0.16) s.blinkT = -1;
    }

    const target = active ? EXPRESSIONS[r!.ex] : {};
    const names = new Set([...Object.keys(target), ...Object.keys(s.m), ...Object.keys(look), "eyeBlinkLeft", "eyeBlinkRight"]);
    const ek = 1 - Math.exp(-dt * 10);
    for (const n of names) {
      const cur = s.m[n] ?? 0;
      s.m[n] = cur + ((target[n] ?? 0) - cur) * ek;
      let v = s.m[n] + (look[n] ?? 0);
      if (n === "eyeBlinkLeft" || n === "eyeBlinkRight") v = Math.max(v, blink);
      v = Math.min(1, v);
      for (const mesh of morphs) {
        const i = mesh.morphTargetDictionary![n];
        if (i !== undefined) mesh.morphTargetInfluences![i] = v;
      }
    }
  });

  return (
    <>
    <Lighting head={rig.head} pointer={pointer} />
    <primitive
      object={scene}
      onClick={(e: { stopPropagation: () => void }) => { e.stopPropagation(); onHit(); }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    />
    </>
  );
}

/** Studio lighting rig placed around the head: warm key, soft fill, lilac rims and a hair light. */
function Lighting({ head, pointer }: { head: THREE.Vector3; pointer: React.RefObject<{ x: number; y: number }> }) {
  const { gl, scene } = useThree();
  const key = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.copy(head);
    return o;
  }, [head]);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.75; // soft room bounce does most of the ambient work
    scene.add(target);
    return () => { env.dispose(); pmrem.dispose(); scene.remove(target); };
  }, [gl, scene, target]);

  // the key light drifts a little with the cursor, like a hand-held softbox
  useFrame(() => {
    const l = key.current, p = pointer.current;
    if (!l || !p) return;
    l.position.set(head.x - 1.2 + p.x * 0.15, head.y + 0.8 - p.y * 0.1, head.z + 1.8);
  });

  const at = (x: number, y: number, z: number) => [head.x + x, head.y + y, head.z + z] as [number, number, number];
  return (
    <>
      {/* key: soft, slightly warm daylight from front-left */}
      <directionalLight ref={key} color="#fff3e6" intensity={1.35} position={at(-1.2, 0.8, 1.8)} target={target} />
      {/* fill: gentle neutral from the right so the shadow side isn't muddy */}
      <directionalLight color="#eef0ff" intensity={0.45} position={at(1.6, 0.1, 1.4)} target={target} />
      {/* faint neutral rim so the silhouette separates from the backdrop */}
      <directionalLight color="#e4e2ff" intensity={0.7} position={at(-1.2, 0.6, -1.4)} target={target} />
      <directionalLight color="#e4e2ff" intensity={0.5} position={at(1.3, 0.4, -1.3)} target={target} />
      <hemisphereLight args={["#f4f1ff", "#2a2230", 0.3]} />
    </>
  );
}

export default function Avatar(props: { reaction: React.RefObject<Reaction | null>; onHit: () => void; onReady: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    // stop rendering when scrolled out of view
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }}
        camera={{ fov: 24, position: [0, 1.6, 1.6] }}
        aria-label="Interactive 3D avatar of Mishkath. Click to make him react."
      >
        <Suspense fallback={null}>
          <Model {...props} reducedMotion={reducedMotion} />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload(MODEL_URL, false, true);
