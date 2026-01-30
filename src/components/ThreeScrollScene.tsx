import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, useGLTF } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Vec3 = [number, number, number];
type Mode = "diagonal" | "zoom" | "horizontal" | "vertical" | "topToBottom";

type Scene = {
  id: string;
  mode: Mode;
  planePos: Vec3;
  planeScale: number;
  camPos: Vec3;
  camLook: Vec3;
  camFov: number;
};

const MODEL_URL = "/models/paperplane.glb";

/**
 * THIS is the “white reference image” pose.
 * We keep this pose ALWAYS while moving.
 * If your model looks flipped/sideways, change these numbers only.
 */
const FIXED_PLANE_POSE = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-0.25, 1.05, 0.18) // pitch, yaw, roll
);

/**
 * Local model correction (keeps model looking right without changing animation)
 * If your GLB loads rotated (very common), adjust this ONLY.
 */
const MODEL_LOCAL_ROT: Vec3 = [Math.PI,0,0];
const MODEL_LOCAL_SCALE = 1.0; // if too big/small, change this

function clamp01(x: number) {
  return Math.max(0, Math.min(1, x));
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function v3(a: Vec3) {
  return new THREE.Vector3(a[0], a[1], a[2]);
}

// ✅ Initial position is BELOW navbar (near your “PaperPlane” area)
const SCENES: Scene[] = [
  {
    id: "home",
    mode: "diagonal",
    planePos: [-2.8, 1.75, 1.2], // below navbar
    planeScale: 2.0,
    camPos: [0, 1.15, 10.2],
    camLook: [0, 0.9, 0],
    camFov: 45,
  },
  {
    id: "about",
    mode: "zoom",
    planePos: [2.2, 1.0, -0.8],
    planeScale: 2.15,
    camPos: [0.8, 1.15, 9.6],
    camLook: [0.4, 0.7, 0],
    camFov: 48,
  },
  {
    id: "projects",
    mode: "horizontal",
    planePos: [-5.6, 0.5, 0.8],
    planeScale: 2.05,
    camPos: [0, 0.85, 10.8],
    camLook: [0, 0.25, 0],
    camFov: 46,
  },
  {
    id: "services",
    mode: "vertical",
    planePos: [2.6, 4.0, -0.4],
    planeScale: 2.15,
    camPos: [0.8, 1.0, 10.0],
    camLook: [0.2, 0.2, 0],
    camFov: 47,
  },
  {
    id: "contact",
    mode: "topToBottom",
    planePos: [0.0, -3.8, 0.7],
    planeScale: 2.30,
    camPos: [0, 0.6, 11.8],
    camLook: [0, -0.8, 0],
    camFov: 44,
  },
];

// Position-only motion offsets (pose stays fixed)
function modeOffset(mode: Mode, t: number) {
  const e = easeInOutCubic(t);
  const s = Math.sin(t * Math.PI);

  switch (mode) {
    case "diagonal": {
  const e = easeInOutCubic(t);

  // move across screen but not crazy
  const x = lerp(-2.5, 5.5, e);      // left -> right
  const y = lerp(0.8, -2.2, e);      // top -> bottom

  // wave wiggle
  const wiggleY = Math.sin(t * Math.PI * 3) * 0.25;
  const wiggleZ = Math.sin(t * Math.PI * 2) * 0.12;

  return new THREE.Vector3(x, y + wiggleY, wiggleZ);
}
//     case "diagonal": {
//   const e = easeInOutCubic(t);

//   // start at top-left, end at bottom-right with smooth wave
//   const x = lerp(-6.5, 6.5, e);          // left -> right
//   const y = lerp(3.2, -3.2, e);          // top -> bottom

//   // wave wiggle while moving (like airplane wake)
//   const wiggle = Math.sin(t * Math.PI * 3) * 0.45;  // 3 waves
//   const z = Math.sin(t * Math.PI * 2) * 0.25;       // depth sway

//   return new THREE.Vector3(x, y + wiggle, z);
// }
    // case "diagonal": {
    //   // up-left then sweep down-right (wave-like)
    //   const t1 = Math.min(1, t * 2);
    //   const t2 = Math.max(0, (t - 0.5) * 2);

    //   return new THREE.Vector3(
    //     -1.0 * easeInOutCubic(t1) + 1.3 * easeInOutCubic(t2),
    //      0.9 * easeInOutCubic(t1) - 1.2 * easeInOutCubic(t2),
    //      0.22 * e
    //   );
    // }
    case "zoom":
      return new THREE.Vector3(0.0, 0.12 * s, -1.1 * e);
    case "horizontal":
      return new THREE.Vector3(1.25 * e, 0.10 * s, 0.12 * s);
    case "vertical":
      return new THREE.Vector3(0.10 * s, -1.5 * e, 0.10 * s);
    case "topToBottom":
      return new THREE.Vector3(0.0, -1.7 * e, 0.08 * s);
  }
}

function PlaneModel({ mouse }: { mouse: { x: number; y: number } }) {
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const gltf = useGLTF(MODEL_URL);

  const progress = useRef(0);

  const curPos = useRef(new THREE.Vector3());
  const curScale = useRef(1);

  const curCamPos = useRef(v3(SCENES[0].camPos));
  const curLook = useRef(v3(SCENES[0].camLook));

  const targets = useMemo(() => {
    return SCENES.map((s) => ({
      pos: v3(s.planePos),
      scale: s.planeScale,
      camPos: v3(s.camPos),
      look: v3(s.camLook),
      fov: s.camFov,
      mode: s.mode,
    }));
  }, []);

  useEffect(() => {
    const root = document.querySelector("#scrollRoot");
    if (!root) return;

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: () => `+=${(root as HTMLElement).scrollHeight - window.innerHeight}`,
        scrub: 1,
        invalidateOnRefresh: true,
      },
    });

    const state = { s: 0 };

    tl.to(state, {
      s: SCENES.length - 1,
      onUpdate: () => {
        progress.current = state.s / (SCENES.length - 1);
      },
    });

    ScrollTrigger.refresh();

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  useFrame((state, delta) => {
    if (!group.current) return;

    const n = targets.length;
    const total = clamp01(progress.current) * (n - 1);
    const i = Math.floor(total);
    const t = total - i;

    const a = targets[Math.min(i, n - 1)];
    const b = targets[Math.min(i + 1, n - 1)];

    // ✅ POSITION animation only
    const pos = a.pos.clone().lerp(b.pos, t).add(modeOffset(a.mode, t));
    const scale = lerp(a.scale, b.scale, t);

    // camera
    const camPos = a.camPos.clone().lerp(b.camPos, t);
    const look = a.look.clone().lerp(b.look, t);
    const fov = lerp(a.fov, b.fov, t);

    const k = 1 - Math.pow(0.001, delta);

    // small drift + mouse parallax
   // small drift
const idle = Math.sin(state.clock.elapsedTime * 1.25) * 0.02;

// mouse-driven horizontal movement
const px = mouse.x * 0.8;   // horizontal move strength
const py = mouse.y * 0.25;  // small vertical response

// shake (micro jitter)
const tShake = state.clock.elapsedTime;
const shake = (Math.abs(mouse.x) + Math.abs(mouse.y)) * 0.12;

const shakeX = Math.sin(tShake * 28) * shake * 0.06;
const shakeY = Math.cos(tShake * 24) * shake * 0.05;
const shakeZ = Math.sin(tShake * 18) * shake * 0.04;

// final target position = scroll path + mouse move + shake
curPos.current.lerp(
  new THREE.Vector3(
    pos.x + px + shakeX,
    pos.y + py + idle + shakeY,
    pos.z + shakeZ
  ),
  k
);
    curScale.current += (scale - curScale.current) * k;

    group.current.position.copy(curPos.current);
    group.current.scale.setScalar(curScale.current);

    // ✅ keep same pose like your white reference image
    group.current.quaternion.copy(FIXED_PLANE_POSE);
    // rotate slightly toward cursor direction (keeps front look)
group.current.rotation.y += (mouse.x * 0.18 - group.current.rotation.y) * k;
group.current.rotation.x += (-mouse.y * 0.10 - group.current.rotation.x) * k;

    // tiny banking only (doesn't change the “reference” pose)
    group.current.rotation.z += (mouse.x * 0.08 - group.current.rotation.z) * k;

    curCamPos.current.lerp(camPos, k);
    curLook.current.lerp(look, k);

    camera.position.copy(curCamPos.current);
    camera.lookAt(curLook.current);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });

  return (
    <group ref={group}>
      <group rotation={MODEL_LOCAL_ROT as any} scale={MODEL_LOCAL_SCALE}>
        <primitive object={gltf.scene} />
      </group>
    </group>
  );
}

