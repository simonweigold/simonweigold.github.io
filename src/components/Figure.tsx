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
      role: document.querySelector<HTMLElement>(".hero__role-accent"),
      work: findHeading("Five years moving"),
      projects: findHeading("Things built"),
      stack: findHeading("The tools"),
    };

    /**
     * The line the figure runs along, in document coordinates.
     *
     * A heading is a block of text, so its box is taller than the
     * line of type the figure belongs to. The first line of text
     * is measured with a Range over the first text node, which
     * gives the actual line the figure runs on.
     *
     * The measurement is taken in document space, because the
     * figure is positioned in the document and has to travel
     * with the text it runs along.
     */
    const lineOf = (lane: Lane) => {
      const anchor = anchors[lane];
      if (!anchor) return null;

      let box: DOMRect;
      if (lane === "role") {
        box = anchor.getBoundingClientRect();
      } else {
        // The first line of the heading's text.
        const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
        const first = walker.nextNode();
        if (!first) {
          box = anchor.getBoundingClientRect();
        } else {
          const range = document.createRange();
          range.selectNodeContents(first);
          box = range.getBoundingClientRect();
        }
      }

      const scrollY = window.scrollY;
      return {
        left: box.left,
        top: box.top + scrollY,
        height: box.height,
      };
    };

    /**
     * Where a lane's line sits in the viewport, as a fraction of
     * the viewport height. 0 is the bottom edge, 1 is the top.
     */
    const at = (lane: Lane) => {
      const line = lineOf(lane);
      if (!line) return -1;
      return 1 - (line.top - window.scrollY) / window.innerHeight;
    };

    // ── The route ─────────────────────────────────────────
    //
    // Each stage is measured against its own line. A run starts
    // when its line reaches the reading line, and completes when
    // the line reaches the top of the viewport, so the figure is
    // always on the screen with the text it belongs to.
    //
    // The reading line is where a heading sits comfortably in the
    // lower half of the screen.
    const READ = 0.45;
    const TOP = 0.92;

    /** How far a line has travelled from the reading line to the
        top of the viewport, 0 to 1. */
    const travel = (a: number) => clamp01((READ - a) / (READ - TOP));

    const route = (): Placement => {
      const aRole = at("role");
      const aWork = at("work");
      const aProj = at("projects");
      const aStack = at("stack");

      // 1. The hero. It runs right along the role line, from the
      //    start of the text to the far end of it, and waits
      //    there.
      if (aWork < READ) {
        const run = travel(aRole);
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
      if (aProj < READ) {
        // The fall happens as the work heading rises into place.
        const fall = clamp01((aWork - READ) / (READ - TOP));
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
      if (aStack < READ) {
        // The fall happens as the projects heading rises into
        // place. The run left happens over the rest of the
        // heading's journey up the screen.
        const fall = clamp01((aProj - READ) / (READ - TOP));
        const run = travel(aProj);
        return {
          lane: "projects",
          // 1 is the right end of the line. The run goes past 0
          // so the figure crosses the start of the text and
          // keeps going, off the left of the content, into the
          // tunnel.
          t: 1 - run * 1.3,
          visible: run < 0.78,
          running: run > 0,
          fall,
        };
      }

      // 4. The stack section. It comes out of the tunnel at the
      //    left of the heading, in the margin, and runs right
      //    along the line.
      const run = travel(aStack);
      return {
        lane: "stack",
        // It comes in from the left of the text and runs right.
        t: -0.12 + run * 1.12,
        visible: true,
        running: run < 1,
        fall: 0,
      };
    };

    // ── Apply ─────────────────────────────────────────────
    const apply = () => {
      const state = route();
      const line = lineOf(state.lane);
      if (!line) return;

      const wrap = document.querySelector<HTMLElement>(".wrap");
      const wrapRect = wrap?.getBoundingClientRect();

      // The line runs from just before the text starts to the
      // right edge of the content column. The figure starts in
      // the gap to the left of the text, so it is never sitting
      // on top of the first letter. On a narrow screen there is
      // no room for that gap, so it starts on the text itself.
      const gap = Math.min(40, Math.max(0, line.left - 16));
      const left = line.left - gap;
      const right = wrapRect ? wrapRect.right : window.innerWidth;
      const x = left + (right - left) * state.t;

      // The figure sits on the line, not above it. It is centred
      // on the text's own line height, so it reads as being on the
      // same baseline as the words.
      let y = line.top + line.height / 2;

      // While the figure is falling between two lines it starts
      // from the line it came from and lands on the new one, so
      // the drop reads as a fall rather than a jump.
      if (state.fall > 0 && state.fall < 1) {
        const from = fromLane[state.lane];
        const fromLine = from ? lineOf(from) : null;
        if (fromLine) {
          const fromY = fromLine.top + fromLine.height / 2;
          const ease = state.fall * state.fall * (3 - 2 * state.fall);
          y = fromY + (y - fromY) * ease;
        }
      }

      // ── The tunnel ──────────────────────────────────────
      //
      // Running left, the figure reaches the text and goes
      // behind it. Coming out the other side, it arrives from
      // the left of the text and becomes visible as it clears
      // the first letter. It is dimmed and pushed under the
      // content layer as it crosses, so it reads as slipping
      // away rather than as passing over the words.
      //
      // The edge is the start of the text itself.
      const textEdge = line.left + 12;
      const past =
        state.lane === "projects"
          ? textEdge - x // running left: grows as it goes under
          : state.lane === "stack"
          ? textEdge - x // running right: shrinks as it comes out
          : Infinity;
      const depth = Number.isFinite(past) ? clamp01(past / 70) : 0;

      if (depth > 0) {
        el.style.opacity = String(1 - depth);
        el.style.zIndex = depth > 0.5 ? "0" : "3";
        el.dataset.tunnel = "true";
      } else {
        el.style.opacity = "1";
        el.style.zIndex = "3";
        el.dataset.tunnel = "false";
      }

      if (!state.visible) el.style.opacity = "0";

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
