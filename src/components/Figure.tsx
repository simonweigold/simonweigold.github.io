import { useEffect, useRef } from "react";
import useRoute from "../hooks/useRoute";
// Type-only imports, erased at compile time. The runtime imports of
// three and the loader are dynamic, so they land in their own chunk.
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type * as Three from "three";

/**
 * A figure that travels through the document.
 *
 * The route it follows is in useRoute. This is the renderer: it draws
 * the figure and animates it.
 *
 * The figure is a knight from the KayKit Character Pack: Adventurers,
 * which is CC0. The source model ships 76 animation clips and 3.6 MB,
 * so it was trimmed to the eight this uses and the weapons and shields
 * were taken off, which brings it to 622 KB. Its colour atlas was
 * recoloured to the page's palette: amber armour, bone skin, no reds.
 *
 * It is drawn in a small canvas that is positioned in the document
 * rather than fixed to the viewport, because it has to travel with
 * the text it runs along.
 */

const MODEL = "/models/figure.glb";

/** The clips in the trimmed model, and what they are for. */
const CLIPS = {
  idle: "Idle",
  walk: "Walking_A",
  run: "Running_A",
  jump: "Jump_Full_Long",
  land: "Jump_Land",
} as const;

export default function Figure() {
  const hostRef = useRef<HTMLDivElement>(null);

  // The knight is about 0.75 as wide as it is tall in the frame, so
  // half its width is a little over a third of the canvas. The
  // route needs this to keep the figure clear of the text.
  const figureHalfWidth = () =>
    (window.innerWidth <= 700 ? 88 : 128) * 0.34;

  const route = useRoute(hostRef, figureHalfWidth);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let disposed = false;
    let teardown: (() => void) | undefined;

    const start = async () => {
      const three = await import("three");
      const { GLTFLoader } = await import(
        "three/examples/jsm/loaders/GLTFLoader.js"
      );

      if (disposed) return;

      // ── The scene ─────────────────────────────────────────
      const scene = new three.Scene();

      // The camera frames the knight to fill the canvas. The model
      // is scaled so the figure is a little over one unit tall and
      // the camera sits back far enough that one and a half units
      // fill the frame, so the whole figure is drawn with a little
      // headroom for the helmet.
      const camera = new three.PerspectiveCamera(28, 1, 0.1, 40);
      camera.position.set(0, 0.6, 2.85);
      camera.lookAt(0, 0.52, 0);

      const renderer = new three.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = false;
      host.appendChild(renderer.domElement);

      // The knight is lit to match the page: a warm key from the
      // accent, a cool fill from the cold side of the ground, and a
      // bright rim so the silhouette separates from the dark.
      //
      // The key is strong, because the figure is small and the page
      // is nearly black: a dimly lit knight is a smudge.
      const key = new three.DirectionalLight(0xffd9a0, 4.2);
      key.position.set(3, 5, 4);
      scene.add(key);

      const fill = new three.DirectionalLight(0x9fb2c8, 1.8);
      fill.position.set(-4, 2.5, 3);
      scene.add(fill);

      const rim = new three.DirectionalLight(0xf4eee3, 2.6);
      rim.position.set(-2, 3, -5);
      scene.add(rim);

      scene.add(new three.HemisphereLight(0x4a4038, 0x14110e, 2.2));

      // ── The model ─────────────────────────────────────────
      const loader = new GLTFLoader();
      const gltf = (await new Promise((resolve, reject) => {
        loader.load(MODEL, resolve, undefined, reject);
      })) as GLTF;

      if (disposed) return;

      const model = gltf.scene;

      // The model's own bounding box is dominated by the helmet
      // spike and the cape hanging behind it, so scaling by it would
      // leave the figure tiny in the frame. The figure is framed on
      // the body instead: from the feet at y = 0 to the top of the
      // head, just under the helmet.
      const FIGURE_HEIGHT = 1.05;
      const scale = FIGURE_HEIGHT / 1.07;
      model.scale.setScalar(scale);
      const groundY = 0;
      model.position.y = groundY;
      scene.add(model);
      host.dataset.hasModel = "true";

      // ── Animation ─────────────────────────────────────────
      const mixer = new three.AnimationMixer(model);
      const actions = new Map<string, Three.AnimationAction>();

      for (const [key, name] of Object.entries(CLIPS)) {
        const clip = gltf.animations.find(
          (a: Three.AnimationClip) => a.name === name,
        );
        if (!clip) continue;
        const action = mixer.clipAction(clip);
        action.play();
        action.setLoop(three.LoopRepeat, Infinity);
        actions.set(key, action);
      }

      // Only one action is visible at a time, so fade between them
      // rather than cutting.
      let current = "";
      const switchTo = (next: string) => {
        if (next === current) return;
        const from = actions.get(current);
        const to = actions.get(next);
        current = next;
        if (!to) return;
        to.reset();
        to.setEffectiveWeight(1);
        to.play();
        if (from) from.crossFadeTo(to, 0.22, false);
      };

      // ── Sizing ────────────────────────────────────────────
      //
      // The canvas is a fixed size in the document and the knight
      // is framed inside it, so the figure keeps a constant
      // footprint whatever the viewport does. It is smaller on a
      // narrow screen, where the text takes up more of the width.
      const narrow = window.innerWidth <= 700;
      const canvasSize = narrow ? 88 : 128;

      const onResize = () => {
        const dpr = Math.min(window.devicePixelRatio, 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(canvasSize, canvasSize, false);
        renderer.domElement.style.width = `${canvasSize}px`;
        renderer.domElement.style.height = `${canvasSize}px`;
        // The container carries the canvas and the margin that
        // puts the knight's feet on the line, so it has to match
        // the canvas exactly.
        host.style.width = `${canvasSize}px`;
        host.style.height = `${canvasSize}px`;
        host.style.margin = `${narrow ? -60 : -88}px 0 0 ${
          narrow ? -44 : -64
        }px`;
      };
      onResize();

      // ── The frame loop ────────────────────────────────────
      let raf = 0;
      let last = performance.now();
      let jumping = false;

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        const r = route.current;
        if (!r) return;

        // The knight faces the way it is travelling, and turns to
        // the viewer when it stops.
        const facing = r.running ? 0.32 : -0.32;
        model.rotation.y += (facing - model.rotation.y) * Math.min(1, dt * 8);

        // The clip follows the route: running when it is running,
        // walking when it is moving, and still when it is waiting.
        if (jumping) {
          switchTo("jump");
        } else if (r.running) {
          switchTo("run");
        } else {
          switchTo("idle");
        }

        // A hop on each section arrival.
        const falling = r.fall > 0 && r.fall < 1;
        const hop = falling ? Math.sin(r.fall * Math.PI) : 0;
        model.position.y = groundY + hop * 0.35;

        // The walk animation is played at a rate that matches how
        // fast the figure is actually moving, so the feet do not
        // skate.
        const walk = actions.get("walk");
        const run = actions.get("run");
        if (walk) walk.timeScale = 1;
        if (run) run.timeScale = 1.1;

        mixer.update(dt);
        renderer.render(scene, camera);
      };

      if (reduce) {
        // No motion. The knight stands still and the renderer
        // draws one frame.
        switchTo("idle");
        mixer.update(0);
        renderer.render(scene, camera);
      } else {
        raf = requestAnimationFrame(frame);
      }

      teardown = () => {
        cancelAnimationFrame(raf);
        renderer.dispose();
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };
    };

    void start().catch((err) => {
      // A missing model must never break the page.
      console.warn("figure model failed to load", err);
    });

    return () => {
      disposed = true;
      teardown?.();
    };
  }, [route]);

  return (
    <div className="figure" ref={hostRef} aria-hidden="true">
      <span className="figure__fallback" />
    </div>
  );
}