export default function ThreeScrollScene({ mouse }: { mouse: { x: number; y: number } }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false }}
      camera={{ position: [0, 1.15, 10.2], fov: 45 }}
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 8, 6]} intensity={1.2} />
      <pointLight position={[-6, -4, -4]} intensity={0.35} />
      <Environment preset="city" />
      <PlaneModel mouse={mouse} />
    </Canvas>
  );
}

//useGLTF.preload(MODEL_URL);
useGLTF.preload("/models/paperplane.glb");


// import React, { useEffect, useMemo, useRef } from "react";
// import * as THREE from "three";
// import { Canvas, useFrame, useThree } from "@react-three/fiber";
// import { Environment, useGLTF } from "@react-three/drei";
// import gsap from "gsap";
// import { ScrollTrigger } from "gsap/ScrollTrigger";

// gsap.registerPlugin(ScrollTrigger);

// type Vec3 = [number, number, number];

// type Mode = "diagonal" | "zoom" | "horizontal" | "vertical" | "topToBottom";

// type Scene = {
//   id: string;
//   mode: Mode;
//   planePos: Vec3;
//   planeRot: Vec3; // radians
//   planeScale: number;
//   camPos: Vec3;
//   camLook: Vec3;
//   camFov: number;
// };

// // -------- helpers ----------
// function clamp01(x: number) {
//   return Math.max(0, Math.min(1, x));
// }
// function lerp(a: number, b: number, t: number) {
//   return a + (b - a) * t;
// }
// function easeInOutCubic(t: number) {
//   return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// }
// function v3(a: Vec3) {
//   return new THREE.Vector3(a[0], a[1], a[2]);
// }
// function qFromEuler(e: Vec3) {
//   return new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2]));
// }

