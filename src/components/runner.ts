import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/**
 * The renderer for the figure: a trail runner, drawn in three.js.
 *
 * This module is loaded with a dynamic import, so three.js lands in
 * its own chunk and arrives after the page has painted. The route,
 * which decides where the runner is and what it is doing, lives in
 * Figure.tsx. This only draws it.
 *
 * The model is the mannequin from Quaternius's Universal Animation
 * Library, which is CC0. It was prepared by scripts/prepare-figure.mjs:
 * six clips out of forty-six, no finger animation, recoloured to the
 * page's palette, quantised and meshopt-compressed. 236 KB on disk,
 * 128 KB over the wire.
 */

export type Pose = "idle" | "walk" | "jog" | "crouch" | "air" | "land";

export type RunnerFrame = {
  pose: Pose;
  /** How fast the runner is moving along its line, in px/s. */
  speed: number;
  /** Which way the body faces: 1 is right, -1 is left, 0 the viewer. */
  facing: number;
  dt: number;
  /** Whether the runner is on screen at all. Off screen, nothing is drawn. */
  visible: boolean;
};

export type RunnerLayout = {
  /** The canvas size, in CSS pixels. */
  width: number;
  height: number;
  /** Where the runner's feet are in the canvas, in CSS pixels. */
  footX: number;
  footY: number;
};

/** The mannequin, from the soles to the top of the head, in model units. */
export const MODEL_HEIGHT = 1.83;

/**
 * How fast each clip moves the ground under the planted foot, in
 * model units per second at a time scale of 1. Measured from the
 * clips by tracking the stance foot. The runner's speed is divided
 * by these to set the playback rate, so the feet never skate.
 */
const GROUND_SPEED = { walk: 0.968, jog: 1.442, crouch: 0.623 } as const;

const CLIPS: Record<Pose, string> = {
  idle: "Idle_Loop",
  walk: "Walk_Loop",
  jog: "Jog_Fwd_Loop",
  crouch: "Crouch_Fwd_Loop",
  air: "Jump_Loop",
  land: "Jump_Land",
};

/**
 * The yaw for each facing. Side-on reads the gait best, but a figure
 * in pure profile is flat, so it runs a little toward the viewer: a
 * three-quarter view. At rest it turns most of the way round to face
 * out of the page.
 */
const YAW_RUN = 1.18;
const YAW_REST = 0.42;

export type Runner = {
  layout: RunnerLayout;
  resize: (figureHeight: number) => RunnerLayout;
  frame: (f: RunnerFrame) => void;
  dispose: () => void;
};

