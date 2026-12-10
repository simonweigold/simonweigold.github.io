import { useEffect } from "react";

/**
 * Watches every `.reveal` element and adds `.is-in` when it enters.
 *
 * Fires once, on entry, via IntersectionObserver. Content that
 * re-hides when the reader scrolls back up is a defect, not an
 * effect, so the observer disconnects each element after it fires.
 */
export default function useReveal() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));

    if (reduce || !("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-in"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;

          // Stagger children of a marked group.
          const group = el.dataset.stagger
            ? Number(el.dataset.stagger)
            : null;

          if (group !== null) {
            const children = Array.from(el.children) as HTMLElement[];
            children.forEach((child, i) => {
              child.style.setProperty("--d", `${i * group}ms`);
              child.classList.add("reveal");
            });
          }

          el.classList.add("is-in");
          io.unobserve(el);
        });
      },
      {
        // Fire when the reader is looking, not when the first pixel
        // clears the fold.
        rootMargin: "0px 0px -12% 0px",
        threshold: 0.01,
      },
    );

    nodes.forEach((n) => io.observe(n));

    return () => io.disconnect();
  }, []);
}