// // ✅ IMPORTANT: initial position is BELOW navbar now
// const SCENES: Scene[] = [
//   {
//     id: "home",
//     mode: "diagonal",
//     // start below navbar (center-ish)
//     planePos: [-0.2, 1.25, 1.6],
//     // keep your GLB default look: set rotation 0,0,0 (change only if model sideways)
//     planeRot: [0, 0, 0],
//     planeScale: 1.15,
//     camPos: [0, 1.05, 10.2],
//     camLook: [0, 0.8, 0],
//     camFov: 45,
//   },
//   {
//     id: "about",
//     mode: "zoom",
//     planePos: [2.6, 0.6, -0.8],
//     planeRot: [0, 0, 0],
//     planeScale: 1.35,
//     camPos: [0.8, 1.1, 9.6],
//     camLook: [0.5, 0.6, 0],
//     camFov: 48,
//   },
//   {
//     id: "projects",
//     mode: "horizontal",
//     planePos: [-5.6, 0.2, 0.8],
//     planeRot: [0, 0, 0],
//     planeScale: 1.05,
//     camPos: [0, 0.8, 10.8],
//     camLook: [0, 0.2, 0],
//     camFov: 46,
//   },
//   {
//     id: "services",
//     mode: "vertical",
//     planePos: [2.6, 4.0, -0.4],
//     planeRot: [0, 0, 0],
//     planeScale: 1.15,
//     camPos: [0.8, 1.0, 10.0],
//     camLook: [0.2, 0.2, 0],
//     camFov: 47,
//   },
//   {
//     id: "contact",
//     mode: "topToBottom",
//     planePos: [0.0, -3.8, 0.7],
//     planeRot: [0, 0, 0],
//     planeScale: 0.95,
//     camPos: [0, 0.6, 11.8],
//     camLook: [0, -0.8, 0],
//     camFov: 44,
//   },
// ];

