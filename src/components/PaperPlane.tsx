import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";

type Props = {
  modelUrl: string;                 // e.g. "/models/paperaper.glb"
  targetPos: THREE.Vector3;
  targetQuat: THREE.Quaternion;
  targetScale: number;
  mouse: { x: number; y: number };
  aeroBank: number;
  aeroPitch: number;
  outWorldPos: React.MutableRefObject<THREE.Vector3>;
};

export default function PaperPlane({
  modelUrl,
  targetPos,
  targetQuat,
  targetScale,
  mouse,
  aeroBank,
  aeroPitch,
  outWorldPos,
}: Props) {
  const groupRef = useRef<THREE.Group>(null);

  const gltf = useGLTF(modelUrl);

  const curPos = useRef(new THREE.Vector3());
  const curQuat = useRef(new THREE.Quaternion());
  const curScale = useRef(1);

  // Keep the GLB’s own look; only apply tiny aero adjustments
  const basePose = useMemo(() => new THREE.Quaternion(), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const k = 1 - Math.pow(0.001, delta);

    curPos.current.lerp(targetPos, k);
    curQuat.current.slerp(targetQuat, k);
    curScale.current += (targetScale - curScale.current) * k;

    // small mouse parallax + tiny drift
    const t = state.clock.elapsedTime;
    const driftY = Math.sin(t * 1.2) * 0.01;
    const px = mouse.x * 0.06;
    const py = mouse.y * 0.05;

    groupRef.current.position.set(
      curPos.current.x + px,
      curPos.current.y + py + driftY,
      curPos.current.z
    );

    // Aero tilt (small only, so model keeps your uploaded angle)
    const bank = aeroBank + mouse.x * 0.03;
    const pitch = aeroPitch + mouse.y * 0.02;

    const aeroQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(pitch, 0, bank)
    );

    groupRef.current.quaternion.copy(curQuat.current).multiply(basePose).multiply(aeroQuat);
    groupRef.current.scale.setScalar(curScale.current);

    groupRef.current.getWorldPosition(outWorldPos.current);
  });

  return (
    <group ref={groupRef}>
      <primitive object={gltf.scene} />
    </group>
  );
}

// Optional preload (keeps loading smooth)
useGLTF.preload("/models/paperaper.glb");



// import React, { useMemo, useRef } from "react";
// import * as THREE from "three";
// import { useFrame } from "@react-three/fiber";
// import { Edges } from "@react-three/drei";

// type Props = {
//   targetPos: THREE.Vector3;
//   targetQuat: THREE.Quaternion;
//   targetScale: number;
//   mouse: { x: number; y: number };
//   aeroBank: number;
//   aeroPitch: number;
//   outWorldPos: React.MutableRefObject<THREE.Vector3>;
// };

// function tri(out: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
//   out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
// }

// // same geometry (paper-like fold)
// function buildPlane() {
//   const g = new THREE.BufferGeometry();
//   const v: number[] = [];

//   const nose = new THREE.Vector3(2.35, 0.02, 0.0);
//   const creaseTop = new THREE.Vector3(0.25, 0.18, 0.0);
//   const creaseBack = new THREE.Vector3(-1.55, 0.06, 0.0);
//   const wingTipL = new THREE.Vector3(0.55, -0.02, 1.55);
//   const wingTipR = new THREE.Vector3(0.55, -0.02, -1.55);
//   const tailL = new THREE.Vector3(-2.05, -0.08, 0.55);
//   const tailR = new THREE.Vector3(-2.05, -0.08, -0.55);
//   const belly = new THREE.Vector3(-0.25, -0.18, 0.0);

//   // top wings
//   tri(v, nose, creaseTop, wingTipL);
//   tri(v, wingTipL, creaseTop, tailL);

//   tri(v, nose, wingTipR, creaseTop);
//   tri(v, wingTipR, tailR, creaseTop);

//   // crease strip
//   tri(v, nose, creaseBack, creaseTop);
//   tri(v, creaseBack, tailL, creaseTop);
//   tri(v, creaseBack, creaseTop, tailR);

//   // underside
//   tri(v, nose, tailL, belly);
//   tri(v, nose, belly, tailR);
//   tri(v, tailL, creaseBack, belly);
//   tri(v, creaseBack, tailR, belly);

//   g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
//   g.computeVertexNormals();
//   g.computeBoundingSphere();
//   return g;
// }

// export default function PaperPlane({
//   targetPos,
//   targetQuat,
//   targetScale,
//   mouse,
//   aeroBank,
//   aeroPitch,
//   outWorldPos,
// }: Props) {
//   const ref = useRef<THREE.Mesh>(null);

//   const geom = useMemo(() => buildPlane(), []);
//   const mat = useMemo(
//     () =>
//       new THREE.MeshStandardMaterial({
//         color: "#FAFAFA",
//         roughness: 0.95,
//         metalness: 0.0,
//       }),
//     []
//   );

