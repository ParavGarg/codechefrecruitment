import {
  IsoBox,
  IsoPitchedRoof,
  IsoTree,
  isoPoints,
  project,
} from "./iso.js";
import { getLevel } from "./levels.js";

// Block bounds in 20x20 world grid (roads at x=9..11, y=9..11)
const BLOCK_BOUNDS = {
  residential: { x0: 0, y0: 0, x1: 9, y1: 9 },
  commercial: { x0: 11, y0: 0, x1: 20, y1: 9 },
  industrial: { x0: 0, y0: 11, x1: 9, y1: 20 },
  green: { x0: 11, y0: 11, x1: 20, y1: 20 },
};

// Constant building & tree positions (at least 1 unit back from any road)
const RESIDENTIAL_ITEMS = [
  { id: "r-h1", kind: "house", x: 1.0, y: 1.0, w: 1.8, d: 1.6, h: 1.1, roof: 0.7 },
  { id: "r-h2", kind: "house", x: 3.6, y: 1.0, w: 1.7, d: 1.5, h: 1.0, roof: 0.65 },
  { id: "r-h3", kind: "house", x: 6.1, y: 1.1, w: 1.8, d: 1.6, h: 1.2, roof: 0.75 },
  { id: "r-t1", kind: "tree", x: 2.9, y: 3.2, w: 0.4, d: 0.4, scale: 0.9 },
  { id: "r-h4", kind: "house", x: 1.1, y: 3.6, w: 1.7, d: 1.7, h: 1.1, roof: 0.7 },
  { id: "r-h5", kind: "house", x: 3.7, y: 3.7, w: 1.9, d: 1.6, h: 1.3, roof: 0.8 },
  { id: "r-h6", kind: "house", x: 6.2, y: 3.6, w: 1.7, d: 1.5, h: 1.0, roof: 0.65 },
  { id: "r-t2", kind: "tree", x: 5.7, y: 5.7, w: 0.4, d: 0.4, scale: 0.95 },
  { id: "r-h7", kind: "house", x: 1.2, y: 6.1, w: 1.8, d: 1.7, h: 1.15, roof: 0.7 },
  { id: "r-h8", kind: "house", x: 3.8, y: 6.2, w: 1.8, d: 1.6, h: 1.05, roof: 0.65 },
  { id: "r-t3", kind: "tree", x: 7.2, y: 6.8, w: 0.4, d: 0.4, scale: 0.85 },
];

const COMMERCIAL_ITEMS = [
  { id: "c-t1", kind: "tower", x: 12.2, y: 1.1, w: 2.1, d: 2.1, h: 3.8 },
  { id: "c-t2", kind: "tower", x: 15.6, y: 1.0, w: 2.3, d: 2.2, h: 5.0 },
  { id: "c-t3", kind: "tower", x: 12.3, y: 4.5, w: 2.2, d: 2.0, h: 3.1 },
  { id: "c-t4", kind: "tower", x: 15.4, y: 4.2, w: 2.0, d: 2.1, h: 4.3 },
  { id: "c-t5", kind: "tower", x: 17.6, y: 5.8, w: 1.6, d: 1.8, h: 2.6 },
];

const INDUSTRIAL_ITEMS = [
  { id: "i-f1", kind: "factory", x: 1.0, y: 12.2, w: 3.4, d: 2.4, h: 1.6 },
  { id: "i-f2", kind: "factory", x: 1.0, y: 15.4, w: 3.4, d: 2.4, h: 1.5 },
  { id: "i-ch1", kind: "chimney", x: 5.1, y: 12.4, w: 0.7, d: 0.7, h: 3.5 },
  { id: "i-ch2", kind: "chimney", x: 6.5, y: 12.4, w: 0.7, d: 0.7, h: 3.1 },
  { id: "i-tk1", kind: "tank", x: 5.1, y: 14.8, w: 1.4, d: 1.4, h: 1.7 },
  { id: "i-tk2", kind: "tank", x: 5.1, y: 16.8, w: 1.4, d: 1.4, h: 1.5 },
];