// // Dora/Apple style motion offsets (ONLY positions, keeps your model look)
// function modeOffset(mode: Mode, t: number) {
//   const e = easeInOutCubic(t);
//   const s = Math.sin(t * Math.PI);

//   switch (mode) {
//     case "diagonal": {
//       // below navbar -> go up-left -> sweep down-right
//       const t1 = Math.min(1, t * 2);
//       const t2 = Math.max(0, (t - 0.5) * 2);

//       return new THREE.Vector3(
//         -0.9 * easeInOutCubic(t1) + 1.2 * easeInOutCubic(t2), // left then right
//          0.9 * easeInOutCubic(t1) - 1.1 * easeInOutCubic(t2), // up then down
//          0.25 * e
//       );
//     }
//     case "zoom":
//       // push towards camera (negative z) then relax
//       return new THREE.Vector3(0.0, 0.18 * s, -1.0 * e);
//     case "horizontal":
//       return new THREE.Vector3(1.2 * e, 0.10 * s, 0.15 * s);
//     case "vertical":
//       return new THREE.Vector3(0.10 * s, -1.4 * e, 0.12 * s);
//     case "topToBottom":
//       return new THREE.Vector3(0.0, -1.6 * e, 0.10 * s);
//   }
// }

// function PlaneModel({ mouse }: { mouse: { x: number; y: number } }) {
//   const group = useRef<THREE.Group>(null);
//   const { camera } = useThree();

//   // ✅ use your existing GLB (keep filename exactly)
//   const gltf = useGLTF("/models/paperplane.glb");

//   const progress = useRef(0);

//   const curPos = useRef(new THREE.Vector3());
//   const curQuat = useRef(new THREE.Quaternion());
//   const curScale = useRef(1);

//   const curCamPos = useRef(v3(SCENES[0].camPos));
//   const curLook = useRef(v3(SCENES[0].camLook));

//   const targets = useMemo(() => {
//     return SCENES.map((s) => ({
//       pos: v3(s.planePos),
//       quat: qFromEuler(s.planeRot),
//       scale: s.planeScale,
//       camPos: v3(s.camPos),
//       look: v3(s.camLook),
//       fov: s.camFov,
//       mode: s.mode,
//     }));
//   }, []);

//   useEffect(() => {
//     const root = document.querySelector("#scrollRoot");
//     if (!root) return;

//     const tl = gsap.timeline({
//       defaults: { ease: "none" },
//       scrollTrigger: {
//         trigger: root,
//         start: "top top",
//         end: () => `+=${(root as HTMLElement).scrollHeight - window.innerHeight}`,
//         scrub: 1,
//         invalidateOnRefresh: true,
//       },
//     });

//     const state = { s: 0 };

//     tl.to(state, {
//       s: SCENES.length - 1,
//       onUpdate: () => {
//         progress.current = state.s / (SCENES.length - 1);
//       },
//     });

//     ScrollTrigger.refresh();

//     return () => {
//       tl.scrollTrigger?.kill();
//       tl.kill();
//     };
//   }, []);

//   useFrame((state, delta) => {
//     if (!group.current) return;

//     const n = targets.length;
//     const total = clamp01(progress.current) * (n - 1);
//     const i = Math.floor(total);
//     const t = total - i;

//     const a = targets[Math.min(i, n - 1)];
//     const b = targets[Math.min(i + 1, n - 1)];

//     const pos = a.pos.clone().lerp(b.pos, t).add(modeOffset(a.mode, t));
//     const quat = a.quat.clone().slerp(b.quat, t);
//     const scale = lerp(a.scale, b.scale, t);

//     const camPos = a.camPos.clone().lerp(b.camPos, t);
//     const look = a.look.clone().lerp(b.look, t);
//     const fov = lerp(a.fov, b.fov, t);

//     // cinematic damping
//     const k = 1 - Math.pow(0.001, delta);

//     // small parallax only (doesn't change model look)
//     const idle = Math.sin(state.clock.elapsedTime * 1.4) * 0.02;
//     const px = mouse.x * 0.10;
//     const py = mouse.y * 0.08;

