import { createElement as h } from "react";

export const SCALE = 20;

export function project(x, y, z = 0) {
  return [
    (x - y) * 0.866 * SCALE,
    ((x + y) * 0.5 - z) * SCALE,
  ];
}

export function isoPoints(coords) {
  return coords
    .map(([x, y, z = 0]) => {
      const [px, py] = project(x, y, z);
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}

export function IsoBox({
  x,
  y,
  w,
  d,
  h: height,
  z = 0,
  topFill,
  leftFill,
  rightFill,
  stroke = "none",
  strokeWidth = 0,
}) {
  const top = isoPoints([
    [x, y, z + height],
    [x + w, y, z + height],
    [x + w, y + d, z + height],
    [x, y + d, z + height],
  ]);

  const left = isoPoints([
    [x, y + d, z + height],
    [x + w, y + d, z + height],
    [x + w, y + d, z],
    [x, y + d, z],
  ]);

  const right = isoPoints([
    [x + w, y, z + height],
    [x + w, y + d, z + height],
    [x + w, y + d, z],
    [x + w, y, z],
  ]);

  return h(
    "g",
    null,
    h("polygon", { points: left, fill: leftFill, stroke, strokeWidth }),
    h("polygon", { points: right, fill: rightFill, stroke, strokeWidth }),
    h("polygon", { points: top, fill: topFill, stroke, strokeWidth })
  );
}

export function IsoPitchedRoof({
  x,
  y,
  w,
  d,
  z,
  ridgeH,
  leftFill,
  rightFill,
}) {
  const midY = y + d / 2;
  const frontSlope = isoPoints([
    [x, y + d, z],
    [x + w, y + d, z],
    [x + w, midY, z + ridgeH],
    [x, midY, z + ridgeH],
  ]);
  const rightGable = isoPoints([
    [x + w, y, z],
    [x + w, y + d, z],
    [x + w, midY, z + ridgeH],
  ]);
  const backSlope = isoPoints([
    [x, y, z],
    [x + w, y, z],
    [x + w, midY, z + ridgeH],
    [x, midY, z + ridgeH],
  ]);

  return h(
    "g",
    null,
    h("polygon", { points: backSlope, fill: leftFill }),
    h("polygon", { points: frontSlope, fill: leftFill }),
    h("polygon", { points: rightGable, fill: rightFill })
  );
}

export function IsoTree({ x, y, scale = 1, powerOn = true }) {
  const [cx, cy] = project(x, y, 0.75 * scale);
  const trunkTop = project(x, y, 0.45 * scale);
  const trunkBase = project(x, y, 0);
  const r = 7.5 * scale;

  return h(
    "g",
    null,
    h("line", {
      x1: trunkBase[0],
      y1: trunkBase[1],
      x2: trunkTop[0],
      y2: trunkTop[1],
      stroke: powerOn ? "var(--road)" : "var(--ink)",
      strokeWidth: 2.5 * scale,
    }),
    h("circle", {
      cx,
      cy,
      r,
      fill: powerOn ? "var(--low)" : "var(--road)",
    }),
    h("circle", {
      cx: cx - r * 0.22,
      cy: cy - r * 0.22,
      r: r * 0.55,
      fill: powerOn ? "var(--park)" : "var(--muted)",
      opacity: powerOn ? "0.7" : "0.4",
    })
  );
}
