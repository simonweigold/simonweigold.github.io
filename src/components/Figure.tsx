import { useEffect, useRef } from "react";
import modelUrl from "../assets/runner.glb?url";
import type { Pose, Runner } from "./runner";

/**
 * A runner that travels through the document.
 *
 * Two independent things are going on, and keeping them apart is
 * the whole design:
 *
 *   1. The scroll decides **which line** the runner is on. It has
 *      nothing else to say.
 *
 *   2. Time decides **where along that line** the runner is. It
 *      makes one trip and stays where it got to.
 *
 * So scrolling fast does not make the runner sprint. Scrolling
 * slowly does not make it creep. It moves because it moves.
 *
 * The route is in terms of the page's own content:
 *
 *   1. It runs on the second line of the role, "& Computational",
 *      so it stands inside the role block rather than above it. It
 *      comes out of the last letter, crouched, stays low under
 *      "Software Engineer" above it, stands up into a jog, runs to
 *      the end of the column, and stops.
 *
 *   2. When the work heading comes up, it leaps down to the far end
 *      of that line and lands there.
 *
 *   3. It leaps to the far end of the projects heading, turns, jogs
 *      back along the line, ducks, and goes into the last letter.
 *
 *   4. It comes out of the last letter of the stack heading, still
 *      crouched, stands up into a jog, and runs to the end.
 *
 * This file is the route and the choreography. runner.ts draws it.
 */

type Lane = "role" | "work" | "projects" | "stack";
type Point = "start" | "end" | "tunnel";

/** Where each line's trip starts and ends. */
const TRIPS: Record<Lane, { from: Point; to: Point; rest: Point }> = {
  role: { from: "tunnel", to: "end", rest: "end" },
  work: { from: "end", to: "end", rest: "end" },
  projects: { from: "end", to: "tunnel", rest: "end" },
  stack: { from: "tunnel", to: "end", rest: "end" },
};

/** Lanes whose trip runs through the words rather than beside them. */
const TUNNELS: Lane[] = ["role", "projects", "stack"];