//     curPos.current.lerp(new THREE.Vector3(pos.x + px, pos.y + py + idle, pos.z), k);
//     curQuat.current.slerp(quat, k);
//     curScale.current += (scale - curScale.current) * k;

//     group.current.position.copy(curPos.current);
//     group.current.quaternion.copy(curQuat.current);

//     // gentle banking (aero feel), small so your uploaded pose stays
//     group.current.rotation.z += (mouse.x * 0.12 - group.current.rotation.z) * k;

//     group.current.scale.setScalar(curScale.current);

//     curCamPos.current.lerp(camPos, k);
//     curLook.current.lerp(look, k);

//     camera.position.copy(curCamPos.current);
//     camera.lookAt(curLook.current);
//     (camera as THREE.PerspectiveCamera).fov = fov;
//     camera.updateProjectionMatrix();
//   });

//   return (
//     <group ref={group}>
//       <primitive object={gltf.scene} />
//     </group>
//   );
// }

// export default function ThreeScrollScene({ mouse }: { mouse: { x: number; y: number } }) {
//   return (
//     <Canvas
//       dpr={[1, 1.75]}
//       gl={{ antialias: true, alpha: false }}
//       camera={{ position: [0, 1.05, 10.2], fov: 45 }}
//     >
//       <ambientLight intensity={0.45} />
//       <directionalLight position={[6, 8, 6]} intensity={1.2} />
//       <pointLight position={[-6, -4, -4]} intensity={0.35} />
//       <Environment preset="city" />
//       <PlaneModel mouse={mouse} />
//     </Canvas>
//   );
// }

// useGLTF.preload("/models/paperplane.glb");



// import React, { useEffect, useMemo, useRef } from "react";
// import * as THREE from "three";
// import { Canvas, useFrame, useThree } from "@react-three/fiber";
// import { Environment, useGLTF } from "@react-three/drei";
// import gsap from "gsap";
// import { ScrollTrigger } from "gsap/ScrollTrigger";

// gsap.registerPlugin(ScrollTrigger);

// type Vec3 = [number, number, number];

// type Scene = {
//   id: string;
//   mode: "diagonal" | "zoom" | "horizontal" | "vertical" | "topToBottom";
//   planePos: Vec3;
//   planeRot: Vec3; // radians
//   planeScale: number;
//   camPos: Vec3;
//   camLook: Vec3;
// };

// const SCENES: Scene[] = [
//   // HOME: start left-top -> move diagonal to opposite side (Apple/Dora feel)
//   {
//     id: "home",
//     mode: "diagonal",
//     planePos: [-6, 3.5, 0],
//     planeRot: [0.15, 0.9, 0.1],
//     planeScale: 1.15,
//     camPos: [0, 0.8, 10.5],
//     camLook: [0, 0.2, 0],
//   },
//   // ABOUT: zoom in + slight tilt
//   {
//     id: "about",
//     mode: "zoom",
//     planePos: [5.8, -3.2, -1.2],
//     planeRot: [-0.05, 2.2, -0.2],
//     planeScale: 1.35,
//     camPos: [1.0, 1.1, 9.6],
//     camLook: [1.0, 0.2, 0],
//   },
//   // PROJECTS: horizontal sweep
//   {
//     id: "projects",
//     mode: "horizontal",
//     planePos: [-5.8, -0.2, 0.8],
//     planeRot: [0.18, 1.35, 0.25],
//     planeScale: 1.05,
//     camPos: [0, 0.6, 10.8],
//     camLook: [0, 0, 0],
//   },
//   // SERVICES: vertical drop
//   {
//     id: "services",
//     mode: "vertical",
//     planePos: [3.4, 3.8, -0.4],
//     planeRot: [0.22, 0.55, -0.25],
//     planeScale: 1.15,
//     camPos: [0.8, 0.9, 10.0],
//     camLook: [0.3, 0.2, 0],
//   },
//   // CONTACT: top to bottom finish
//   {
//     id: "contact",
//     mode: "topToBottom",
//     planePos: [0.0, -4.4, 0.7],
//     planeRot: [0.08, 0.95, 0.06],
//     planeScale: 0.95,
//     camPos: [0, 0.6, 11.8],
//     camLook: [0, -0.8, 0],
//   },
// ];

