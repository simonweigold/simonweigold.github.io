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

const LANES: Lane[] = ["role", "work", "projects", "stack"];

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
     * A heading is a block of text, so its box is wider and taller
     * than the line of type the figure belongs to. The first line
     * of text is measured with a Range over the first text node,
     * which gives the actual line the figure runs on, and how far
     * along that line the text reaches.
     *
     * The horizontal measurements are cached, because the text
     * rewraps when the web font loads and when the heading is
     * balanced, and a lane that changed under the figure would
     * send it backwards. Only the vertical position is measured
     * live, since that is what has to follow the scroll.
     */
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
          const rect = rects.length > 0 ? rects[0] : range.getBoundingClientRect();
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

    /**
     * The vertical position of the line, in document coordinates.
     */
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
    // Each stage is measured against its own line. A run starts
    // when its line reaches the reading line, and completes when
    // the line reaches the top of the viewport, so the figure is
    // always on the screen with the text it belongs to.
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
     * Where the line is when the figure arrives at the far end of
     * its lane. This is past the top of the screen, so the figure
     * is still travelling while the text it belongs to has gone.
     */
    const END = 1.35;

    /**
     * How far along its lane the figure is, as its line travels
     * from the start of the run to the end of it. A line's
     * position rises as the reader scrolls, so the result goes
     * from 0 at the start of the run to 1 at the end.
     *
     * The run is deliberately longer than the line's journey from
     * the reading line to the top of the screen. A figure that
     * keeps pace with the text reads as glued to it; one that lags
     * behind reads as travelling along it.
     */
    const runFrom = (a: number) => clamp01((a - START) / (END - START));

    const route = (): Placement => {
      const aRole = at("role");
      const aWork = at("work");
      const aProj = at("projects");
      const aStack = at("stack");

      // 1. The hero. It runs right along the role line, from
      //    where the words end to the far end of the line, and
      //    waits there.
      if (aWork < READ) {
        // It sets off once the line is at the start of the
        // reading zone, and arrives at the far end as the line
        // goes off the top.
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
      //    that line, then runs left across it, into the text and
      //    under it, and keeps going until it is behind the
      //    words.
      if (aStack < READ) {
        // The fall happens as the projects heading rises into
        // place. The run left happens over the rest of the
        // heading's journey up the screen, and beyond it, so the
        // figure is still travelling after the text has gone.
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

    // ── Apply ─────────────────────────────────────────────
    const apply = () => {
      const state = route();
      const line = topOf(state.lane);
      const w = widths.get(state.lane);
      if (!line || !w) return;

      const wrap = document.querySelector<HTMLElement>(".wrap");
      const wrapRect = wrap?.getBoundingClientRect();

      // The lane runs from the end of the text to the right edge
      // of the content column. The figure is never to the left of
      // the text and never on top of it: it starts where the words
      // stop.
      const gap = 26;
      const left = w.end + gap;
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
      // Running left, that is the distance from its left edge to
      // the start of the words. Running right, it is the distance
      // from the end of the words to its left edge.
      const past =
        state.lane === "projects"
          ? textStart - x
          : state.lane === "stack"
          ? textEnd - x
          : Infinity;

      // The figure is also over the words when it is between the
      // start and the end of them, whether it is going left or
      // right.
      const over =
        x > textStart && x < textEnd
          ? 1
          : 0;

      const depth = Math.max(
        Number.isFinite(past) ? clamp01(past / 70) : 0,
        over,
      );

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
  }, []);

  return (
    <div className="figure" ref={ref} aria-hidden="true">
      <span className="figure__body" />
    </div>
  );
}
