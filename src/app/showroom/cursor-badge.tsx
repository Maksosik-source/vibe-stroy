"use client";

import { useEffect, useRef } from "react";

/** Бейдж, следующий за мышью (только для курсора-мыши, на touch не показывается). */
export default function CursorBadge({ label, active, hideOverButtons = false }: { label: string; active: boolean; hideOverButtons?: boolean }) {
  const node = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const badge = node.current;
    if (!active || !badge) return;
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0, placed = false;

    function draw() {
      cx += (x - cx) * .22;
      cy += (y - cy) * .22;
      badge!.style.transform = `translate3d(${cx + 18}px, ${cy + 18}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > .3 ? requestAnimationFrame(draw) : 0;
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") { badge!.dataset.show = "false"; return; }
      x = event.clientX; y = event.clientY;
      if (!placed) { cx = x; cy = y; placed = true; }
      const blocked = hideOverButtons && (event.target as Element | null)?.closest?.("button, a");
      badge!.dataset.show = blocked ? "false" : "true";
      if (!raf) raf = requestAnimationFrame(draw);
    }

    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
      badge.dataset.show = "false";
    };
  }, [active, hideOverButtons]);

  return <div ref={node} className="cursor-badge" data-show="false" aria-hidden="true">{label}</div>;
}