// function clamp01(x: number) {
//   return Math.max(0, Math.min(1, x));
// }

// function lerp(a: number, b: number, t: number) {
//   return a + (b - a) * t;
// }

// function v3(a: Vec3) {
//   return new THREE.Vector3(a[0], a[1], a[2]);
// }

// function qFromEuler(e: Vec3) {
//   return new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2]));
// }

// // Dora-style per-section motion “mode”
// function modeOffset(mode: Scene["mode"], t: number) {
//   // t 0..1
//   const s = Math.sin(t * Math.PI); // smooth arc
//   switch (mode) {
//     case "diagonal":
//       return new THREE.Vector3(0.0, 0.35 * s, 0.20 * s);
//     case "zoom":
//       return new THREE.Vector3(0.0, 0.20 * s, -0.70 * s);
//     case "horizontal":
//       return new THREE.Vector3(0.80 * s, 0.10 * s, 0.12 * s);
//     case "vertical":
//       return new THREE.Vector3(0.10 * s, -0.85 * s, 0.12 * s);
//     case "topToBottom":
//     //   return new THREE.Vector3(0.0, -1.00 * s, 0.10 * s);
//     // first half: go up-left, second half: sweep down-right
// const t1 = Math.min(1, t * 2);
// const t2 = Math.max(0, (t - 0.5) * 2);

// return new THREE.Vector3(
// -0.9 * easeInOutCubic(t1) + 1.2 * easeInOutCubic(t2),  // left then right
//    0.9 * easeInOutCubic(t1) - 1.1 * easeInOutCubic(t2),  // up then down
//    0.25 * e                                              // subtle depth
// );
//   }
// }

// function PlaneModel({ mouse }: { mouse: { x: number; y: number } }) {
//   const group = useRef<THREE.Group>(null);
//   const { camera } = useThree();

//   // IMPORTANT: put your model at public/models/paperplane.glb
//   const gltf = useGLTF("/models/paperplane.glb");

//   // Scroll-driven master progress (0..1)
//   const progress = useRef(0);

//   // Smooth state
//   const curPos = useRef(new THREE.Vector3());
//   const curQuat = useRef(new THREE.Quaternion());
//   const curScale = useRef(1);

//   const curCamPos = useRef(new THREE.Vector3(...SCENES[0].camPos));
//   const curLook = useRef(new THREE.Vector3(...SCENES[0].camLook));

//   const targets = useMemo(() => {
//     return SCENES.map((s) => ({
//       pos: v3(s.planePos),
//       quat: qFromEuler(s.planeRot),
//       scale: s.planeScale,
//       camPos: v3(s.camPos),
//       look: v3(s.camLook),
//       mode: s.mode,
//     }));
//   }, []);

//   useEffect(() => {
//   const root = document.querySelector("#scrollRoot");
//   if (!root) return;

//   const tl = gsap.timeline({
//     defaults: { ease: "none" },
//     scrollTrigger: {
//       trigger: root,
//       start: "top top",
//       end: () => `+=${root.scrollHeight - window.innerHeight}`,
//       scrub: 1,
//       invalidateOnRefresh: true,
//     },
//   });

//   // Animate a single number 0..(SCENES.length-1)
//   const state = { s: 0 };

//   tl.to(state, {
//     s: SCENES.length - 1,
//     onUpdate: () => {
//       progress.current = state.s / (SCENES.length - 1);
//     },
//   });

  // IMPORTANT: refresh after layout
//   ScrollTrigger.refresh();

//   return () => {
//     tl.scrollTrigger?.kill();
//     tl.kill();
//   };
// }, []);

//   useEffect(() => {
//     // One timeline controlling progress based on scroll across the whole page height
//     const st = ScrollTrigger.create({
//       trigger: document.documentElement,
//       start: "top top",
//       end: "bottom bottom",
//       scrub: 1,
//       onUpdate: (self) => (progress.current = self.progress),
//     });

//     return () => st.kill();
//   }, []);

//   useFrame((state, delta) => {
//     if (!group.current) return;