//   const curPos = useRef(new THREE.Vector3());
//   const curQuat = useRef(new THREE.Quaternion());
//   const curScale = useRef(1);

//   useFrame((state, delta) => {
//     if (!ref.current) return;

//     const k = 1 - Math.pow(0.001, delta);

//     curPos.current.lerp(targetPos, k);
//     curQuat.current.slerp(targetQuat, k);
//     curScale.current += (targetScale - curScale.current) * k;

//     const t = state.clock.elapsedTime;

//     // subtle cinematic drift
//     const driftY = Math.sin(t * 1.25) * 0.025;
//     const driftX = Math.sin(t * 0.7) * 0.012;

//     // small mouse parallax
//     const px = mouse.x * 0.10;
//     const py = mouse.y * 0.08;

//     ref.current.position.set(
//       curPos.current.x + px + driftX,
//       curPos.current.y + py + driftY,
//       curPos.current.z
//     );

//     // Keep photo-like base pose always (prevents "flat strip" look)
//     const basePose = new THREE.Quaternion().setFromEuler(
//       new THREE.Euler(-0.18, 0, 0.12)
//     );

//     // Aero: roll + pitch from scroll speed + slight mouse
//     const bank = aeroBank + mouse.x * 0.05;
//     const pitch = aeroPitch + mouse.y * 0.03;

//     const aeroQuat = new THREE.Quaternion().setFromEuler(
//       new THREE.Euler(pitch, 0, bank)
//     );

//     // Order: scene rotation -> basePose -> aero
//     ref.current.quaternion.copy(curQuat.current).multiply(basePose).multiply(aeroQuat);

//     ref.current.scale.setScalar(curScale.current);
//     ref.current.getWorldPosition(outWorldPos.current);
//   });

//   return (
//     <mesh ref={ref} geometry={geom} material={mat}>
//       <Edges threshold={8} color="#B7B7B7" />
//     </mesh>
//   );
// }


// import React, { useMemo, useRef } from "react";
// import * as THREE from "three";
// import { useFrame } from "@react-three/fiber";
// import { Edges } from "@react-three/drei";

// type Props = {
//   targetPos: THREE.Vector3;
//   targetQuat: THREE.Quaternion;
//   targetScale: number;
//   mouse: { x: number; y: number };
//   outWorldPos: React.MutableRefObject<THREE.Vector3>;
// };

// function tri(out: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
//   out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
// }

// /**
//  * Folded paper plane closer to the reference image:
//  * - long sharp nose
//  * - visible top crease
//  * - wings tucked with slight thickness
//  */
// function buildPlane() {
//   const g = new THREE.BufferGeometry();
//   const v: number[] = [];

//   // Dimensions tuned for a "photo-like" silhouette
//   const nose = new THREE.Vector3(2.35, 0.02, 0.0);

//   const creaseTop = new THREE.Vector3(0.25, 0.18, 0.0);
//   const creaseBack = new THREE.Vector3(-1.55, 0.06, 0.0);

//   const wingTipL = new THREE.Vector3(0.55, -0.02, 1.55);
//   const wingTipR = new THREE.Vector3(0.55, -0.02, -1.55);

//   const tailL = new THREE.Vector3(-2.05, -0.08, 0.55);
//   const tailR = new THREE.Vector3(-2.05, -0.08, -0.55);

//   const belly = new THREE.Vector3(-0.25, -0.18, 0.0);

//   // Top surfaces (two big wings with a crease)
//   tri(v, nose, creaseTop, wingTipL);
//   tri(v, wingTipL, creaseTop, tailL);

//   tri(v, nose, wingTipR, creaseTop);
//   tri(v, wingTipR, tailR, creaseTop);

//   // Crease strip (gives folded look)
//   tri(v, nose, creaseBack, creaseTop);
//   tri(v, creaseBack, tailL, creaseTop);
//   tri(v, creaseBack, creaseTop, tailR);

//   // Underside (adds thickness + realism)
//   tri(v, nose, tailL, belly);
//   tri(v, nose, belly, tailR);
//   tri(v, tailL, creaseBack, belly);
//   tri(v, creaseBack, tailR, belly);

//   g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
//   g.computeVertexNormals();
//   g.computeBoundingSphere();
//   return g;
// }

// export default function PaperPlane({ targetPos, targetQuat, targetScale, mouse, outWorldPos }: Props) {
//   const ref = useRef<THREE.Mesh>(null);

//   const geom = useMemo(() => buildPlane(), []);
//   const mat = useMemo(
//     () =>
//       new THREE.MeshStandardMaterial({
//         color: "#F5F5F5",
//         roughness: 0.9,
//         metalness: 0.0,
//       }),
//     []
//   );

//   const curPos = useRef(new THREE.Vector3());
//   const curQuat = useRef(new THREE.Quaternion());
//   const curScale = useRef(1);

//   useFrame((state, delta) => {
//     if (!ref.current) return;

//     const k = 1 - Math.pow(0.001, delta);

