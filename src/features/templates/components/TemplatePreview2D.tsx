import { shapePieces, shapeArea, shapeLabel } from "../../geometry/roomShape";
import { memo, useId, useMemo } from "react";
import { getDefinition } from "@/features/furniture/catalog";
import type { Project } from "@/types";

type Room = Project["rooms"][number];
type Wall = Project["walls"][number];
type Opening = Project["openings"][number];
type Furniture = Project["furniture"][number];
const positive = (n: number) => Number.isFinite(n) && n > 0;
const finite = (...values: number[]) => values.every(Number.isFinite);
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const wallColor = "#35413c";
const outline = "#78827b";
const areaFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function Floor({ room, id }: { room: Room; id: string }) {
  const finish = room.floorFinish;
  const name = normalize(`${finish?.name ?? ""} ${room.floor} ${room.name}`);
  const wood =
    /madeira|carvalho|laminado|vinil|wood/.test(name) ||
    finish?.pattern === "brick";
  const solid = /concreto|cimento|concrete/.test(name);
  const color = finish?.color || room.color || "#e6e1d7";
  const w = clamp(
    positive(finish?.tileWidth ?? 0) ? finish!.tileWidth : wood ? 0.2 : 0.6,
    0.08,
    3,
  );
  const h = clamp(
    positive(finish?.tileLength ?? 0) ? finish!.tileLength : wood ? 1.2 : 0.6,
    0.08,
    3,
  );
  const grout = clamp(finish?.groutWidth || 0.005, 0.005, 0.025);
  return (
    <g>
      <defs>
        <pattern
          id={id}
          patternUnits="userSpaceOnUse"
          width={w * (wood ? 2 : 1)}
          height={h}
          patternTransform={`rotate(${finish?.rotation || 0})`}
        >
          <rect width={w * (wood ? 2 : 1)} height={h} fill={color} />
          {!solid && (
            <path
              d={
                wood
                  ? `M0 0V${h} M${w} 0V${h} M0 0H${w} M${w} ${h / 2}H${w * 2}`
                  : `M0 ${h}V0H${w}`
              }
              fill="none"
              stroke={finish?.groutColor || "#a7a69e"}
              strokeWidth={grout}
              opacity={0.8}
            />
          )}
          {wood && (
            <path
              d={`M${w * 0.35} 0V${h} M${w * 1.65} 0V${h}`}
              stroke="#805c39"
              strokeWidth=".009"
              opacity=".10"
            />
          )}
        </pattern>
      </defs>
      {shapePieces(room).map((p,i)=><rect key={i} x={p.x} y={p.y} width={p.width} height={p.length} fill={`url(#${id})`}/>)}
    </g>
  );
}

