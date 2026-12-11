import { useEffect, useRef } from "react";

/**
 * A figure that travels through the document.
 *
 * Two independent things are going on, and keeping them apart is
 * the whole design:
 *
 *   1. The scroll decides **which line** the figure is on. It has
 *      nothing else to say.
 *
 *   2. Time decides **where along that line** the figure is. It
 *      makes one trip and stays where it got to.
 *
 * So scrolling fast does not make the figure sprint. Scrolling
 * slowly does not make it creep. It moves because it moves.
 *
 * The route it follows is in terms of the page's own content:
 *
 *   1. It runs right along the line of the role, to the far end,
 *      and waits there.
 *
 *   2. When the work heading comes into view it drops to the right
 *      end of that line and stays there.
 *
 *   3. It drops again to the right end of the projects heading,
 *      then runs left across the whole line, past the start of the
 *      text, and keeps going until it has disappeared into a tunnel
 *      behind the words.
 *
 *   4. It comes out of the tunnel at the stack heading and runs
 *      right, and waits.
 */

type Lane = "role" | "work" | "projects" | "stack";

/** How long one trip along a line takes, in seconds. */
const TRIP_SECONDS = 6;

export default function Figure() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    // rewraps when the web font lands and when the heading is
    // balanced, and a lane that changed under the figure would
    // send it backwards. Only the vertical position is measured
    // live, since that is what has to follow the scroll.
    const widths = new Map<Lane, { left: number; end: number }>();

    const measureWidths = () => {
      widths.clear();
      for (const lane of Object.keys(anchors) as Lane[]) {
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

    // ── Which line the figure is on ───────────────────────
    //
    // This is the only thing the scroll decides. The line changes
    // when the next heading rises past the reading line, and the
    // figure falls to the new one.
    //
    // The reading line is where a heading sits comfortably in the
    // lower half of the screen.
    const READ = 0.45;

    /**
     * The last heading on the page never reaches the reading line,
     * because there is no scroll left by the time it gets there.
     * So the final line takes over as soon as its heading is on
     * screen at all.
     */
    const lastLane = (): Lane => {
      const aWork = at("work");
      const aProj = at("projects");
      if (aWork < READ) return "role";
      if (aProj < READ) return "work";
      return "projects";
    };

    const laneFor = (): Lane => {
      const aStack = at("stack");
      // The stack heading is visible in the lower half of the
      // screen once it is within the viewport at all.
      if (aStack > -0.35) return "stack";
      return lastLane();
    };

    /**
     * How the figure behaves on each line.
     *
     * `from` and `to` are positions along the lane, where 0 is the
     * start of the lane, just after the words, and 1 is the far
     * end of the content column. A negative `to` is past the start,
     * under the text.
     */
    const behaviour: Record<
      Lane,
      { from: number; to: number; moves: boolean }
    > = {
      // Runs left to right, to the far end, and waits there.
      role: { from: 0, to: 1, moves: true },
      // Is already at the far end of its line, so it stays there.
      work: { from: 1, to: 1, moves: false },
      // Runs from the far end, leftwards, past the start of the
      // text and on into the tunnel behind it.
      projects: { from: 1, to: -0.55, moves: true },
      // Comes out of the tunnel and runs right, to the far end.
      stack: { from: -0.55, to: 1, moves: true },
    };

    /**
     * How far through its trip the figure is on each line. A trip
     * is made once. When it is finished the figure stays where it
     * got to.
     */
    const progress = new Map<Lane, number>();
    const started = new Map<Lane, number>();

    /** Where along its lane the figure is. */
    const positionOn = (lane: Lane, now: number): number => {
      const rule = behaviour[lane];

      // Under reduced motion the figure does not travel. It still
      // changes line when the reader scrolls, so the route stays
      // legible.
      if (reduce) return rule.from;

      if (!started.has(lane)) {
        // The trip starts when the figure arrives on this line,
        // not when the page loads, so a line the reader has not
        // reached yet has not started moving.
        started.set(lane, now);
        progress.set(lane, 0);
      }

      const p = clamp01((now - (started.get(lane) ?? now)) / (TRIP_SECONDS * 1000));
      progress.set(lane, p);

      return rule.from + (rule.to - rule.from) * p;
    };

    /** Whether the figure is still making its trip. */
    const isRunning = (lane: Lane): boolean => {
      const rule = behaviour[lane];
      if (!rule.moves || reduce) return false;
      const p = progress.get(lane) ?? 0;
      return p < 1;
    };

    // ── Apply ─────────────────────────────────────────────
    let lane: Lane = laneFor();
    let fall = 0;
    let fallFrom = 0;

    const apply = (now: number) => {
      const w = widths.get(lane);
      const line = topOf(lane);
      if (!w || !line) return;

      const wrap = document.querySelector<HTMLElement>(".wrap");
      const wrapRect = wrap?.getBoundingClientRect();

      // The lane runs from the end of the text to the right edge
      // of the content column. The figure is never to the left of
      // the text and never on top of it: it starts where the words
      // stop.
      const gap = 26;
      const left = w.end + gap;
      const right = wrapRect ? wrapRect.right : window.innerWidth;
      const span = right - left;

      const t = positionOn(lane, now);
      const x = left + span * t;

      // The figure sits on the line, not above it. It is centred
      // on the text's own line height, so it reads as being on the
      // same baseline as the words.
      let y = line.top + line.height / 2;

      // While the figure is falling between two lines it starts
      // from the line it came from and lands on the new one, so
      // the drop reads as a fall rather than a jump.
      if (fall > 0 && fall < 1) {
        const ease = fall * fall * (3 - 2 * fall);
        y = fallFrom + (y - fallFrom) * ease;
      }

      // ── The tunnel ──────────────────────────────────────
      //
      // Running left on the projects line, the figure reaches
      // the text and goes behind it, under the words, and keeps
      // going until it has disappeared off the left of them.
      //
      // On the stack line it comes back out from under the text,
      // so it is hidden while it is behind the words and visible
      // once it has cleared them.
      const textStart = w.left;
      const textEnd = w.end;

      let depth = 0;

      if (lane === "projects") {
        // How far past the text it has gone under.
        const past = textStart - x;
        // It is also over the words while it is crossing them.
        const over = x > textStart && x < textEnd ? 1 : 0;
        depth = Math.max(clamp01(past / 70), over);
      } else if (lane === "stack") {
        // Hidden while it is still behind the text, visible once
        // it has cleared the last letter.
        const behind = x < textEnd ? clamp01((textEnd - x) / 70) : 0;
        const over = x > textStart && x < textEnd ? 1 : 0;
        depth = Math.max(behind, over);
      }

      if (depth > 0) {
        host.style.opacity = String(1 - depth);
        host.style.zIndex = depth > 0.5 ? "0" : "3";
        host.dataset.tunnel = "true";
      } else {
        host.style.opacity = "1";
        host.style.zIndex = "3";
        host.dataset.tunnel = "false";
      }

      host.dataset.running = isRunning(lane) ? "true" : "false";
      host.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };

    // ── The loop ──────────────────────────────────────────
    //
    // The scroll is read to decide the line. The clock is read to
    // decide the movement. They are separate.
    let last = performance.now();

    const frame = (now: number) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      // The scroll decides the line.
      const next = laneFor();
      if (next !== lane) {
        // The figure falls from the line it was on to the new one.
        const from = topOf(lane);
        lane = next;
        fallFrom = from ? from.top + from.height / 2 : 0;
        fall = 0.0001;

        // Arriving on a line starts its trip. A line the figure
        // has not been on yet has not begun to move, so the trip
        // begins when the reader reaches it rather than when the
        // page loaded.
        //
        // Leaving a line gives up its trip, so coming back to it
        // starts it again. Otherwise a line scrolled past on the
        // way down would have used up its journey before the
        // reader ever saw it.
        started.set(lane, now);
        progress.set(lane, 0);
      }

      // The fall takes a moment.
      if (fall > 0) {
        fall = Math.min(1, fall + dt / 0.45);
        if (fall >= 1) fall = 0;
      }

      apply(now);
    };

    requestAnimationFrame(frame);

    // A resize changes how the text breaks, so the lanes have to be
    // measured again.
    const onResize = () => measureWidths();
    window.addEventListener("resize", onResize);

    // The web font lands after the first paint and changes how the
    // text breaks, so the lanes are measured again once it is in.
    document.fonts?.ready.then(() => measureWidths());

    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className="figure" ref={hostRef} aria-hidden="true">
      <span className="figure__body" />
    </div>
  );
}