export async function createRunner(
  container: HTMLElement,
  url: string,
  figureHeight: number,
): Promise<Runner> {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);

  const scene = new THREE.Scene();

  // ── Light ────────────────────────────────────────────────
  //
  // The runner is lit by the same room as the page. The ground's
  // warm key light sits upper left, so the key comes from there.
  // A cold rim from behind and to the right separates the
  // silhouette from the near-black ground, the way the ground's
  // cold counter light separates the type.
  scene.add(new THREE.HemisphereLight(0xf4eee3, 0x14110e, 1.05));

  const key = new THREE.DirectionalLight(0xffe2c2, 2.5);
  key.position.set(-3, 4.5, 4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xb4c8e4, 3.0);
  rim.position.set(3.5, 2.5, -4);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xf4eee3, 0.45);
  fill.position.set(2, 1, 5);
  scene.add(fill);

  // ── The model ─────────────────────────────────────────────
  const model = gltf.scene;
  model.traverse((o) => {
    // The bounding sphere is computed in the bind pose, and the
    // animated limbs leave it, which would cull the runner as it
    // turns. It is one small mesh, so culling buys nothing.
    o.frustumCulled = false;
  });
  const body = new THREE.Group();
  body.add(model);
  scene.add(body);

  // ── Camera ────────────────────────────────────────────────
  //
  // Orthographic, so a pixel is a pixel and the feet land exactly on
  // the baseline of the type. It looks down a few degrees, which is
  // enough to put the runner on a ground plane rather than on a
  // cut-out.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  const tilt = (7 * Math.PI) / 180;
  camera.position.set(0, Math.sin(tilt) * 10, Math.cos(tilt) * 10);
  camera.lookAt(0, 0, 0);

  // ── Animation ─────────────────────────────────────────────
  const mixer = new THREE.AnimationMixer(model);
  const actions = new Map<Pose, THREE.AnimationAction>();
  for (const pose of Object.keys(CLIPS) as Pose[]) {
    const clip = gltf.animations.find((c) => c.name === CLIPS[pose]);
    if (!clip) continue;
    const action = mixer.clipAction(clip);
    if (pose === "land") {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    actions.set(pose, action);
  }

  let current: Pose | null = null;
  const play = (pose: Pose) => {
    if (pose === current) return;
    const next = actions.get(pose);
    if (!next) return;
    const prev = current ? actions.get(current) : undefined;
    // A landing cuts in fast, because the impact is the point of it.
    // Everything else blends, so a gait change reads as a change of
    // pace rather than a swap.
    const blend = pose === "land" ? 0.08 : current === "land" ? 0.3 : 0.22;
    next.reset();
    next.setEffectiveWeight(1);
    next.play();
    if (prev) next.crossFadeFrom(prev, blend, false);
    current = pose;
  };
  play("idle");

  // ── Size ──────────────────────────────────────────────────
  let layout: RunnerLayout = { width: 0, height: 0, footX: 0, footY: 0 };
  let ppu = 1;

  const resize = (h: number): RunnerLayout => {
    // Room for the stride either side and for a deep landing, but no
    // more: the canvas is small, and it is cheap because it is small.
    const width = Math.round(h * 1.5);
    const height = Math.round(h * 1.32);
    const footX = Math.round(width / 2);
    const footY = height - Math.round(h * 0.2);
    ppu = h / MODEL_HEIGHT;

    camera.left = -footX / ppu;
    camera.right = (width - footX) / ppu;
    camera.top = footY / ppu;
    camera.bottom = -(height - footY) / ppu;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, true);

    layout = { width, height, footX, footY };
    runner.layout = layout;
    return layout;
  };

  // ── Frame ─────────────────────────────────────────────────
  let yaw = YAW_REST;

  const frame = (f: RunnerFrame) => {
    play(f.pose);

    const speedUnits = f.speed / ppu;
    for (const pose of ["walk", "jog", "crouch"] as const) {
      const action = actions.get(pose);
      if (!action) continue;
      // The playback rate follows the actual speed, so the feet stay
      // planted while the runner speeds up and slows down.
      const rate = speedUnits / GROUND_SPEED[pose];
      // The crouch-walk is a slow clip, and under a long overhang it
      // has to cover ground, so it is allowed to play faster: a
      // scurry rather than a creep.
      const max = pose === "crouch" ? 2.5 : 1.9;
      action.timeScale = Math.min(max, Math.max(0.55, rate));
    }
    const land = actions.get("land");
    if (land) land.timeScale = 1.7;

    // The body turns toward where it is going. Turning round passes
    // through facing the viewer, which is how a person turns.
    const moving = f.pose === "jog" || f.pose === "walk" || f.pose === "crouch";
    const target = moving
      ? Math.sign(f.facing || 1) * YAW_RUN
      : f.facing * YAW_REST;
    yaw += (target - yaw) * (1 - Math.exp(-f.dt * 7));
    body.rotation.y = yaw;

    mixer.update(f.dt);
    if (f.visible) renderer.render(scene, camera);
  };

  const dispose = () => {
    mixer.stopAllAction();
    renderer.dispose();
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    });
    renderer.domElement.remove();
  };

  const runner: Runner = { layout, resize, frame, dispose };
  resize(figureHeight);
  container.appendChild(renderer.domElement);
  return runner;
}
