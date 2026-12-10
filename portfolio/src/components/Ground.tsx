import { useEffect, useRef } from "react";

/**
 * The ground: a fixed stage behind the whole page.
 *
 * Three layers, back to front:
 *   1. a warm key light (radial gradient, blurred)
 *   2. a colder, fainter counter light, offset for asymmetry
 *   3. a fine grain tile (SVG turbulence) that drifts slowly
 *
 * The key light drifts with scroll, so the room changes as the
 * visitor travels, and it parallaxes slightly with the pointer so
 * the space leans when you lean.
 */
export default function Ground() {
  const warmRef = useRef<HTMLDivElement>(null);
  const coldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const warm = warmRef.current;
    const cold = coldRef.current;
    if (!warm || !cold) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let pointerX = 0;
    let pointerY = 0;
    let easedX = 0;
    let easedY = 0;
    let raf = 0;
    let scrollY = window.scrollY;

    const onPointer = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const render = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, scrollY / max));

      // The light travels up and across the frame as the page is read,
      // and drifts further off-centre toward the close.
      const lightY = -p * 26;
      const lightX = p * 18 - 9;

      // Pointer lean, eased toward the target so it reads as weight.
      easedX += (pointerX - easedX) * 0.055;
      easedY += (pointerY - easedY) * 0.055;

      const lean = fine && !reduced ? 1 : 0;
      const warmT = `translate3d(${(lightX + easedX * 4 * lean).toFixed(2)}%, ${(lightY + easedY * 3 * lean).toFixed(2)}%, 0)`;
      const coldT = `translate3d(${(lightX * -0.7 - easedX * 6 * lean).toFixed(2)}%, ${(lightY * -0.5 + easedY * 4 * lean).toFixed(2)}%, 0)`;

      warm.style.transform = warmT;
      cold.style.transform = coldT;

      // The light dims as the page travels into the darker close,
      // so the ending arrives from a quieter room.
      warm.style.opacity = String(1 - p * 0.42);

      raf = requestAnimationFrame(render);
    };

    const onScroll = () => {
      scrollY = window.scrollY;
    };

    if (fine && !reduced) {
      window.addEventListener("pointermove", onPointer, { passive: true });
    }
    window.addEventListener("scroll", onScroll, { passive: true });

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="ground" aria-hidden="true">
      <div className="ground__light" ref={warmRef} />
      <div className="ground__light ground__light--cold" ref={coldRef} />
      <div className="ground__horizon" />
      <div className="ground__grain" />
    </div>
  );
}