//     const n = targets.length;
//     const total = clamp01(progress.current) * (n - 1);
//     const i = Math.floor(total);
//     const t = total - i;

//     const a = targets[Math.min(i, n - 1)];
//     const b = targets[Math.min(i + 1, n - 1)];

//     // Base interpolation
//     const pos = a.pos.clone().lerp(b.pos, t);
//     const quat = a.quat.clone().slerp(b.quat, t);
//     const scale = lerp(a.scale, b.scale, t);

//     // Add Dora-style arc offsets per section
//     pos.add(modeOffset(a.mode, t));

//     // Add mouse parallax + subtle idle
//     const idle = Math.sin(state.clock.elapsedTime * 1.6) * 0.04;
//     const px = mouse.x * 0.18;
//     const py = mouse.y * 0.14;

//     // Cinematic damping
//     const k = 1 - Math.pow(0.001, delta);

//     curPos.current.lerp(new THREE.Vector3(pos.x + px, pos.y + py + idle, pos.z), k);
//     curQuat.current.slerp(quat, k);
//     curScale.current += (scale - curScale.current) * k;

//     group.current.position.copy(curPos.current);
//     group.current.quaternion.copy(curQuat.current);

//     // banking feel
//     group.current.rotation.z += (mouse.x * 0.25 - group.current.rotation.z) * k;

//     group.current.scale.setScalar(curScale.current);

//     // Camera interpolation (also damped)
//     const camPos = a.camPos.clone().lerp(b.camPos, t);
//     const look = a.look.clone().lerp(b.look, t);

//     curCamPos.current.lerp(camPos, k);
//     curLook.current.lerp(look, k);

//     camera.position.copy(curCamPos.current);
//     camera.lookAt(curLook.current);
//     camera.updateProjectionMatrix();
//   });

//   return (
//     <group ref={group}>
//       <primitive object={gltf.scene} />
//     </group>
//   );
// }

// export default function ThreeScrollScene({ mouse }: { mouse: { x: number; y: number } }) {
//   return (
//     <Canvas dpr={[1, 1.75]} gl={{ antialias: true, alpha: false }} camera={{ position: [0, 0.8, 10.5], fov: 45 }}>
//       <ambientLight intensity={0.45} />
//       <directionalLight position={[6, 8, 6]} intensity={1.2} />
//       <pointLight position={[-6, -4, -4]} intensity={0.35} />
//       <Environment preset="city" />
//       <PlaneModel mouse={mouse} />
//     </Canvas>
//   );
// }

// useGLTF.preload("/models/paperplane.glb");


// import React, { useEffect, useMemo, useRef } from "react";
// import * as THREE from "three";
// import { Canvas, useFrame, useThree } from "@react-three/fiber";
// import gsap from "gsap";
// import { ScrollTrigger } from "gsap/ScrollTrigger";
// import PaperPlane from "./PaperPlane";
// import Trail from "./Trail";
// import { SCENES, SceneConfig, Mode } from "../scenes";

// gsap.registerPlugin(ScrollTrigger);

// function clamp01(x: number) {
//   return Math.max(0, Math.min(1, x));
// }

// function lerp(a: number, b: number, t: number) {
//   return a + (b - a) * t;
// }

// function v3(a: [number, number, number]) {
//   return new THREE.Vector3(a[0], a[1], a[2]);
// }

// function quatFromEuler(e: [number, number, number]) {
//   return new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2]));
// }

// // Per-section “flight mode” offsets (this is the Dora-style motion feel)
// function modeOffset(mode: Mode, t: number) {
//   // t 0..1
//   const s = Math.sin(t * Math.PI);
//   switch (mode) {
//     case "diagonal":
//       return new THREE.Vector3(0.0, 0.25 * s, 0.15 * s);
//     case "zoom":
//       return new THREE.Vector3(0.0, 0.18 * s, -0.55 * s);
//     case "horizontal":
//       return new THREE.Vector3(0.55 * s, 0.08 * s, 0.10 * s);
//     case "vertical":
//       return new THREE.Vector3(0.10 * s, -0.55 * s, 0.10 * s);
//     case "topToBottom":
//       return new THREE.Vector3(0.0, -0.65 * s, 0.10 * s);
//   }
// }

