import { useEffect, useRef } from "react";

/**
 * The route the figure travels.
 *
 * This is the part that knows the page. It measures the lines of
 * type the figure runs along, works out where on each line the
 * figure should be, and exposes that as a plain number the
 * renderer can use.
 *
 * The route is:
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
 * Every stage is timed against the line it belongs to, so the
 * figure is always on the screen with the text it is travelling
 * along. The position is derived from the scroll position rather
 * than accumulated, so it is always consistent with the page no
 * matter how the reader arrives at a given point.
 */

export type Lane = "role" | "work" | "projects" | "stack";

const LANES: Lane[] = ["role", "work", "projects", "stack"];

export type Route = {
  /** Where on its line the figure is, 0 at the left, 1 at the right. */
  t: number;
  /** Whether the figure is visible at all. */
  visible: boolean;
  /** Whether it is running, which changes the pose but not the place. */
  running: boolean;
  /** 0 to 1, the fall between two lines. */
  fall: number;
  /** The line the figure is on. */
  lane: Lane;
  /** The figure's position in the document, in pixels. */
  x: number;
  y: number;
  /** How far under the text it is, 0 to 1. One means fully hidden. */
  depth: number;
};

export default function useRoute(
  host: React.RefObject<HTMLElement>,
  /**
   * How wide half the figure is, in pixels. The route position is
   * where the figure stands, and the figure is wider than it is
   * tall, so the lane starts half a figure further right or the
   * figure would overhang the last letter of the text.
   */
  figureHalfWidth: () => number,
): React.RefObject<Route> {
  const ref = useRef<Route>({
    t: 0,
    visible: false,
    running: false,
    fall: 0,
    lane: "role",
    x: 0,
    y: 0,
    depth: 0,
  });

  useEffect(() => {
    const element = host.current;
    if (!element) return;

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

    // ── The lanes ─────────────────────────────────────────
    //
    // The horizontal measurements are cached, because the text
    // rewraps when the web font loads and when the heading is
    // balanced, and a lane that changed under the figure would
    // send it backwards. Only the vertical position is measured
    // live, since that is what has to follow the scroll.
    const widths = new Map<Lane, { left: number; end: number }>();

    const measureWidths = () => {
      widths.clear();
      for (const lane of LANES) {
        const anchor = anchors[lane];
        if (!anchor) continue;

        const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
        const first = walker.nextNode();
        let left: number;
        let end: number;
        if (first) {
          const range = document.createRange();
          range.selectNodeContents(first);
          const rects = range.getClientRects();
          const rect =
            rects.length > 0 ? rects[0] : range.getBoundingClientRect();
          left = rect.left;
          end = rect.right;
        } else {
          const rect = anchor.getBoundingClientRect();
          left = rect.left;
          end = rect.right;
        }
        widths.set(lane, { left, end });
      }
    };

    measureWidths();

    /** The vertical position of the line, in document coordinates. */
    const topOf = (lane: Lane) => {
      const anchor = anchors[lane];
      if (!anchor) return null;

      const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
      const first = walker.nextNode();
      let box: DOMRect;
      if (first) {
        const range = document.createRange();
        range.selectNodeContents(first);
        box = range.getBoundingClientRect();
      } else {
        box = anchor.getBoundingClientRect();
      }
      return { top: box.top + window.scrollY, height: box.height };
    };

    /**
     * Where a lane's line sits in the viewport, as a fraction of
     * the viewport height. 0 is the bottom edge, 1 is the top.
     */
    const at = (lane: Lane) => {
      const line = topOf(lane);
      if (!line) return -1;
      return 1 - (line.top - window.scrollY) / window.innerHeight;
    };

    // ── The route ─────────────────────────────────────────
    //
    // The reading line is where a heading sits comfortably in the
    // lower half of the screen.
    const READ = 0.45;
    const TOP = 0.92;

    /**
     * Where the line has to be before the figure sets off. The
     * figure waits at the start of its lane until the line
     * reaches this point, so nothing moves until the reader
     * moves.
     */
    const START = 0.55;

    /**
     * How far along its lane the figure is, as its line travels
     * from the start of the run to the end of it. A line's
     * position rises as the reader scrolls, so the result goes
     * from 0 at the start of the run to 1 at the end.
     *
     * The run is deliberately longer than the line's journey from
     * the reading line to the top of the screen. A figure that
     * keeps pace with the text reads as glued to it, and one that
     * lags behind reads as travelling along it.
     */
    const runFrom = (a: number) => clamp01((a - START) / (1.35 - START));

    const placement = (): Omit<Route, "x" | "y" | "depth"> => {
      const aRole = at("role");
      const aWork = at("work");
      const aProj = at("projects");
      const aStack = at("stack");

      // 1. The hero. It runs right along the role line, from
      //    where the words end to the far end of the line, and
      //    waits there.
      if (aWork < READ) {
        const run = runFrom(aRole);
        return {
          lane: "role",
          t: run,
          visible: true,
          running: run > 0 && run < 1,
          fall: 0,
        };
      }

      // 2. The work section. It drops to the right end of the
      //    work heading's line and waits there.
      if (aProj < READ) {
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
      //    that line, then runs left across it, into the text and
      //    under it, and keeps going until it is behind the
      //    words.
      if (aStack < READ) {
        const fall = clamp01((aProj - READ) / (READ - TOP));
        const run = runFrom(aProj);
        return {
          lane: "projects",
          // 1 is the right end of the lane. The run goes well
          // past 0 so the figure crosses the whole of the text
          // and carries on under it.
          t: 1 - run * 1.6,
          visible: run < 0.72,
          running: run > 0,
          fall,
        };
      }

      // 4. The stack section. It comes out from under the text
      //    and runs right along the line.
      //
      //    This is the last section on the page, so its line never
      //    gets far enough up for the long run to finish. It gets
      //    its own, shorter window so it arrives before the end.
      const run = clamp01((aStack - START) / (1.05 - START));
      return {
        lane: "stack",
        // It starts under the text and comes out of it.
        t: -0.25 + run * 1.25,
        visible: true,
        running: run < 1,
        fall: 0,
      };
    };

    // Which line each line is fallen from.
    const fromLane: Partial<Record<Lane, Lane>> = {
      work: "role",
      projects: "work",
      stack: "projects",
    };

    // ── Apply ─────────────────────────────────────────────
    const apply = () => {
      const state = placement();
      const line = topOf(state.lane);
      const w = widths.get(state.lane);
      if (!line || !w) return;

      const wrap = document.querySelector<HTMLElement>(".wrap");
      const wrapRect = wrap?.getBoundingClientRect();

      // The lane runs from the end of the text to the right edge
      // of the content column. The figure is never to the left of
      // the text and never on top of it: it starts where the words
      // stop.
      //
      // The route position is where the figure stands, and the
      // figure is wider than it is tall, so the lane starts half a
      // figure further right, or the figure would overhang the last
      // letter.
      const gap = 26;
      const halfWidth = figureHalfWidth();
      const left = w.end + gap + halfWidth;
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
        const fromLine = from ? topOf(from) : null;
        if (fromLine) {
          const fromY = fromLine.top + fromLine.height / 2;
          const ease = state.fall * state.fall * (3 - 2 * state.fall);
          y = fromY + (y - fromY) * ease;
        }
      }

      // ── The tunnel ──────────────────────────────────────
      //
      // Running left, the figure reaches the text and goes
      // behind it, under the words, and keeps going until it is
      // off the left of them. Coming out the other side, it
      // arrives at the end of the text and becomes visible as it
      // clears the last letter.
      //
      // While the figure is over the words it is dimmed and
      // pushed under the content layer, so it reads as slipping
      // away behind them rather than as passing over them.
      const textStart = w.left;
      const textEnd = w.end;

      // How far the figure is past the text it is going under.
      const past =
        state.lane === "projects"
          ? textStart - x
          : state.lane === "stack"
          ? textEnd - x
          : Infinity;

      // The figure is also over the words when it is between the
      // start and the end of them, whether it is going left or
      // right.
      const over = x > textStart && x < textEnd ? 1 : 0;

      const depth = Math.max(
        Number.isFinite(past) ? clamp01(past / 70) : 0,
        over,
      );

      ref.current = { ...state, x, y, depth };
      element.style.opacity = state.visible ? String(1 - depth) : "0";
      element.style.zIndex = depth > 0.5 ? "0" : "3";
      element.dataset.tunnel = depth > 0 ? "true" : "false";
      element.dataset.running = state.running ? "true" : "false";
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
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

    // A resize changes how the text breaks, so the lanes have to be
    // measured again.
    const onResize = () => {
      measureWidths();
      onScroll();
    };

    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    // The web font lands after the first paint and changes how the
    // text breaks, so the lanes are measured again once it is in.
    document.fonts?.ready.then(() => {
      measureWidths();
      apply();
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [host]);

  return ref;
}