const GREEN_ITEMS = [
  { id: "g-pav", kind: "pavilion", x: 15.8, y: 12.4, w: 2.4, d: 2.0, h: 0.9 },
  { id: "g-t1", kind: "tree", x: 12.4, y: 12.3, w: 0.4, d: 0.4, scale: 1.1 },
  { id: "g-t2", kind: "tree", x: 14.0, y: 12.2, w: 0.4, d: 0.4, scale: 1.0 },
  { id: "g-t3", kind: "tree", x: 12.3, y: 14.1, w: 0.4, d: 0.4, scale: 1.15 },
  { id: "g-t4", kind: "tree", x: 18.6, y: 13.0, w: 0.4, d: 0.4, scale: 1.0 },
  { id: "g-t5", kind: "tree", x: 18.5, y: 15.3, w: 0.4, d: 0.4, scale: 1.15 },
  { id: "g-t6", kind: "tree", x: 12.5, y: 17.6, w: 0.4, d: 0.4, scale: 1.05 },
  { id: "g-t7", kind: "tree", x: 14.8, y: 18.3, w: 0.4, d: 0.4, scale: 1.1 },
  { id: "g-t8", kind: "tree", x: 17.2, y: 17.9, w: 0.4, d: 0.4, scale: 1.0 },
  { id: "g-t9", kind: "tree", x: 18.6, y: 17.4, w: 0.4, d: 0.4, scale: 0.95 },
];

const ALL_ITEMS = [
  ...RESIDENTIAL_ITEMS.map((item) => ({ ...item, districtId: "residential" })),
  ...COMMERCIAL_ITEMS.map((item) => ({ ...item, districtId: "commercial" })),
  ...INDUSTRIAL_ITEMS.map((item) => ({ ...item, districtId: "industrial" })),
  ...GREEN_ITEMS.map((item) => ({ ...item, districtId: "green" })),
].sort((a, b) => a.x + a.w / 2 + (a.y + a.d / 2) - (b.x + b.w / 2 + (b.y + b.d / 2)));

const CAR_COLOURS = [
  "var(--action)",
  "var(--surface)",
  "var(--medium)",
  "var(--high)",
  "var(--water)",
  "var(--park)",
  "var(--surface)",
  "var(--action)",
];

const ROAD_LANES = {
  residential: { axis: "x", startX: 0.8, startY: 9.5, dir: 1 },
  commercial: { axis: "y", startX: 10.5, startY: 0.8, dir: 1 },
  industrial: { axis: "y", startX: 9.5, startY: 11.4, dir: 1 },
  green: { axis: "x", startX: 11.4, startY: 10.5, dir: 1 },
};

function getCarCount(traffic) {
  return Math.min(8, Math.max(1, Math.ceil(traffic / 13)));
}

function getWindowRatio(power, powerOn) {
  if (!powerOn || power <= 0) return 0;
  return Math.min(1, Math.max(0.15, power / 100));
}