// function Controller({ mouse }: { mouse: { x: number; y: number } }) {
//   const { scene, camera } = useThree();

//   // global progress (0..1) for entire page
//   const progress = useRef(0);

//   // for trail
//   const planeWorldPos = useRef(new THREE.Vector3());

//   // cache vectors/quats
//   const sceneData = useMemo(() => {
//     return SCENES.map((s) => ({
//       s,
//       planePos: v3(s.plane.pos),
//       planeQuat: quatFromEuler(s.plane.rot),
//       camPos: v3(s.camera.pos),
//       camLook: v3(s.camera.lookAt),
//     }));
//   }, []);

//   useEffect(() => {
//     // One ScrollTrigger for full container
//     const st = ScrollTrigger.create({
//       trigger: document.documentElement,
//       start: "top top",
//       end: "bottom bottom",
//       scrub: 1,
//       onUpdate: (self) => {
//         progress.current = self.progress;
//       },
//     });

//     return () => {
//       st.kill();
//     };
//   }, []);

//   useFrame((_, delta) => {
//     const n = sceneData.length;
//     const total = clamp01(progress.current) * (n - 1);

//     const i = Math.floor(total);
//     const t = total - i;

//     const a = sceneData[Math.min(i, n - 1)];
//     const b = sceneData[Math.min(i + 1, n - 1)];

//     // Interpolate plane
//     const pos = a.planePos.clone().lerp(b.planePos, t);
//     const q = a.planeQuat.clone().slerp(b.planeQuat, t);
//     const scale = lerp(a.s.plane.scale, b.s.plane.scale, t);

//     // Add per-section motion mode offset
//     const off = modeOffset(a.s.mode, t);
//     pos.add(off);

//     // Interpolate camera
//     const camPos = a.camPos.clone().lerp(b.camPos, t);
//     const camLook = a.camLook.clone().lerp(b.camLook, t);

//     // cinematic damping
//     const k = 1 - Math.pow(0.001, delta);
//     camera.position.lerp(camPos, k);
//     camera.lookAt(camLook);
//     (camera as THREE.PerspectiveCamera).fov = lerp(a.s.camera.fov, b.s.camera.fov, t);
//     camera.updateProjectionMatrix();

//     // Environment blend (simple: snap per segment for clean mood shifts)
//     scene.background = new THREE.Color(a.s.env.bg);
//     scene.fog = new THREE.Fog(a.s.env.fog.color, a.s.env.fog.near, a.s.env.fog.far);

//     // Store targets in refs by rendering PaperPlane with targets
//     targetPosRef.current.copy(pos);
//     targetQuatRef.current.copy(q);
//     targetScaleRef.current = scale;
//     lightIntensityRef.current = lerp(a.s.env.lightIntensity, b.s.env.lightIntensity, t);
//   });

//   const targetPosRef = useRef(new THREE.Vector3());
//   const targetQuatRef = useRef(new THREE.Quaternion());
//   const targetScaleRef = useRef(1);
//   const lightIntensityRef = useRef(1);

//   return (
//     <>
//       <ambientLight intensity={0.35} />
//       <directionalLight
//         position={[6, 8, 6]}
//         intensity={lightIntensityRef.current}
//       />
//       <pointLight position={[-6, -4, -4]} intensity={0.35} />

//       <PaperPlane
//         targetPos={targetPosRef.current}
//         targetQuat={targetQuatRef.current}
//         targetScale={targetScaleRef.current}
//         mouse={mouse}
//         outWorldPos={planeWorldPos}
//       />
//       <Trail worldPosRef={planeWorldPos} />
//     </>
//   );
// }

// export default function ThreeScrollScene({ mouse }: { mouse: { x: number; y: number } }) {
//   return (
//     <Canvas
//       dpr={[1, 1.75]}
//       gl={{ antialias: true, alpha: false }}
//       camera={{ position: [0, 0.6, 10], fov: 45, near: 0.1, far: 100 }}
//     >
//       <Controller mouse={mouse} />
//     </Canvas>
//   );
// }