//     curPos.current.lerp(targetPos, k);
//     curQuat.current.slerp(targetQuat, k);
//     curScale.current += (targetScale - curScale.current) * k;

//     const t = state.clock.elapsedTime;
//     const idle = Math.sin(t * 1.6) * 0.035;

//     const px = mouse.x * 0.14;
//     const py = mouse.y * 0.12;

//     ref.current.position.set(curPos.current.x + px, curPos.current.y + py + idle, curPos.current.z);

//     // banking
//     const bank = mouse.x * 0.18;
//     const extra = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, bank));
//     ref.current.quaternion.copy(curQuat.current).multiply(extra);

//     ref.current.scale.setScalar(curScale.current);

//     ref.current.getWorldPosition(outWorldPos.current);
//   });

//   return (
//     <mesh ref={ref} geometry={geom} material={mat}>
//       <Edges threshold={8} color="#BDBDBD" />
//     </mesh>
//   );
// }



// import React, { useMemo, useRef } from "react";
// import * as THREE from "three";
// import { useFrame } from "@react-three/fiber";
// import { Edges } from "@react-three/drei";

// type Props = {
//   targetPos: THREE.Vector3;
//   targetQuat: THREE.Quaternion;
//   targetScale: number;
//   mouse: { x: number; y: number };
//   outWorldPos: React.MutableRefObject<THREE.Vector3>;
// };

// function buildFoldedPaperPlaneGeometry() {
//   // Folded paper plane (procedural) with clean silhouette.
//   // Units: X width, Y height, Z thickness
//   const g = new THREE.BufferGeometry();

//   // Key points (top view + slight thickness)
//   const nose = new THREE.Vector3(1.8, 0.0, 0.0);
//   const tailL = new THREE.Vector3(-1.6, 0.0, 0.55);
//   const tailR = new THREE.Vector3(-1.6, 0.0, -0.55);

//   const wingTipL = new THREE.Vector3(0.2, 0.0, 1.45);
//   const wingTipR = new THREE.Vector3(0.2, 0.0, -1.45);

//   const foldTop = new THREE.Vector3(0.25, 0.12, 0.0); // center crease slightly up
//   const belly = new THREE.Vector3(-0.4, -0.06, 0.0);

//   // Triangles (a folded look: top crease + two wings + underside)
//   const verts: number[] = [];

//   // Top left wing
//   pushTri(verts, nose, foldTop, wingTipL);
//   pushTri(verts, wingTipL, foldTop, tailL);

//   // Top right wing
//   pushTri(verts, nose, wingTipR, foldTop);
//   pushTri(verts, wingTipR, tailR, foldTop);

//   // Underside (two big triangles)
//   pushTri(verts, nose, tailL, belly);
//   pushTri(verts, nose, belly, tailR);

//   // Small tail fill
//   pushTri(verts, tailL, foldTop, belly);
//   pushTri(verts, foldTop, tailR, belly);

//   g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
//   g.computeVertexNormals();
//   g.computeBoundingSphere();
//   return g;
// }

// function pushTri(arr: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
//   arr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
// }

// export default function PaperPlane({
//   targetPos,
//   targetQuat,
//   targetScale,
//   mouse,
//   outWorldPos,
// }: Props) {
//   const ref = useRef<THREE.Mesh>(null);

//   const geom = useMemo(() => buildFoldedPaperPlaneGeometry(), []);
//   const mat = useMemo(
//     () =>
//       new THREE.MeshStandardMaterial({
//         color: "#F3F4F6",
//         roughness: 0.75,
//         metalness: 0.05,
//       }),
//     []
//   );

//   const curPos = useRef(new THREE.Vector3());
//   const curQuat = useRef(new THREE.Quaternion());
//   const curScale = useRef(1);

//   useFrame((state, delta) => {
//     if (!ref.current) return;

//     // Cinematic damping
//     const k = 1 - Math.pow(0.001, delta); // stable smoothing

//     curPos.current.lerp(targetPos, k);
//     curQuat.current.slerp(targetQuat, k);
//     curScale.current += (targetScale - curScale.current) * k;

//     // subtle idle + mouse parallax
//     const t = state.clock.elapsedTime;
//     const idle = Math.sin(t * 1.6) * 0.04;

//     const px = mouse.x * 0.14;
//     const py = mouse.y * 0.12;

//     ref.current.position.set(curPos.current.x + px, curPos.current.y + py + idle, curPos.current.z);

//     // add slight banking based on mouse + forward motion feel
//     const bank = mouse.x * 0.22;
//     const extra = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, bank));
//     ref.current.quaternion.copy(curQuat.current).multiply(extra);

//     ref.current.scale.setScalar(curScale.current);

//     // expose world position for trail
//     ref.current.getWorldPosition(outWorldPos.current);
//   });

//   return (
//     <mesh ref={ref} geometry={geom} material={mat}>
//       <Edges threshold={12} color="#9CA3AF" />
//     </mesh>
//   );
// }