function renderWindows(item, power, powerOn) {
  const ratio = getWindowRatio(power, powerOn);
  const litColour = "var(--medium)";
  const darkColour = "var(--ink)";

  if (item.kind === "house") {
    const lit = ratio >= 0.4;
    const winPts = isoPoints([
      [item.x + 0.4, item.y + item.d + 0.01, 0.72],
      [item.x + 0.9, item.y + item.d + 0.01, 0.72],
      [item.x + 0.9, item.y + item.d + 0.01, 0.38],
      [item.x + 0.4, item.y + item.d + 0.01, 0.38],
    ]);
    return <polygon points={winPts} fill={lit ? litColour : darkColour} />;
  }

  if (item.kind === "tower") {
    const rows = Math.floor(item.h / 0.85);
    const total = rows * 2;
    const litCount = Math.round(total * ratio);
    const quads = [];
    let idx = 0;

    for (let r = 0; r < rows; r += 1) {
      const z0 = 0.45 + r * 0.8;
      const z1 = z0 + 0.35;
      // Left face window
      const leftFill = idx < litCount ? litColour : darkColour;
      idx += 1;
      quads.push(
        <polygon
          key={`${item.id}-wl-${r}`}
          points={isoPoints([
            [item.x + 0.35, item.y + item.d + 0.01, z1],
            [item.x + item.w - 0.35, item.y + item.d + 0.01, z1],
            [item.x + item.w - 0.35, item.y + item.d + 0.01, z0],
            [item.x + 0.35, item.y + item.d + 0.01, z0],
          ])}
          fill={leftFill}
        />
      );
      // Right face window
      const rightFill = idx < litCount ? litColour : darkColour;
      idx += 1;
      quads.push(
        <polygon
          key={`${item.id}-wr-${r}`}
          points={isoPoints([
            [item.x + item.w + 0.01, item.y + 0.35, z1],
            [item.x + item.w + 0.01, item.y + item.d - 0.35, z1],
            [item.x + item.w + 0.01, item.y + item.d - 0.35, z0],
            [item.x + item.w + 0.01, item.y + 0.35, z0],
          ])}
          fill={rightFill}
        />
      );
    }
    return <g>{quads}</g>;
  }

  if (item.kind === "pavilion") {
    const lit = ratio >= 0.3;
    return (
      <polygon
        points={isoPoints([
          [item.x + 0.5, item.y + item.d + 0.01, 0.65],
          [item.x + item.w - 0.5, item.y + item.d + 0.01, 0.65],
          [item.x + item.w - 0.5, item.y + item.d + 0.01, 0.25],
          [item.x + 0.5, item.y + item.d + 0.01, 0.25],
        ])}
        fill={lit ? litColour : darkColour}
      />
    );
  }

  return null;
}

function renderStructure(item, district) {
  const powerOn = district.powerOn;

  if (item.kind === "tree") {
    return (
      <IsoTree
        key={item.id}
        x={item.x}
        y={item.y}
        scale={item.scale}
        powerOn={powerOn}
      />
    );
  }

  if (item.kind === "house") {
    return (
      <g key={item.id}>
        <IsoBox
          x={item.x}
          y={item.y}
          w={item.w}
          d={item.d}
          h={item.h}
          topFill={powerOn ? "var(--surface)" : "var(--road)"}
          leftFill={powerOn ? "var(--page)" : "var(--road)"}
          rightFill={powerOn ? "var(--muted)" : "var(--ink)"}
        />
        <IsoPitchedRoof
          x={item.x}
          y={item.y}
          w={item.w}
          d={item.d}
          z={item.h}
          ridgeH={item.roof}
          leftFill={powerOn ? "var(--high)" : "var(--road)"}
          rightFill={powerOn ? "var(--road)" : "var(--ink)"}
        />
        {renderWindows(item, district.power, powerOn)}
      </g>
    );
  }

  if (item.kind === "tower") {
    return (
      <g key={item.id}>
        <IsoBox
          x={item.x}
          y={item.y}
          w={item.w}
          d={item.d}
          h={item.h}
          topFill={powerOn ? "var(--surface)" : "var(--road)"}
          leftFill={powerOn ? "var(--water)" : "var(--road)"}
          rightFill={powerOn ? "var(--muted)" : "var(--ink)"}
        />
        {renderWindows(item, district.power, powerOn)}
      </g>
    );
  }

  if (item.kind === "factory") {
    return (
      <g key={item.id}>
        <IsoBox
          x={item.x}
          y={item.y}
          w={item.w}
          d={item.d}
          h={item.h}
          topFill={powerOn ? "var(--page)" : "var(--road)"}
          leftFill={powerOn ? "var(--muted)" : "var(--road)"}
          rightFill={powerOn ? "var(--road)" : "var(--ink)"}
        />
        <IsoPitchedRoof
          x={item.x}
          y={item.y}
          w={item.w * 0.5}
          d={item.d}
          z={item.h}
          ridgeH={0.55}
          leftFill={powerOn ? "var(--road)" : "var(--ink)"}
          rightFill={powerOn ? "var(--ink)" : "var(--ink)"}
        />
        <IsoPitchedRoof
          x={item.x + item.w * 0.5}
          y={item.y}
          w={item.w * 0.5}
          d={item.d}
          z={item.h}
          ridgeH={0.55}
          leftFill={powerOn ? "var(--road)" : "var(--ink)"}
          rightFill={powerOn ? "var(--ink)" : "var(--ink)"}
        />
      </g>
    );
  }

  if (item.kind === "chimney") {
    return (
      <IsoBox
        key={item.id}
        x={item.x}
        y={item.y}
        w={item.w}
        d={item.d}
        h={item.h}
        topFill={powerOn ? "var(--road)" : "var(--ink)"}
        leftFill={powerOn ? "var(--muted)" : "var(--road)"}
        rightFill={powerOn ? "var(--ink)" : "var(--ink)"}
      />
    );
  }

  if (item.kind === "tank") {
    return (
      <IsoBox
        key={item.id}
        x={item.x}
        y={item.y}
        w={item.w}
        d={item.d}
        h={item.h}
        topFill={powerOn ? "var(--surface)" : "var(--road)"}
        leftFill={powerOn ? "var(--page)" : "var(--road)"}
        rightFill={powerOn ? "var(--muted)" : "var(--ink)"}
      />
    );
  }

  // Green pavilion
  return (
    <g key={item.id}>
      <IsoBox
        x={item.x}
        y={item.y}
        w={item.w}
        d={item.d}
        h={item.h}
        topFill={powerOn ? "var(--surface)" : "var(--road)"}
        leftFill={powerOn ? "var(--park)" : "var(--road)"}
        rightFill={powerOn ? "var(--muted)" : "var(--ink)"}
      />
      {renderWindows(item, district.power, powerOn)}
    </g>
  );
}

