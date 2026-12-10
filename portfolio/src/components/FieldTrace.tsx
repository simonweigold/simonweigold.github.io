import { useEffect, useRef } from "react";

type Marker = { x: number; label: string };

/**
 * The field trace. This is the page's signature move.
 *
 * A hairline rail fixed at the bottom edge, present for the whole
 * page. Scroll position is the playhead. Each section the visitor
 * passes stamps a marker on the rail that stays, and the rail draws
 * a real waveform of the path they travelled.
 *
 * By the close, the trace is a complete record of the journey, and
 * because the markers are the section anchors, the trace doubles as
 * navigation: click a marker to jump back to that part of the page.
 */
export default function FieldTrace({
  sections,
}: {
  sections: { id: string; label: string }[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const markerRefs = useRef<HTMLButtonElement[]>([]);
  const markersRef = useRef<Marker[]>([]);
  const activeRef = useRef(-1);

  useEffect(() => {
    const canvas = canvasRef.current;
    const readout = readoutRef.current;
    if (!canvas || !readout) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dpr = window.devicePixelRatio || 1;
    let w = 0;
    let h = 0;

    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // ── The trace history ─────────────────────────────────
    // A rolling record of the visitor's scroll path, sampled at a
    // fixed interval. The x axis is progress through the page, the
    // y axis is scroll velocity, so a fast scroll draws a tall
    // excursion and a slow read draws a low flat line. The trace
    // is literally a record of how they moved.
    const HISTORY = 320;
    const history = new Float32Array(HISTORY);
    let historyLen = 0;
    let lastY = window.scrollY;
    let lastSample = performance.now();
    let smoothedVel = 0;

    // ── Section markers ───────────────────────────────────
    // Stamped once, when the section's top passes a third of the
    // way up the viewport. They persist for the rest of the page.
    const stamped = new Set<number>();
    const sectionsEls = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    const stampMarkers = () => {
      const vh = window.innerHeight;
      sectionsEls.forEach((el, i) => {
        if (stamped.has(i)) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.72) {
          stamped.add(i);
          const x = Math.min(1, Math.max(0, rect.top / vh));
          markersRef.current.push({ x, label: sections[i].label });
          markersRef.current.sort((a, b) => a.x - b.x);
        }
      });
    };

    const draw = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));

      // ── Sample the path ──────────────────────────────────
      const now = performance.now();
      const dt = Math.max(16, now - lastSample);
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      lastSample = now;

      // Velocity in px/s, then normalised into the trace's height.
      // Under reduced motion the waveform is held flat: the trace
      // still records that you arrived, but nothing animates.
      const raw = Math.min(1, Math.abs(dy / dt) * 1000 / 2600);
      smoothedVel += (raw - smoothedVel) * 0.18;

      const sample = reduced ? 0 : smoothedVel;
      if (historyLen < HISTORY) {
        history[historyLen++] = sample;
      } else {
        history.copyWithin(0, 1);
        history[HISTORY - 1] = sample;
      }

      ctx.clearRect(0, 0, w, h);

      // The canvas is a band at the bottom of the rail. The labels
      // sit above it in their own row, so the two never collide.
      const bandTop = h * 0.52;
      const baseline = h - 2;
      const step = w / HISTORY;
      const amp = baseline - bandTop - 2;

      // ── The baseline hairline ────────────────────────────
      ctx.strokeStyle = "rgba(244, 238, 227, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, baseline + 0.5);
      ctx.lineTo(w, baseline + 0.5);
      ctx.stroke();

      // ── The waveform of the path travelled ────────────────
      // The right edge is "now", so the trace scrolls left as you go.
      ctx.beginPath();
      for (let i = 0; i < historyLen; i++) {
        const x = w - (historyLen - i) * step;
        const y = baseline - history[i] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(217, 138, 60, 0.85)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // A soft fill under the waveform, so it reads as a signal.
      if (historyLen > 1) {
        ctx.lineTo(w, baseline);
        ctx.lineTo(w - (historyLen - 1) * step, baseline);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, baseline - amp, 0, baseline);
        grad.addColorStop(0, "rgba(217, 138, 60, 0.22)");
        grad.addColorStop(1, "rgba(217, 138, 60, 0)");
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // ── The playhead ─────────────────────────────────────
      // A vertical hairline at the current position. This is the
      // one element that does not scroll: it is the reader.
      ctx.strokeStyle = "rgba(244, 238, 227, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w - 0.5, bandTop - 6);
      ctx.lineTo(w - 0.5, baseline);
      ctx.stroke();

      // ── Markers for the sections passed ───────────────────
      for (const m of markersRef.current) {
        const x = w * (1 - m.x * 0.96) - 1;
        ctx.strokeStyle = "rgba(244, 238, 227, 0.32)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, baseline - 7);
        ctx.lineTo(x + 0.5, baseline);
        ctx.stroke();
      }

      // ── Readout ──────────────────────────────────────────
      if (readout) {
        readout.textContent = `${Math.round(p * 100)}%`;
      }

      stampMarkers();

      // Active section, for the label readout.
      let active = -1;
      sectionsEls.forEach((el, i) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.4 && rect.bottom > window.innerHeight * 0.4) {
          active = i;
        }
      });
      if (active !== activeRef.current) {
        activeRef.current = active;
        markerRefs.current.forEach((btn, i) => {
          if (btn) btn.setAttribute("aria-current", i === active ? "true" : "false");
        });
      }

      raf = requestAnimationFrame(draw);
    };

    let raf = requestAnimationFrame(draw);

    const onResize = () => {
      resize();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [sections]);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="trace">
      <canvas ref={canvasRef} className="trace__canvas" />

      <div className="trace__label">
        <div className="trace__stops">
          {sections.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className="trace__stop"
              ref={(el) => {
                if (el) markerRefs.current[i] = el;
              }}
              onClick={() => jumpTo(s.id)}
              aria-current="false"
            >
              {s.label}
            </button>
          ))}
        </div>
        <span className="trace__readout">
          <b ref={readoutRef}>0%</b>
        </span>
      </div>
    </div>
  );
}
