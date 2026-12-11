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
 *      runs left to right, or right to left, on its own clock,
 *      entirely independent of the reader's scrolling.
 *
 * So scrolling fast does not make the figure sprint. Scrolling
 * slowly does not make it creep. It moves because it moves.
 *
 * The route it follows is in terms of the page's own content:
 *
 *   1. It runs right along the line of the role.
 *   2. It drops to the work heading's line and runs left across it.
 *   3. It drops to the projects heading's line and runs right, then
 *      back left, and goes into the tunnel behind the text.
 *   4. It comes out of the tunnel at the stack heading and runs
 *      right.
 */

type Lane = "role" | "work" | "projects" | "stack";

/** How long one end-to-end pass along a line takes, in seconds. */
const PASS = 9;

/** How long the figure rests at the end of a line before turning. */
const REST = 1.6;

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

    /** The direction the figure runs on each line. */
    const DIRECTION: Record<Lane, 1 | -1> = {
      role: 1,
      work: -1,
      projects: 1,
      stack: 1,
    };

    const laneFor = (): Lane => {
      const aWork = at("work");
      const aProj = at("projects");
      const aStack = at("stack");
      if (aWork < READ) return "role";
      if (aProj < READ) return "work";
      if (aStack < READ) return "projects";
      return "stack";
    };

    // ── The movement along the line ────────────────────────
    //
    // A pass is the figure crossing its whole lane, then resting
    // at the far end, then crossing back. It runs on its own
    // clock and has nothing to do with the scroll.
    //
    // Each lane has its own clock, so switching lanes does not
    // restart the figure's motion: it carries on from wherever it
    // happened to be.
    const clock = new Map<Lane, number>();

    /** Where along its lane the figure is, 0 at the left, 1 at the right. */
    const positionOn = (lane: Lane, now: number) => {
      // Under reduced motion the figure holds still. It still changes
      // line when the reader scrolls, so the route is still legible,
      // but it does not travel.
      if (reduce) return 0.5;

      const cycle = PASS * 2 + REST * 2;
      const elapsed = (now / 1000 + (clock.get(lane) ?? 0)) % cycle;

      // Outbound, rest, inbound, rest.
      if (elapsed < PASS) {
        const dir = DIRECTION[lane];
        return dir === 1 ? elapsed / PASS : 1 - elapsed / PASS;
      }
      if (elapsed < PASS + REST) {
        return DIRECTION[lane] === 1 ? 1 : 0;
      }
      if (elapsed < PASS * 2 + REST) {
        const p = (elapsed - PASS - REST) / PASS;
        return DIRECTION[lane] === 1 ? 1 - p : p;
      }
      return DIRECTION[lane] === 1 ? 0 : 1;
    };

    /** Whether the figure is moving right now, or resting. */
    const isRunning = (lane: Lane, now: number) => {
      if (reduce) return false;
      const cycle = PASS * 2 + REST * 2;
      const elapsed = (now / 1000 + (clock.get(lane) ?? 0)) % cycle;
      return elapsed < PASS || (elapsed >= PASS + REST && elapsed < PASS * 2 + REST);
    };

    // ── Apply ─────────────────────────────────────────────
    let lane: Lane = laneFor();
    let fall = 0;
    let fallFrom = 0;
    let switchedAt = 0;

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
      // Running left, the figure reaches the text and goes
      // behind it, under the words, and keeps going until it is
      // off the left of them.
      const textStart = w.left;
      const textEnd = w.end;

      // How far the figure is past the text it is going under.
      const past =
        lane === "work"
          ? textStart - x
          : lane === "projects"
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

      if (depth > 0) {
        host.style.opacity = String(1 - depth);
        host.style.zIndex = depth > 0.5 ? "0" : "3";
        host.dataset.tunnel = "true";
      } else {
        host.style.opacity = "1";
        host.style.zIndex = "3";
        host.dataset.tunnel = "false";
      }

      host.dataset.running = isRunning(lane, now) ? "true" : "false";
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
        switchedAt = now;
      }

      // The fall takes a moment, and then the movement carries on
      // from wherever the figure was on the new line.
      if (fall > 0) {
        fall = Math.min(1, fall + dt / 0.45);
        if (fall >= 1) {
          fall = 0;
          // The clock for the new line is set so the figure picks up
          // from the position it would have had, so it does not
          // jump.
          clock.set(
            lane,
            (clock.get(lane) ?? 0) + (now - switchedAt) / 1000,
          );
        }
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