function getEventShortLabel(type) {
  if (type === "TRAFFIC_JAM") return "Traffic jam";
  if (type === "POWER_OUTAGE") return "Power outage";
  return type;
}

export default function CityMap({
  districts,
  filter,
  selectedBlockId,
  actionHighlightedId,
  onSelectBlock,
}) {
  const byId = Object.fromEntries(districts.map((d) => [d.id, d]));

  const isDimmed = (id) => {
    if (filter !== "events") return false;
    const d = byId[id];
    return !d || d.activeEvent === null;
  };

  return (
    <div className="city-map-shell">
      <svg
        viewBox="-365 -26 730 455"
        className="city-map-svg"
        role="img"
        aria-label="Isometric city map"
      >
        {/* 1. Ground base with 1 unit thick edge */}
        <polygon
          points={isoPoints([
            [0, 20, 0],
            [20, 20, 0],
            [20, 20, -1],
            [0, 20, -1],
          ])}
          fill="var(--road)"
        />
        <polygon
          points={isoPoints([
            [20, 0, 0],
            [20, 20, 0],
            [20, 20, -1],
            [20, 0, -1],
          ])}
          fill="var(--ink)"
        />
        <polygon
          points={isoPoints([
            [0, 0, 0],
            [20, 0, 0],
            [20, 20, 0],
            [0, 20, 0],
          ])}
          fill="var(--page)"
        />

        {/* Per-block ground pads */}
        {Object.entries(BLOCK_BOUNDS).map(([id, b]) => {
          const d = byId[id];
          if (!d) return null;
          const powerOn = d.powerOn;
          const dimmed = isDimmed(id);
          let padFill = "var(--surface)";
          if (!powerOn) {
            padFill = "var(--ink)";
          } else if (id === "green") {
            padFill = "var(--park)";
          } else if (id === "residential") {
            padFill = "var(--park)";
          } else if (id === "industrial") {
            padFill = "var(--page)";
          }

          return (
            <g
              key={`pad-${id}`}
              className="iso-block-hit"
              opacity={dimmed ? 0.35 : 1}
              onClick={() => onSelectBlock && onSelectBlock(id)}
            >
              <polygon
                points={isoPoints([
                  [b.x0, b.y0, 0],
                  [b.x1, b.y0, 0],
                  [b.x1, b.y1, 0],
                  [b.x0, b.y1, 0],
                ])}
                fill={padFill}
                opacity={id === "residential" && powerOn ? 0.45 : 1}
              />
            </g>
          );
        })}

        {/* Green Zone pond & path */}
        {byId.green && (
          <g opacity={isDimmed("green") ? 0.35 : 1}>
            <polygon
              points={isoPoints([
                [14.2, 14.5, 0.02],
                [17.4, 14.5, 0.02],
                [17.4, 17.2, 0.02],
                [14.2, 17.2, 0.02],
              ])}
              fill={byId.green.powerOn ? "var(--water)" : "var(--road)"}
            />
            <polygon
              points={isoPoints([
                [11.4, 15.2, 0.02],
                [14.2, 15.2, 0.02],
                [14.2, 15.9, 0.02],
                [11.4, 15.9, 0.02],
              ])}
              fill={byId.green.powerOn ? "var(--page)" : "var(--road)"}
            />
          </g>
        )}

        {/* 2. Roads (x=9..11, y=9..11) and lane marks */}
        <polygon
          points={isoPoints([
            [9, 0, 0.01],
            [11, 0, 0.01],
            [11, 20, 0.01],
            [9, 20, 0.01],
          ])}
          fill="var(--road)"
        />
        <polygon
          points={isoPoints([
            [0, 9, 0.01],
            [20, 9, 0.01],
            [20, 11, 0.01],
            [0, 11, 0.01],
          ])}
          fill="var(--road)"
        />
        {(() => {
          const [xA1, yA1] = project(10, 0.4, 0.02);
          const [xA2, yA2] = project(10, 19.6, 0.02);
          const [xB1, yB1] = project(0.4, 10, 0.02);
          const [xB2, yB2] = project(19.6, 10, 0.02);
          return (
            <g stroke="var(--page)" strokeWidth="1.5" strokeDasharray="8 8" opacity="0.6">
              <line x1={xA1} y1={yA1} x2={xA2} y2={yA2} />
              <line x1={xB1} y1={yB1} x2={xB2} y2={yB2} />
            </g>
          );
        })()}

        {/* 3. Cars on the road beside each block */}
        {Object.entries(ROAD_LANES).map(([id, lane]) => {
          const d = byId[id];
          if (!d) return null;
          const isJam = d.activeEvent?.type === "TRAFFIC_JAM";
          const count = isJam ? 8 : getCarCount(d.traffic);
          const speed = getLevel(d.traffic).key;
          const dimmed = isDimmed(id);

          return (
            <g key={`cars-${id}`} opacity={dimmed ? 0.35 : 1}>
              {Array.from({ length: count }).map((_, idx) => {
                if (isJam) {
                  const offset = idx * 0.9;
                  const wx = lane.axis === "x" ? lane.startX + offset : lane.startX;
                  const wy = lane.axis === "y" ? lane.startY + offset : lane.startY;
                  const [cx, cy] = project(wx, wy, 0.14);
                  return (
                    <g key={`jam-${id}-${idx}`} transform={`translate(${cx}, ${cy})`}>
                      <rect
                        x="-6"
                        y="-4"
                        width="12"
                        height="7"
                        rx="2"
                        fill={CAR_COLOURS[idx]}
                        stroke="var(--ink)"
                        strokeWidth="0.8"
                      />
                    </g>
                  );
                }

                const [cx, cy] = project(lane.startX, lane.startY, 0.14);
                const delay = `${-(idx * 1.4)}s`;
                const animClass =
                  lane.axis === "x"
                    ? `iso-car-x iso-car-${speed}`
                    : `iso-car-y iso-car-${speed}`;

                return (
                  <g
                    key={`car-${id}-${idx}`}
                    transform={`translate(${cx}, ${cy})`}
                  >
                    <g className={animClass} style={{ animationDelay: delay }}>
                      <rect
                        x="-6"
                        y="-4"
                        width="12"
                        height="7"
                        rx="2"
                        fill={CAR_COLOURS[idx]}
                        stroke="var(--ink)"
                        strokeWidth="0.8"
                      />
                    </g>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* 4. Buildings and trees sorted back to front by x + y */}
        {ALL_ITEMS.map((item) => {
          const d = byId[item.districtId];
          if (!d) return null;
          const dimmed = isDimmed(item.districtId);
          return (
            <g
              key={item.id}
              className="iso-block-hit"
              opacity={dimmed ? 0.35 : 1}
              onClick={() => onSelectBlock && onSelectBlock(item.districtId)}
            >
              {renderStructure(item, d)}
            </g>
          );
        })}

        {/* 5. Pollution chimney puffs + soft flat haze + block outlines & warning markers */}
        {Object.entries(BLOCK_BOUNDS).map(([id, b]) => {
          const d = byId[id];
          if (!d) return null;
          const dimmed = isDimmed(id);
          const pollLevel = getLevel(d.pollution).key;
          const hazeOpacity =
            pollLevel === "low" ? 0.06 : pollLevel === "medium" ? 0.14 : 0.24;
          const hasEvent = d.activeEvent !== null;
          const isActionHighlight = actionHighlightedId === id;
          const isSelected = selectedBlockId === id;

          const center = project((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 4.4);

          return (
            <g key={`overlay-${id}`} opacity={dimmed ? 0.35 : 1} pointerEvents="none">
              {/* Industrial chimney puffs */}
              {id === "industrial" && (
                <g>
                  {[0, 1, 2].map((p) => {
                    if (pollLevel === "low" && p > 0) return null;
                    if (pollLevel === "medium" && p > 1) return null;
                    const [px, py] = project(5.4 + p * 0.6, 12.6, 4.0 + p * 0.5);
                    return (
                      <circle
                        key={`puff-${p}`}
                        cx={px}
                        cy={py}
                        r={6 + p * 2}
                        fill="var(--muted)"
                        opacity="0.45"
                      />
                    );
                  })}
                </g>
              )}

              {/* Soft flat haze over the block */}
              <polygon
                points={isoPoints([
                  [b.x0 + 0.3, b.y0 + 0.3, 0.2],
                  [b.x1 - 0.3, b.y0 + 0.3, 0.2],
                  [b.x1 - 0.3, b.y1 - 0.3, 0.2],
                  [b.x0 + 0.3, b.y1 - 0.3, 0.2],
                ])}
                fill="var(--muted)"
                opacity={hazeOpacity}
              />

              {/* Event, action success, or selection outline */}
              {(hasEvent || isActionHighlight || isSelected) && (
                <polygon
                  points={isoPoints([
                    [b.x0, b.y0, 0.05],
                    [b.x1, b.y0, 0.05],
                    [b.x1, b.y1, 0.05],
                    [b.x0, b.y1, 0.05],
                  ])}
                  fill="none"
                  stroke={
                    hasEvent
                      ? "var(--high)"
                      : "var(--action)"
                  }
                  strokeWidth={hasEvent || isActionHighlight ? "3" : "2"}
                />
              )}

              {/* Active event warning marker */}
              {hasEvent && (
                <g transform={`translate(${center[0]}, ${center[1]})`}>
                  <rect
                    x="-46"
                    y="-14"
                    width="92"
                    height="22"
                    rx="6"
                    fill="var(--high)"
                  />
                  <text
                    x="0"
                    y="1"
                    textAnchor="middle"
                    fill="var(--surface)"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="Public Sans, sans-serif"
                  >
                    {getEventShortLabel(d.activeEvent.type)}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
