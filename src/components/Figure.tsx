import { useEffect, useRef } from "react";

/**
 * A figure that travels through the document.
 *
 * It is not decoration and it is not a scroll progress bar. It
 * is a character with a route, and the route is written in terms
 * of the page's own content:
 *
 *   1. It runs right along the line of the role, and waits at the
 *      far end of that line.
 *   2. When the work heading comes into view it drops to the
 *      right end of the work heading's line and waits there.
 *   3. It drops again to the right end of the projects heading,
 *      then runs left across the whole line, past the text, and
 *      goes into the tunnel behind it.
 *   4. It comes out of the tunnel at the stack heading and runs
 *      right, and waits.
 *
 * The lanes are measured from the headings themselves, so the
 * figure always runs exactly beside the text it belongs to, at any
 * viewport width.
 *
 * Every stage is timed against the heading it belongs to, so the
 * figure is always on the screen with the text it is travelling
 * along. The position is derived from the scroll position rather
 * than accumulated, so it is always consistent with the page no
 * matter how the reader arrives at a given point.
 */

type Lane = "role" | "work" | "projects" | "stack";

type Placement = {
  lane: Lane;
  /** Where on the line the figure is, 0 at the left, 1 at the right. */
  t: number;
  visible: boolean;
  running: boolean;
  /** 0 to 1, the fall between two lines. */
  fall: number;
};

export default function Figure() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

    // ── The anchors ───────────────────────────────────────
    //
    // Each lane is a heading, and the space to its right. The
    // headings are found by their text, because that is what
    // defines the line the figure runs along.
    const findHeading = (text: string): HTMLElement | null => {
      const heads = Array.from(document.querySelectorAll<HTMLElement>("h2"));
      return heads.find((h) => h.textContent?.includes(text)) ?? null;
    };

    const anchors: Record<Lane, HTMLElement | null> = {
      role: document.querySelector<HTMLElement>(".hero__role"),
      work: findHeading("Five years moving"),
      projects: findHeading("Things built"),
      stack: findHeading("The tools"),
    };

    /**
     * Where a lane's heading sits in the viewport, as a fraction
     * of the viewport height. 0 is the bottom edge, 1 is the top.
     * A heading is readable between roughly 0.1 and 0.8.
     */
    const at = (lane: Lane) => {
      const anchor = anchors[lane];
      if (!anchor) return -1;
      const top = anchor.getBoundingClientRect().top;
      return 1 - top / window.innerHeight;
    };

    // ── The route ─────────────────────────────────────────
    //
    // Each stage is measured against its own heading. The figure
    // is always on the screen with the text it belongs to.
    const route = (): Placement => {
      const aRole = at("role");
      const aWork = at("work");
      const aProj = at("projects");
      const aStack = at("stack");

      // 1. The hero. It runs right along the role line while
      //    the role is on screen, and waits at the far end of it.
      if (aWork < 0.15) {
        const run = clamp01((aRole - 0.1) / 0.35);
        return {
          lane: "role",
          t: run,
          visible: true,
          running: run < 1,
          fall: 0,
        };
      }

      // 2. The work section. It drops to the right end of the
      //    work heading's line and waits there.
      if (aProj < 0.15) {
        // The fall happens as the work heading rises into place.
        const fall = clamp01((aWork - 0.15) / 0.4);
        return {
          lane: "work",
          t: 1,
          visible: true,
          running: false,
          fall,
        };
      }

      // 3. The projects section. It drops to the right end of
      //    that line, then runs left across it, past the text,
      //    and into the tunnel behind it.
      if (aStack < 0.15) {
        // The fall happens as the projects heading rises into
        // place. The run left happens over the rest of the
        // heading's journey up the screen.
        const fall = clamp01((aProj - 0.15) / 0.4);
        const run = clamp01((aProj - 0.35) / 0.6);
        return {
          lane: "projects",
          // 1 is the right end of the line. The run goes past 0
          // so the figure crosses the start of the text before
          // it goes under it.
          t: 1 - run * 1.3,
          visible: run < 0.78,
          running: run > 0,
          fall,
        };
      }

      // 4. The stack section. It comes out of the tunnel behind
      //    the heading and runs right.
      const run = clamp01((aStack - 0.15) / 0.55);
      return {
        lane: "stack",
        // It starts behind the text and emerges from it.
        t: -0.3 + run * 1.3,
        visible: true,
        running: run < 1,
        fall: 0,
      };
    };

    // ── Apply ─────────────────────────────────────────────
    const apply = () => {
      const state = route();
      const anchor = anchors[state.lane];
      if (!anchor) return;

      if (!state.visible) {
        el.style.opacity = "0";
        el.style.zIndex = "3";
        return;
      }

      const rect = anchor.getBoundingClientRect();
      const wrap = document.querySelector<HTMLElement>(".wrap");
      const wrapRect = wrap?.getBoundingClientRect();

      // The line runs from where the text starts to the right
      // edge of the content column.
      const left = rect.left;
      const right = wrapRect ? wrapRect.right : window.innerWidth;
      const x = left + (right - left) * state.t;

      // While the figure is falling between two lines it starts
      // from the line it came from and lands on the new one, so
      // the drop reads as a fall rather than a jump.
      let y = rect.top;
      if (state.fall > 0 && state.fall < 1) {
        const from = fromLane[state.lane];
        const fromRect = from
          ? anchors[from]?.getBoundingClientRect().top
          : undefined;
        if (fromRect !== undefined) {
          const ease = state.fall * state.fall * (3 - 2 * state.fall);
          y = fromRect + (y - fromRect) * ease;
        }
      }

      // ── The tunnel ──────────────────────────────────────
      //
      // Running left, the figure reaches the text and goes
      // behind it. Coming out the other side, it starts behind
      // the text and emerges. It is dimmed and pushed under the
      // content layer as it crosses, so it reads as slipping
      // away rather than as passing over the words.
      const textEdge = left + 46;
      const past =
        state.lane === "projects" || state.lane === "stack"
          ? textEdge - x
          : Infinity;
      const depth = Number.isFinite(past) ? clamp01(past / 80) : 0;

      if (depth > 0) {
        el.style.opacity = String(1 - depth);
        el.style.zIndex = depth > 0.5 ? "0" : "3";
        el.dataset.tunnel = "true";
      } else {
        el.style.opacity = "1";
        el.style.zIndex = "3";
        el.dataset.tunnel = "false";
      }

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.dataset.running = state.running ? "true" : "false";
    };

    // Which line each line is fallen from.
    const fromLane: Partial<Record<Lane, Lane>> = {
      work: "role",
      projects: "work",
      stack: "projects",
    };

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        apply();
      });
    };

    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="figure" ref={ref} aria-hidden="true">
      <span className="figure__body" />
    </div>
  );
}
