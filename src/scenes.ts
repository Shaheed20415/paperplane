export type Mode =
  | "diagonal"
  | "facePush"
  | "horizontalSweep"
  | "verticalDrop"
  | "orbitZoom";

export type Vec3 = [number, number, number];

export interface SceneConfig {
  id: string;
  label: string;
  mode: Mode;

  plane: {
    pos: Vec3;
    rot: Vec3; // radians
    scale: number;
  };

  camera: {
    pos: Vec3;
    lookAt: Vec3;
    fov: number;
  };

  env: {
    bg: string;
    fog: { color: string; near: number; far: number };
    lightIntensity: number;
  };

  ui: {
    title: string;
    subtitle: string;
  };
}

export const SCENES: SceneConfig[] = [
  {
    id: "home",
    label: "Home",
    mode: "diagonal",
    // START: below navbar, visible, photo-like top face
    // plane: { pos: [-0.2, 1.25, 1.6], rot: [-0.25, 1.05, 0.18], scale: 1.15 },
    plane: { pos: [-0.2, 1.25, 1.6], rot: [0, 0, 0], scale: 1.0 },
    camera: { pos: [0, 1.05, 10.2], lookAt: [0, 0.8, 0], fov: 45 },
    env: {
      bg: "#05070D",
      fog: { color: "#05070D", near: 8, far: 30 },
      lightIntensity: 1.35,
    },
    ui: { title: "Home", subtitle: "Scroll to fly the story" },
  },
  {
    id: "about",
    label: "About Us",
    mode: "facePush",
    // comes to face (closer z), strong reveal
    plane: { pos: [-1.4, 0.95, -0.8], rot: [-0.18, 1.95, -0.18], scale: 1.55 },
    camera: { pos: [0.55, 1.1, 8.4], lookAt: [0.0, 0.6, 0], fov: 48 },
    env: {
      bg: "#070818",
      fog: { color: "#070818", near: 7, far: 26 },
      lightIntensity: 1.15,
    },
    ui: { title: "About Us", subtitle: "Cinematic motion. Clean design." },
  },
  {
    id: "projects",
    label: "Projects",
    mode: "horizontalSweep",
    plane: { pos: [-6.2, 0.35, 0.7], rot: [-0.22, 1.35, 0.22], scale: 1.10 },
    camera: { pos: [0.0, 0.85, 10.8], lookAt: [0, 0.2, 0], fov: 46 },
    env: {
      bg: "#061824",
      fog: { color: "#061824", near: 9, far: 34 },
      lightIntensity: 1.35,
    },
    ui: { title: "Projects", subtitle: "A flight path of real work" },
  },
  {
    id: "services",
    label: "Services",
    mode: "verticalDrop",
    plane: { pos: [2.8, 4.2, -0.35], rot: [-0.22, 0.62, -0.25], scale: 1.20 },
    camera: { pos: [0.9, 1.0, 9.9], lookAt: [0.2, 0.2, 0], fov: 47 },
    env: {
      bg: "#120818",
      fog: { color: "#120818", near: 8, far: 30 },
      lightIntensity: 1.25,
    },
    ui: { title: "Services", subtitle: "Build. Launch. Scale." },
  },
  {
    id: "contact",
    label: "Contact",
    mode: "orbitZoom",
    // calm finish, slight pull-back
    plane: { pos: [0.0, -2.8, 0.9], rot: [-0.18, 0.95, 0.12], scale: 1.00 },
    camera: { pos: [0.0, 0.7, 11.6], lookAt: [0, -0.7, 0], fov: 44 },
    env: {
      bg: "#071A19",
      fog: { color: "#071A19", near: 10, far: 36 },
      lightIntensity: 1.45,
    },
    ui: { title: "Contact", subtitle: "Let’s build something cinematic" },
  },
];


// export type Mode =
//   | "diagonal"
//   | "zoom"
//   | "horizontal"
//   | "vertical"
//   | "topToBottom";

// export type Vec3 = [number, number, number];

// export interface SceneConfig {
//   id: string;
//   label: string;
//   mode: Mode;

//   // HOME
// plane: { pos: [-0.2, 1.25, 1.6], rot: [-0.25, 1.05, 0.18], scale: 1.15 };
// camera: { pos: [0, 1.05, 10.2], lookAt: [0, 0.8, 0], fov: 45 };

  
//   env: {
//     bg: string;
//     fog: { color: string; near: number; far: number };
//     lightIntensity: number;
//   };

//   ui: {
//     title: string;
//     subtitle: string;
//   };
// }

// export const SCENES: SceneConfig[] = [
//   {
//     id: "home",
//     label: "Home",
//     mode: "diagonal",
//     // Start from left-top corner and go diagonally opposite
//     plane: { pos: [-6, 3.5, 0], rot: [0.1, 0.8, 0.15], scale: 1.0 },
//     camera: { pos: [0, 0.7, 10], lookAt: [0, 0, 0], fov: 45 },
//     env: {
//       bg: "#070A12",
//       fog: { color: "#070A12", near: 7, far: 26 },
//       lightIntensity: 1.2,
//     },
//     ui: { title: "Home", subtitle: "Scroll to fly the story" },
//   },
//   {
//     id: "about",
//     label: "About Us",
//     mode: "zoom",
//     plane: { pos: [5.5, -3.2, -1.0], rot: [-0.1, 2.2, -0.2], scale: 1.25 },
//     camera: { pos: [1.0, 1.2, 9.5], lookAt: [1.0, 0.2, 0], fov: 48 },
//     env: {
//       bg: "#0B0A18",
//       fog: { color: "#0B0A18", near: 6, far: 24 },
//       lightIntensity: 1.05,
//     },
//     ui: { title: "About Us", subtitle: "A clean mission, sharp execution" },
//   },
//   {
//     id: "projects",
//     label: "Projects",
//     mode: "horizontal",
//     plane: { pos: [-5.5, -0.2, 0.8], rot: [0.15, 1.4, 0.25], scale: 0.95 },
//     camera: { pos: [0.0, 0.5, 10.5], lookAt: [0, 0, 0], fov: 46 },
//     env: {
//       bg: "#071622",
//       fog: { color: "#071622", near: 7, far: 28 },
//       lightIntensity: 1.25,
//     },
//     ui: { title: "Projects", subtitle: "The flight path of our work" },
//   },
//   {
//     id: "services",
//     label: "Services",
//     mode: "vertical",
//     plane: { pos: [3.2, 3.8, -0.5], rot: [0.2, 0.4, -0.25], scale: 1.05 },
//     camera: { pos: [0.8, 0.9, 9.8], lookAt: [0.3, 0.2, 0], fov: 47 },
//     env: {
//       bg: "#120A18",
//       fog: { color: "#120A18", near: 6, far: 24 },
//       lightIntensity: 1.15,
//     },
//     ui: { title: "Services", subtitle: "Build, launch, scale" },
//   },
//   {
//     id: "contact",
//     label: "Contact",
//     mode: "topToBottom",
//     plane: { pos: [0.0, -4.2, 0.6], rot: [0.05, 0.9, 0.05], scale: 0.9 },
//     camera: { pos: [0.0, 0.6, 11.5], lookAt: [0, -0.6, 0], fov: 44 },
//     env: {
//       bg: "#081A1B",
//       fog: { color: "#081A1B", near: 8, far: 30 },
//       lightIntensity: 1.35,
//     },
//     ui: { title: "Contact", subtitle: "Let’s fly together" },
//   },
// ];