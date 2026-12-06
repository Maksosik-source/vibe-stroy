import type { PointerEvent } from "react";

export function moveTilt(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * 2 - 1;
  const y = (event.clientY - rect.top) / rect.height * 2 - 1;
  event.currentTarget.style.setProperty("--rx", `${-y * 4}deg`);
  event.currentTarget.style.setProperty("--ry", `${x * 4}deg`);
  event.currentTarget.style.setProperty("--dx", `${-x * 14}px`);
  event.currentTarget.style.setProperty("--dy", `${-y * 14}px`);
}

export function resetTilt(event: PointerEvent<HTMLDivElement>) {
  for (const variable of ["--rx", "--ry", "--dx", "--dy"]) event.currentTarget.style.removeProperty(variable);
}