export default function Figure() {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const stage = stageRef.current;
    const shadow = shadowRef.current;
    if (!host || !stage || !shadow) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const clamp = (n: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, n));

    // ── The anchors ─────────────────────────────────────────
    const findHeading = (text: string): HTMLElement | null => {
      const heads = Array.from(document.querySelectorAll<HTMLElement>("h2"));
      return heads.find((h) => h.textContent?.includes(text)) ?? null;
    };

    const anchors: Record<Lane, HTMLElement | null> = {
      // The middle line of the role, so the runner's head is level
      // with the top of the block and its feet on the line below.
      role: document.querySelector<HTMLElement>(".hero__role-rest"),
      work: findHeading("Five years moving"),
      projects: findHeading("Seven projects"),
      stack: findHeading("tools, sorted"),
    };

    /**
     * Which line of its anchor each lane runs on. The headings run on
     * their second line, so the runner's head is level with the top
     * of the heading and its feet are on the line below, rather than
     * standing on top of the block. The role's anchor is already its
     * second line.
     */
    const LINE: Record<Lane, number> = { role: 0, work: 1, projects: 1, stack: 1 };

    /** The rectangles of the lines of text in an anchor, top to bottom. */
    const linesOf = (anchor: HTMLElement): DOMRect[] => {
      const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
      const first = walker.nextNode();
      if (!first) return [anchor.getBoundingClientRect()];
      const range = document.createRange();
      range.selectNodeContents(first);
      const rects = Array.from(range.getClientRects());
      return rects.length > 0 ? rects : [range.getBoundingClientRect()];
    };

    /** The rectangle of the first line of text in an element. */
    const firstLine = (el: HTMLElement): DOMRect => linesOf(el)[0];

    /**
     * The line a lane runs on. A heading that fits on one line has
     * no second line, so the runner uses the only one there is.
     */
    const laneLine = (lane: Lane): DOMRect | null => {
      const anchor = anchors[lane];
      if (!anchor) return null;
      const lines = linesOf(anchor);
      return lines[Math.min(LINE[lane], lines.length - 1)];
    };

    /** The line of text right above a lane, if there is one. */
    const lineAbove = (lane: Lane): DOMRect | null => {
      const anchor = anchors[lane];
      if (!anchor) return null;
      if (lane === "role") {
        const accent = document.querySelector<HTMLElement>(".hero__role-accent");
        return accent ? firstLine(accent) : null;
      }
      const lines = linesOf(anchor);
      const i = Math.min(LINE[lane], lines.length - 1);
      return i > 0 ? lines[i - 1] : null;
    };

    // ── Measuring ───────────────────────────────────────────
    //
    // The horizontal measurements are cached, because the text
    // rewraps when the web font lands and when the heading is
    // balanced, and a lane that changed under the runner would send
    // it backwards. They are taken again when the fonts are ready
    // and on resize. Only the vertical position is measured live,
    // since that is what has to follow the scroll.
    type Geo = {
      textLeft: number;
      textEnd: number;
      columnRight: number;
      fontSize: number;
      /** From the top of the line's box down to its baseline. */
      ascent: number;
      /**
       * Where the runner can stand up again. Lines with a descender
       * hanging just above them have a low ceiling, and the runner
       * stays crouched until it is clear of it.
       */
      stoop: number;
    };
    const geo = new Map<Lane, Geo>();
    const ctx = document.createElement("canvas").getContext("2d");

    /** The runner's height, set from the size of the headings. */
    let H = 64;

    const measure = () => {
      geo.clear();
      for (const lane of Object.keys(anchors) as Lane[]) {
        const anchor = anchors[lane];
        const rect = laneLine(lane);
        if (!anchor || !rect) continue;
        const cs = getComputedStyle(anchor);
        const fontSize = parseFloat(cs.fontSize) || 32;

        // The baseline is where the font's ascent ends, measured
        // from the top of the line's content box. The canvas gives
        // the font's own ascent metric, which is what the browser
        // used to lay the line out.
        let ascent = fontSize * 0.8;
        if (ctx) {
          ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const m = ctx.measureText("Hg");
          if (m.fontBoundingBoxAscent) ascent = m.fontBoundingBoxAscent;
        }

        // The lane ends where the content column ends: the same
        // vertical the hairline rules stop on, not the edge of the
        // padding around it.
        const wrap = anchor.closest<HTMLElement>(".wrap");
        let columnRight = window.innerWidth;
        if (wrap) {
          const wr = wrap.getBoundingClientRect();
          columnRight = wr.right - (parseFloat(getComputedStyle(wrap).paddingRight) || 0);
        }

        geo.set(lane, {
          textLeft: rect.left,
          textEnd: rect.right,
          columnRight,
          fontSize,
          ascent,
          stoop: -Infinity,
        });
      }

      // The runner's height is decided below, but the ceiling is in
      // terms of it, so the stoop is filled in afterwards.

      // The runner is a little taller than the cap height of the
      // headings it runs along: big enough to read as a person, not
      // so big that it competes with the words.
      const ref = geo.get("work")?.fontSize ?? 40;
      H = Math.round(clamp(ref * 1.6, 44, 84));

      // Every lane has text right above it: the heading's first line,
      // or "Software Engineer" over the role. Anything that hangs into
      // the runner's headroom is a ceiling, and the runner stays low
      // while it is under it.
      for (const lane of Object.keys(anchors) as Lane[]) {
        const g = geo.get(lane);
        const line = laneLine(lane);
        const above = lineAbove(lane);
        if (!g || !line || !above) continue;
        const base = line.top + g.ascent;
        if (base - above.bottom < H * 1.1) g.stoop = Math.max(g.stoop, above.right);
      }

      // Over the role, the descenders of the name hang down too: the
      // "g" in Weigold. They are found by their letters, so this
      // holds whatever the name and wherever it breaks.
      const role = geo.get("role");
      const title = document.querySelector<HTMLElement>(".hero__title");
      const roleLine = laneLine("role");
      if (role && roleLine && title && ctx) {
        const base = roleLine.top + role.ascent;
        const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = n.textContent ?? "";
          const cs = getComputedStyle(n.parentElement ?? title);
          ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const ascent = ctx.measureText("Hg").fontBoundingBoxAscent;
          // The name rises into place on load, so while it is moving
          // its glyphs are measured too low. Each line's text sits at
          // the top of its mask when it is at rest, so the offset
          // between the two is how far it still has to rise.
          const span = n.parentElement;
          const mask = span?.parentElement;
          const rising =
            span && mask
              ? span.getBoundingClientRect().top - mask.getBoundingClientRect().top
              : 0;
          for (let i = 0; i < text.length; i++) {
            if (!"gjpqyQ".includes(text[i])) continue;
            range.setStart(n, i);
            range.setEnd(n, i + 1);
            const r = range.getBoundingClientRect();
            // The glyph's box runs to the font's full descent, well
            // below the ink at display sizes. The ink is what the
            // runner's head would hit, so measure that: the baseline
            // plus the glyph's own descent.
            const ink =
              r.top - rising + ascent + ctx.measureText(text[i]).actualBoundingBoxDescent;
            if (base - ink < H * 1.05) {
              role.stoop = Math.max(role.stoop, r.right);
            }
          }
        }
      }
    };
    measure();

    /** Half the runner's footprint, side-on, mid-stride. */
    const half = () => H * 0.3;

    /** A named point along a lane, in document x. */
    const pointOn = (lane: Lane, p: Point): number => {
      const g = geo.get(lane);
      if (!g) return 0;
      const start = g.textEnd + Math.max(14, g.fontSize * 0.36) + half();
      const end = Math.max(start, g.columnRight - half());
      if (p === "start") return start;
      if (p === "end") return end;
      // Far enough past the edge of the last letter to be fully
      // inside it.
      return clipEdge(lane) - half() * 1.6;
    };

    /**
     * Where the words begin to cover the runner on a tunnel lane.
     * It is a little inside the last letter, so the glyph covers the
     * seam and the runner reads as going into the letter rather than
     * being cut by a line in empty space.
     */
    const clipEdge = (lane: Lane): number => {
      const g = geo.get(lane);
      if (!g) return 0;
      return g.textEnd - g.fontSize * 0.1;
    };

    /** The baseline of a lane, in document y. */
    const baselineOf = (lane: Lane): number | null => {
      const line = laneLine(lane);
      const g = geo.get(lane);
      if (!line || !g) return null;
      return line.top + window.scrollY + g.ascent;
    };

    /**
     * Where a lane's line sits in the viewport. 0 is the bottom
     * edge, 1 is the top.
     */
    const at = (lane: Lane) => {
      const b = baselineOf(lane);
      if (b == null) return -1;
      return 1 - (b - window.scrollY) / window.innerHeight;
    };

    // ── Which line ──────────────────────────────────────────
    //
    // This is the only thing the scroll decides. The line changes
    // when the next heading rises past the reading line.
    const READ = 0.45;
    const laneFor = (): Lane => {
      // The last heading never reaches the reading line, because
      // there is no scroll left by the time it gets there, so it
      // takes over as soon as it is on screen at all.
      if (at("stack") > -0.35) return "stack";
      if (at("work") < READ) return "role";
      if (at("projects") < READ) return "work";
      return "projects";
    };

    // ── The runner's state ──────────────────────────────────
    let lane: Lane = laneFor();
    let x = pointOn(lane, reduce ? TRIPS[lane].rest : TRIPS[lane].from);
    let v = 0;
    let facing = 1;
    let pose: Pose = "idle";

    /** A leap between two lines, or the first landing. */
    let leap: {
      t: number;
      dur: number;
      x0: number;
      y0: number | null;
      lift: number;
    } | null = null;

    /** The landing, after a leap, before the runner sets off. */
    let landing = 0;

    // Before the model is in, nothing moves and nothing is shown.
    let runner: Runner | null = null;
    let ready = false;

    /** The pointer, for the turn of the head at rest. */
    let pointerX = -1;

    /** The trip's cruising speed: a steady jog, at about 175 steps a minute. */
    const cruise = () => H * 1.1;
    // A quick scurry: the crouch-walk clip at about 2.4 times its
    // speed, which runner.ts allows for, so the feet still don't slide.
    const crouchSpeed = () => H * 0.8;
    const accel = () => H * 1.7;

    const inTunnelZone = (l: Lane, px: number) => {
      if (!TUNNELS.includes(l)) return false;
      // Going in, it ducks a stride early, so it is already low when
      // it reaches the letter. Coming out, it stands as soon as it is
      // clear of the letter.
      const leaving = TRIPS[l].from === "tunnel";
      const lead = leaving ? half() * 1.05 : half() * 2.2;
      if (px - clipEdge(l) < lead) return true;
      // Under a ceiling, only the head has to be clear of it, and the
      // head leads the body by a little in the run. It ducks as its
      // head reaches the overhang and stands as soon as it is clear.
      return px - H * 0.15 < (geo.get(l)?.stoop ?? -Infinity) + 2;
    };

    const hidden = (l: Lane, px: number) =>
      TUNNELS.includes(l) && px + half() < clipEdge(l);

    const changeLane = (next: Lane) => {
      const from = lane;
      const y0 = baselineOf(from);
      lane = next;
      v = 0;

      if (reduce) {
        x = pointOn(next, TRIPS[next].rest);
        leap = null;
        return;
      }

      const target = pointOn(next, TRIPS[next].from);
      // Inside a word, nobody sees the leap, so the runner is simply
      // in its new place. Leaping out of a letter would be a leak.
      if (hidden(from, x) || hidden(next, target)) {
        x = target;
        leap = null;
        landing = 0;
        return;
      }

      const y1 = baselineOf(next) ?? 0;
      const drop = Math.abs(y1 - (y0 ?? y1));
      leap = {
        t: 0,
        // A longer drop takes a little longer, but not much: a leap
        // that hangs reads as floating.
        dur: clamp(0.55 + drop / 2600, 0.55, 0.95),
        x0: x,
        y0,
        lift: H * 0.9,
      };
      x = target;
    };

    // ── The frame ───────────────────────────────────────────
    let last = performance.now();
    let raf = 0;
    const born = last;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // The model is not in yet. The route waits, so the role line's
      // trip begins when the reader can see it, not before.
      if (!ready) return;

      const next = laneFor();
      if (next !== lane) changeLane(next);

      const g = geo.get(lane);
      const base = baselineOf(lane);
      if (!g || base == null) return;

      let drawX = x;
      let drawY = base;
      let lift = 0;

      if (leap) {
        // ── In the air ──
        leap.t += dt / leap.dur;
        const u = clamp(leap.t, 0, 1);
        const y0 = leap.y0 ?? base - H * 2.2;
        // Horizontal at a steady rate, vertical on a parabola: a
        // ballistic arc, which is what makes it read as a jump
        // rather than a tween.
        const ease = u * u * (3 - 2 * u);
        drawX = leap.x0 + (x - leap.x0) * ease;
        const along = y0 + (base - y0) * u;
        lift = leap.lift * 4 * u * (1 - u);
        drawY = along - lift;
        pose = "air";
        facing = x === leap.x0 ? facing : Math.sign(x - leap.x0);

        if (leap.t >= 1) {
          leap = null;
          landing = reduce ? 0 : 0.5;
          drawX = x;
          drawY = base;
          lift = 0;
        }
      } else if (landing > 0) {
        // ── Landing ──
        landing -= dt;
        pose = "land";
      } else if (!reduce) {
        // ── On the line ──
        const target = pointOn(lane, TRIPS[lane].to);
        const dist = target - x;
        const dir = Math.sign(dist);
        const crouched = inTunnelZone(lane, x) || inTunnelZone(lane, x + dir * 4);
        const top = crouched ? crouchSpeed() : cruise();
        const a = accel();

        if (Math.abs(dist) < 0.5 && Math.abs(v) < 6) {
          x = target;
          v = 0;
        } else {
          // Speed up to a steady pace, and brake in time to stop on
          // the mark: the distance it takes to stop is v²/2a.
          const stopping = (v * v) / (2 * a);
          const speed = Math.abs(v);
          let nextSpeed: number;
          if (Math.abs(dist) <= stopping + 0.5) {
            nextSpeed = Math.max(0, speed - a * dt);
            // Never overshoot: the last frame lands exactly on it.
            nextSpeed = Math.min(nextSpeed, Math.abs(dist) / Math.max(dt, 1e-3));
          } else if (speed > top) {
            nextSpeed = Math.max(top, speed - a * 1.6 * dt);
          } else {
            nextSpeed = Math.min(top, speed + a * dt);
          }
          v = dir * nextSpeed;
          x += v * dt;
          if (Math.sign(target - x) !== dir) x = target;
        }

        const speed = Math.abs(v);
        if (speed > 1) facing = Math.sign(v);
        if (crouched && speed > 1) pose = "crouch";
        else if (speed < 4) pose = "idle";
        else if (speed < cruise() * 0.55) pose = "walk";
        else pose = "jog";
        drawX = x;
      } else {
        pose = "idle";
      }

      // At rest the runner turns to face out of the page, and on a
      // desktop it glances toward the pointer.
      let face = facing;
      if (pose === "idle") {
        face = facing * 0.6;
        if (fine && !reduce && pointerX >= 0) {
          face = clamp((pointerX - drawX) / 500, -1, 1);
        }
      }

      // ── The tunnel ──
      //
      // On a tunnel lane the canvas is cut at the edge of the last
      // letter and pushed under the words, so the runner goes into
      // the letter rather than fading out next to it.
      const layout = runner?.layout;
      const footX = layout?.footX ?? 0;
      const footY = layout?.footY ?? 0;
      const hostLeft = drawX - footX;
      const tunnel = TUNNELS.includes(lane) && !leap;
      if (tunnel && drawX - clipEdge(lane) < half() * 3) {
        const cut = clipEdge(lane) - hostLeft;
        host.style.clipPath = `polygon(${cut}px -200%, 400% -200%, 400% 400%, ${cut}px 400%)`;
        host.style.zIndex = "0";
      } else {
        host.style.clipPath = "";
        // Under an overhang the line above is drawn over the runner:
        // at this leading the crouched head comes up to the baseline
        // of the line above, and it reads as ducking under the words
        // rather than butting into them.
        host.style.zIndex = tunnel && inTunnelZone(lane, drawX) ? "0" : "3";
      }

      host.style.transform = `translate3d(${(drawX - footX).toFixed(1)}px, ${(drawY - footY).toFixed(1)}px, 0)`;

      // The contact shadow stays on the line while the runner is in
      // the air, and shrinks and fades the higher it goes.
      const h = clamp(lift / H, 0, 1.5);
      shadow.style.transform = `translate3d(-50%, ${(lift).toFixed(1)}px, 0) scale(${(1 - h * 0.45).toFixed(3)})`;
      shadow.style.opacity = String(clamp(1 - h * 0.8, 0, 1));
      host.dataset.pose = pose;
      host.dataset.lane = lane;

      if (!runner) return;
      const vy = drawY - window.scrollY;
      const visible =
        vy > -H * 2 &&
        vy < window.innerHeight + H * 2 &&
        !(tunnel && hidden(lane, drawX));
      runner.frame({ pose, speed: Math.abs(v), facing: face, dt, visible });
    };

    // ── Start ───────────────────────────────────────────────
    let disposed = false;

    const begin = () => {
      ready = true;
      host.dataset.ready = "true";
    };

    const useDot = () => {
      if (disposed || ready) return;
      host.dataset.fallback = "true";
      begin();
    };

    const load = async () => {
      try {
        const { createRunner } = await import("./runner");
        if (disposed) return;
        const r = await createRunner(stage, modelUrl, H);
        if (disposed) {
          r.dispose();
          return;
        }
        runner = r;
        sizeShadow();
        // Don't start before the title has risen.
        const wait = Math.max(0, born + 900 - performance.now());
        window.setTimeout(() => !disposed && begin(), wait);
      } catch (err) {
        // A missing model or no WebGL must never break the page. The
        // dot that came before the runner takes its place.
        console.warn("figure: falling back to the dot", err);
        useDot();
      }
    };

    // The model is not needed for the first paint, so it is fetched
    // once the browser is idle.
    const idle =
      (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
        .requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    idle(() => void load(), { timeout: 1200 });

    raf = requestAnimationFrame(frame);

    const remeasure = () => {
      // The lane is about to move under the runner. It keeps how far
      // through its trip it was, rather than its pixel position, so
      // it is still the same distance along the same line afterwards.
      const trip = TRIPS[lane];
      const a0 = pointOn(lane, trip.from);
      const b0 = pointOn(lane, trip.to);
      const progress = b0 === a0 ? 1 : clamp((x - a0) / (b0 - a0), 0, 1);

      const before = H;
      measure();
      if (runner && H !== before) runner.resize(H);
      sizeShadow();

      if (reduce) {
        x = pointOn(lane, trip.rest);
      } else {
        const a1 = pointOn(lane, trip.from);
        const b1 = pointOn(lane, trip.to);
        x = a1 + (b1 - a1) * progress;
      }
    };

    const sizeShadow = () => {
      const l = runner?.layout;
      shadow.style.width = `${Math.round(H * 0.62)}px`;
      shadow.style.left = `${l?.footX ?? 0}px`;
      shadow.style.top = `${l?.footY ?? 0}px`;
    };
    sizeShadow();

    const onResize = () => remeasure();
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(() => !disposed && remeasure());

    const onPointer = (e: PointerEvent) => {
      pointerX = e.clientX + window.scrollX;
    };
    if (fine && !reduce) {
      window.addEventListener("pointermove", onPointer, { passive: true });
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      runner?.dispose();
    };
  }, []);

  return (
    <div className="figure" ref={hostRef} aria-hidden="true">
      <span className="figure__shadow" ref={shadowRef} />
      <div className="figure__stage" ref={stageRef} />
      <span className="figure__dot" />
    </div>
  );
}