function FurnitureSymbol({ item }: { item: Furniture }) {
  const w = item.width,
    d = item.depth;
  const kind = getDefinition(item.definitionId)?.kind;
  const name = normalize(`${item.name} ${item.definitionId}`);
  const is = (pattern: RegExp) => pattern.test(name);
  const color = item.color || "#c3c5b9";
  const secondary = item.secondaryColor || "#e7e3d8";
  // Symbols are drawn in a normalized unit square, then scaled to actual furniture size.
  const rect = (
    x: number,
    y: number,
    width: number,
    height: number,
    fill: string,
    rx = 0.04,
  ) => (
    <rect
      {...{ x, y, width, height, fill, rx }}
      stroke={outline}
      strokeWidth=".012"
    />
  );
  let symbol;
  if (kind === "bed" || is(/cama|bed/)) {
    symbol = (
      <>
        {rect(0, 0, 1, 1, color)}
        {rect(0.045, 0.065, 0.91, 0.89, "#faf8f2")}
        {rect(0.08, 0.1, w > 1.2 ? 0.39 : 0.84, 0.19, "#fffdf9")}
        {w > 1.2 && rect(0.53, 0.1, 0.39, 0.19, "#fffdf9")}
        {rect(0.065, 0.35, 0.87, 0.59, secondary)}
        <path
          d="M.065 .44H.935"
          stroke={outline}
          opacity=".6"
          strokeWidth=".012"
        />
      </>
    );
  } else if (kind === "sofa" || is(/sofa|poltrona|arm.?chair/)) {
    const seats = w > 1.9 ? 3 : w > 1.25 ? 2 : 1;
    symbol = (
      <>
        {rect(0, 0, 1, 1, color, 0.075)}
        {rect(0.08, 0.03, 0.84, 0.22, secondary)}
        {Array.from({ length: seats }, (_, i) => (
          <rect
            key={i}
            x={0.13 + (i * 0.74) / seats}
            y=".28"
            width={0.74 / seats - 0.018}
            height=".64"
            rx=".06"
            fill={secondary}
            stroke={outline}
            strokeWidth=".012"
          />
        ))}
        {rect(0.015, 0.25, 0.11, 0.69, color)}
        {rect(0.875, 0.25, 0.11, 0.69, color)}
      </>
    );
  } else if (kind === "chair" || is(/cadeira|chair|banqueta/)) {
    symbol = (
      <>
        {rect(0.08, 0.09, 0.84, 0.83, color, 0.12)}
        {rect(0.08, 0.03, 0.84, 0.19, secondary, 0.08)}
        {rect(0.18, 0.26, 0.64, 0.58, secondary, 0.1)}
      </>
    );
  } else if (is(/vaso|toilet/)) {
    symbol = (
      <>
        {rect(0.12, 0.02, 0.76, 0.28, "#fcfcf9")}
        <ellipse
          cx=".5"
          cy=".59"
          rx=".37"
          ry=".39"
          fill="#fff"
          stroke={outline}
          strokeWidth=".02"
        />
        <ellipse
          cx=".5"
          cy=".60"
          rx=".24"
          ry=".25"
          fill="#d9e4e4"
          stroke="#a0afac"
          strokeWidth=".015"
        />
      </>
    );
  } else if (kind === "sink" || is(/cuba|pia|sink|lavatorio/)) {
    symbol = (
      <>
        {rect(0, 0, 1, 1, color)}
        {rect(0.15, 0.19, 0.7, 0.65, "#eef3f1", 0.15)}
        <ellipse cx=".5" cy=".52" rx=".22" ry=".22" fill="#c8d4d2" />
        <circle cx=".5" cy=".12" r=".045" fill="#788a89" />
      </>
    );
  } else if (kind === "stove" || is(/cooktop|fogao|stove/)) {
    symbol = (
      <>
        {rect(0, 0, 1, 1, "#384340")}
        {[0.28, 0.72].flatMap((x) =>
          [0.28, 0.72].map((y) => (
            <g key={`${x}-${y}`}>
              <circle
                {...{ cx: x, cy: y }}
                r=".16"
                fill="#68716e"
                stroke="#aeb5b0"
                strokeWidth=".012"
              />
              <circle {...{ cx: x, cy: y }} r=".075" fill="#303a38" />
            </g>
          )),
        )}
      </>
    );
  } else if (kind === "plant" || is(/planta|plant|costela/)) {
    symbol = (
      <>
        <circle
          cx=".5"
          cy=".5"
          r=".39"
          fill="#b59d7e"
          stroke={outline}
          strokeWidth=".018"
        />
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse
            key={i}
            cx=".5"
            cy=".28"
            rx=".15"
            ry=".26"
            fill={i % 2 ? "#729473" : "#416b52"}
            transform={`rotate(${(i * 360) / 7} .5 .5)`}
          />
        ))}
      </>
    );
  } else if (kind === "rug" || is(/tapete|rug/)) {
    symbol = (
      <>
        {rect(0, 0, 1, 1, color, 0.025)}
        <rect
          x=".05"
          y=".05"
          width=".9"
          height=".9"
          rx=".02"
          fill="none"
          stroke={secondary}
          strokeWidth=".025"
        />
        {[0.12, 0.88].map((x) => (
          <path
            key={x}
            d={`M${x} .08V.92`}
            stroke={secondary}
            strokeWidth=".02"
          />
        ))}
      </>
    );
  } else if (is(/chuveiro|box de banho|shower/)) {
    symbol = (
      <>
        {rect(0, 0, 1, 1, "#d2e5e6", 0.02)}
        <path d="M0 0L1 1 M1 0L0 1" stroke="#93b5b9" strokeWidth=".012" />
        <circle cx=".5" cy=".5" r=".065" fill="#9aafae" />
      </>
    );
  } else if (is(/geladeira|fridge|refrigerador/)) {
    symbol = (
      <>
        {rect(0, 0, 1, 1, "#e1e5e4")}
        {rect(0.04, 0.05, 0.92, 0.86, "#eef0ef")}
        <path
          d="M.08 .88H.92 M.16 .84H.36"
          stroke="#80918d"
          strokeWidth=".025"
        />
      </>
    );
  } else if (kind === "washer" || is(/lavadora|maquina.de.lavar|washer/)) {
    symbol = (
      <>
        {rect(0, 0, 1, 1, "#f4f4f2")}
        <circle
          cx=".5"
          cy=".51"
          r=".30"
          fill="#d0dbdc"
          stroke={outline}
          strokeWidth=".022"
        />
        <path d="M.08 .14H.92" stroke={outline} strokeWidth=".018" />
      </>
    );
  } else if (kind === "table" || is(/mesa|table/)) {
    symbol = is(/round|redond|circular/) ? (
      <ellipse
        cx=".5"
        cy=".5"
        rx=".49"
        ry=".49"
        fill={color}
        stroke={outline}
        strokeWidth=".018"
      />
    ) : (
      rect(0, 0, 1, 1, color, 0.07)
    );
  } else if (kind === "tv" || is(/televis|\btv\b/)) {
    symbol = (
      <>
        {rect(0, 0.15, 1, 0.7, "#384744", 0.02)}
        <path d="M.08 .7H.92" stroke="#81928b" strokeWidth=".025" />
      </>
    );
  } else {
    symbol = (
      <>
        {rect(0, 0, 1, 1, color)}
        {rect(0.045, 0.045, 0.91, 0.85, secondary, 0.02)}
        <path
          d="M.5 .06V.89 M.08 .93H.92"
          stroke={outline}
          strokeWidth=".014"
          opacity=".8"
        />
      </>
    );
  }
  return (
    <g
      transform={`translate(${item.x} ${item.y}) rotate(${item.rotation || 0}) scale(${item.flipX ? -1 : 1} ${item.flipY ? -1 : 1})`}
    >
      <g transform={`translate(${-w / 2} ${-d / 2}) scale(${w} ${d})`}>
        {kind !== "rug" && (
          <rect
            x=".025"
            y=".035"
            width="1"
            height="1"
            rx=".05"
            fill="#26392c"
            opacity=".12"
          />
        )}
        {symbol}
      </g>
    </g>
  );
}

function WallDrawing({ wall, openings }: { wall: Wall; openings: Opening[] }) {
  const dx = wall.end.x - wall.start.x,
    dy = wall.end.y - wall.start.y;
  const length = Math.hypot(dx, dy);
  if (!positive(length)) return null;
  const thickness = positive(wall.thickness) ? wall.thickness : 0.12;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const spans = openings
    .filter((o) => positive(o.width) && finite(o.offset))
    .map((o) => ({
      o,
      start: clamp(o.offset * length - o.width / 2, 0, length),
      end: clamp(o.offset * length + o.width / 2, 0, length),
    }))
    .filter((s) => s.end > s.start)
    .sort((a, b) => a.start - b.start);
  const segments: { start: number; end: number }[] = [];
  let cursor = 0;
  for (const s of spans) {
    if (s.start > cursor) segments.push({ start: cursor, end: s.start });
    cursor = Math.max(cursor, s.end);
  }
  if (cursor < length) segments.push({ start: cursor, end: length });
  return (
    <g
      transform={`translate(${wall.start.x} ${wall.start.y}) rotate(${angle})`}
    >
      {segments.map((s) => (
        <rect
          key={s.start}
          x={s.start}
          y={-thickness / 2}
          width={s.end - s.start}
          height={thickness}
          fill={wallColor}
        />
      ))}
      {spans.map(({ o, start, end }) => {
        const w = end - start,
          t = thickness / 2;
        if (o.kind === "window")
          return (
            <g key={o.id}>
              <rect
                x={start}
                y={-t}
                width={w}
                height={thickness}
                fill="#d6e9eb"
                stroke="#6e9197"
                strokeWidth=".015"
              />
              <path
                d={`M${start} ${-t * 0.45}H${end} M${start} ${t * 0.45}H${end} M${start + w / 2} ${-t}V${t}`}
                fill="none"
                stroke="#779da4"
                strokeWidth=".015"
              />
            </g>
          );
        if (o.openingType === "sliding" || normalize(o.name).includes("portao"))
          return (
            <g key={o.id}>
              <rect
                x={start}
                y={-t}
                width={w}
                height={thickness}
                fill="#d8ddd8"
                stroke={outline}
                strokeWidth=".015"
              />
              <path
                d={`M${start} ${-t / 2}H${start + w * 0.6} M${start + w * 0.4} ${t / 2}H${end}`}
                stroke="#71847d"
                strokeWidth=".035"
              />
            </g>
          );
        const leaves = o.leaves >= 2 && o.openingType !== "pivot" ? 2 : 1;
        const a =
          (clamp(Number.isFinite(o.openAngle) ? o.openAngle : 90, 0, 180) *
            Math.PI) /
          180;
        const vertical = o.openingDirection === "outside" ? -1 : 1;
        return (
          <g key={o.id}>
            <path
              d={`M${start} ${-t}V${t} M${end} ${-t}V${t}`}
              stroke={wallColor}
              strokeWidth=".025"
            />
            {Array.from({ length: leaves }, (_, i) => {
              const left = leaves === 2 ? i === 0 : o.openingSide === "left";
              const sign = left ? 1 : -1,
                r = w / leaves,
                hinge = left ? start : end;
              const x = hinge + sign * r * Math.cos(a),
                y = vertical * r * Math.sin(a);
              return (
                <g key={i}>
                  <path
                    d={`M${hinge} 0L${hinge + sign * r} 0 A${r} ${r} 0 0 ${sign * vertical > 0 ? 1 : 0} ${x} ${y}Z`}
                    fill="#f9f7ef"
                    fillOpacity=".24"
                  />
                  {a > 0 && (
                    <path
                      d={`M${hinge + sign * r} 0 A${r} ${r} 0 0 ${sign * vertical > 0 ? 1 : 0} ${x} ${y}`}
                      fill="none"
                      stroke="#8b9388"
                      strokeWidth=".016"
                    />
                  )}
                  <line
                    x1={hinge}
                    y1="0"
                    x2={x}
                    y2={y}
                    stroke="#8a765c"
                    strokeWidth=".04"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

export const TemplatePreview2D = memo(function TemplatePreview2D({
  project,
  interactive = false,
}: {
  project: Project;
  interactive?: boolean;
}) {
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const scene = useMemo(() => {
    const rooms = project.rooms.filter(
      (r) => finite(r.x, r.y) && positive(r.width) && positive(r.length),
    );
    const walls = project.walls.filter((w) =>
      finite(w.start.x, w.start.y, w.end.x, w.end.y),
    );
    const furniture = project.furniture
      .filter(
        (f) =>
          finite(f.x, f.y, f.rotation) &&
          positive(f.width) &&
          positive(f.depth),
      )
      .slice()
      .sort(
        (a, b) =>
          Number(/rug|tapete/.test(normalize(b.definitionId))) -
            Number(/rug|tapete/.test(normalize(a.definitionId))) ||
          (a.zIndex ?? 0) - (b.zIndex ?? 0),
      );
    const byWall = new Map<string, Opening[]>();
    for (const opening of project.openings) {
      const list = byWall.get(opening.wallId) ?? [];
      list.push(opening);
      byWall.set(opening.wallId, list);
    }
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    const add = (x: number, y: number) => {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    };
    for (const r of rooms) {
      add(r.x, r.y);
      add(r.x + r.width, r.y + r.length);
    }
    for (const w of walls) {
      const t = positive(w.thickness) ? w.thickness / 2 : 0.06;
      for (const p of [w.start, w.end]) {
        add(p.x - t, p.y - t);
        add(p.x + t, p.y + t);
      }
    }
    for (const f of furniture) {
      const a = ((f.rotation || 0) * Math.PI) / 180,
        x =
          (Math.abs(Math.cos(a)) * f.width + Math.abs(Math.sin(a)) * f.depth) /
          2,
        y =
          (Math.abs(Math.sin(a)) * f.width + Math.abs(Math.cos(a)) * f.depth) /
          2;
      add(f.x - x, f.y - y);
      add(f.x + x, f.y + y);
    }
    if (!finite(minX, minY, maxX, maxY)) {
      minX = 0;
      minY = 0;
      maxX = 1;
      maxY = 1;
    }
    const pad = Math.max(0.4, Math.max(maxX - minX, maxY - minY) * 0.065);
    return {
      rooms,
      walls,
      furniture,
      byWall,
      viewBox: `${minX - pad} ${minY - pad} ${Math.max(1, maxX - minX + 2 * pad)} ${Math.max(1, maxY - minY + 2 * pad)}`,
    };
  }, [project]);
  return (
    <svg
      className={`template-preview-2d ${interactive ? "interactive" : ""}`}
      viewBox={scene.viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Planta 2D de ${project.name}`}
    >
      <defs>
        <filter
          id={`${prefix}-shadow`}
          x="-15%"
          y="-15%"
          width="130%"
          height="130%"
          colorInterpolationFilters="sRGB"
        >
          <feDropShadow
            dx=".05"
            dy=".10"
            stdDeviation=".07"
            floodColor="#273b31"
            floodOpacity=".18"
          />
        </filter>
      </defs>
      <g filter={`url(#${prefix}-shadow)`}>
        {scene.rooms.map((r) => (
          <rect
            key={r.id}
            x={r.x}
            y={r.y}
            width={r.width}
            height={r.length}
            fill="#e0e0d8"
          />
        ))}
      </g>
      {scene.rooms.map((room, i) => (
        <Floor key={room.id} room={room} id={`${prefix}-floor-${i}`} />
      ))}
      {scene.furniture.map((item) => (
        <FurnitureSymbol key={item.id} item={item} />
      ))}
      {scene.walls.map((wall) => (
        <WallDrawing
          key={wall.id}
          wall={wall}
          openings={scene.byWall.get(wall.id) ?? []}
        />
      ))}
      {scene.rooms.map((room) => {
        const size = clamp(
          Math.min(room.width, room.length) * 0.115,
          0.09,
          interactive ? 0.23 : 0.19,
        );
        if (Math.min(room.width, room.length) < 0.85 && !interactive)
          return null;
        const maxChars = Math.max(
          4,
          Math.floor((room.width - 0.18) / (size * 0.57)),
        );
        const name =
          room.name.length > maxChars
            ? `${room.name.slice(0, Math.max(1, maxChars - 1)).trim()}…`
            : room.name;
        const {x,y}=shapeLabel(room);
        return (
          <g key={room.id} pointerEvents="none">
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              style={{
                fontSize: size,
                fontWeight: 600,
                fill: "#34453c",
                paintOrder: "stroke",
                stroke: "#f8f7f1",
                strokeWidth: size * 0.18,
                strokeLinejoin: "round",
              }}
            >
              {name}
            </text>
            {interactive && (
              <text
                x={x}
                y={y + size * 1.25}
                textAnchor="middle"
                dominantBaseline="central"
                style={{
                  fontSize: size * 0.78,
                  fill: "#52645a",
                  paintOrder: "stroke",
                  stroke: "#f8f7f1",
                  strokeWidth: size * 0.15,
                }}
              >
                {areaFormat.format(shapeArea(room))} m²
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
});
