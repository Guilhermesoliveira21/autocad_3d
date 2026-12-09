import { useRef, useState } from "react";
import type Konva from "konva";
import { Group, Line, Text } from "react-konva";

import { usePlanStore } from "../../store";
import type { Point, Wall } from "../../types";

import {
  calculateWallLength,
  calculateWallDirection,
  calculateMiterCorner,
  GEOMETRY_TOLERANCE,
  snapValue,
} from "../walls/wallGeometry";

import { WallEndpointHandle } from "../walls/WallEndpointHandle";
import { WallAngleIndicator } from "../walls/WallAngleIndicator";

const PPM = 80;
const EPSILON = 0.001;

const WALL_STYLE = {
  fill: "#D8DCD9",
  border: "#414B46",
  hatch: "#A5AEA8",
  hover: "#60A5FA",
  selected: "#2563EB",
  selectedFill: "#DBEAFE",
};

interface WallElementProps {
  wall: Wall;
  walls: Wall[];
  scale: number;
  onMetricEdit: (
    wall: Wall,
    metric: "length" | "angle",
    position: Point,
  ) => void;
}

type WallRect = {
  origin: Point;
  direction: Point;
  normal: Point;
  minX: number;
  maxX: number;
  halfThickness: number;
  polygon: Point[];
};

type Interval = [number, number];

// Converte a posição do mouse para coordenadas reais.
const worldPointer = (stage: Konva.Stage): Point | null => {
  const pointer = stage.getPointerPosition();

  if (!pointer) return null;

  return {
    x: (pointer.x - stage.x()) / stage.scaleX() / PPM,

    y: (pointer.y - stage.y()) / stage.scaleY() / PPM,
  };
};

// Cria a geometria retangular da parede,
// considerando as conexões com outras paredes.
const createWallRect = (wall: Wall, walls: Wall[]): WallRect | null => {
  const origin = {
    x: wall.start.x * PPM,
    y: wall.start.y * PPM,
  };

  const dx = (wall.end.x - wall.start.x) * PPM;
  const dy = (wall.end.y - wall.start.y) * PPM;

  const length = Math.hypot(dx, dy);
  const halfThickness = (wall.thickness * PPM) / 2;

  if (
    !Number.isFinite(length) ||
    !Number.isFinite(halfThickness) ||
    length < EPSILON ||
    halfThickness <= 0
  ) {
    return null;
  }

  const direction = {
    x: dx / length,
    y: dy / length,
  };

  const normal = {
    x: -direction.y,
    y: direction.x,
  };

  const toLocalPoint = (p: Point): Point => {
    const x = p.x * PPM - origin.x;
    const y = p.y * PPM - origin.y;
    return {
      x: x * direction.x + y * direction.y,
      y: x * normal.x + y * normal.y,
    };
  };

  // Meia-esquadria apenas quando duas extremidades realmente se encontram.
  // Junções T/X mantêm os contornos individuais e ocultam arestas internas.
  const corners = (endpoint: "start" | "end") => {
    const atStart = endpoint === "start";
    const x = atStart ? 0 : length;
    const fallback = [
      { x, y: -halfThickness },
      { x, y: halfThickness },
    ];
    const joint = wall[endpoint];
    const connected = walls.filter(
      (other) =>
        other.id !== wall.id &&
        [other.start, other.end].some(
          (p) => Math.hypot(p.x - joint.x, p.y - joint.y) <= GEOMETRY_TOLERANCE,
        ),
    );
    if (connected.length !== 1) return fallback;
    const other = connected[0];
    if (!Number.isFinite(other.thickness) || other.thickness <= 0)
      return fallback;
    const otherAtStart =
      Math.hypot(other.start.x - joint.x, other.start.y - joint.y) <=
      GEOMETRY_TOLERANCE;
    const d = calculateWallDirection(other);
    const outgoing = {
      x: direction.x * (atStart ? 1 : -1),
      y: direction.y * (atStart ? 1 : -1),
    };
    const otherOutgoing = {
      x: d.x * (otherAtStart ? 1 : -1),
      y: d.y * (otherAtStart ? 1 : -1),
    };
    return [-1, 1].map((side, i) => {
      const localSide = side * (atStart ? 1 : -1);
      const corner = calculateMiterCorner(
        joint,
        outgoing,
        otherOutgoing,
        wall.thickness,
        other.thickness,
        localSide,
        -localSide,
      );
      if (!corner) return fallback[i];
      const local = toLocalPoint(corner);
      return { x: local.x, y: side * halfThickness };
    });
  };
  const [startTop, startBottom] = corners("start");
  const [endTop, endBottom] = corners("end");
  const polygon =
    endTop.x > startTop.x + EPSILON && endBottom.x > startBottom.x + EPSILON
      ? [startTop, endTop, endBottom, startBottom]
      : [
          { x: 0, y: -halfThickness },
          { x: length, y: -halfThickness },
          { x: length, y: halfThickness },
          { x: 0, y: halfThickness },
        ];
  return {
    origin,
    direction,
    normal,
    polygon,
    minX: Math.min(...polygon.map((p) => p.x)),
    maxX: Math.max(...polygon.map((p) => p.x)),
    halfThickness,
  };
};

// Converte coordenadas locais em globais.
const toWorld = (rect: WallRect, point: Point): Point => ({
  x: rect.origin.x + rect.direction.x * point.x + rect.normal.x * point.y,

  y: rect.origin.y + rect.direction.y * point.x + rect.normal.y * point.y,
});

// Converte coordenadas globais em locais.
const toLocal = (rect: WallRect, point: Point): Point => {
  const dx = point.x - rect.origin.x;
  const dy = point.y - rect.origin.y;

  return {
    x: dx * rect.direction.x + dy * rect.direction.y,

    y: dx * rect.normal.x + dy * rect.normal.y,
  };
};

// Calcula a interseção de um segmento
// com o retângulo de outra parede.
const intersectSegment = (
  start: Point,
  end: Point,
  rect: WallRect,
): Interval | null => {
  const a = toLocal(rect, start);
  const b = toLocal(rect, end);

  let min = 0;
  let max = 1;

  // Recorte contra o polígono convexo, inclusive cantos inclinados.
  for (let i = 0; i < rect.polygon.length; i++) {
    const p = rect.polygon[i];
    const q = rect.polygon[(i + 1) % rect.polygon.length];
    const ex = q.x - p.x,
      ey = q.y - p.y;
    const f = ex * (a.y - p.y) - ey * (a.x - p.x);
    const delta = ex * (b.y - a.y) - ey * (b.x - a.x);
    if (Math.abs(delta) < 1e-9) {
      if (f < 0) return null;
      continue;
    }
    const t = -f / delta;
    if (delta > 0) min = Math.max(min, t);
    else max = Math.min(max, t);
    if (min >= max) return null;
  }

  return [min, max];
};

// Remove os intervalos internos dos contornos.
const subtractInterval = (
  intervals: Interval[],
  blocked: Interval,
): Interval[] => {
  return intervals.flatMap(([start, end]) => {
    const [blockedStart, blockedEnd] = blocked;

    if (blockedEnd <= start || blockedStart >= end) {
      return [[start, end] as Interval];
    }

    const result: Interval[] = [];

    if (blockedStart > start) {
      result.push([start, blockedStart]);
    }

    if (blockedEnd < end) {
      result.push([blockedEnd, end]);
    }

    return result;
  });
};

// Calcula somente os contornos externos,
// eliminando divisórias nas junções.
const getVisibleWallEdges = (
  rect: WallRect,
  neighbors: WallRect[],
): number[][] => {
  const edges = rect.polygon.map((start, i) => {
    const end = rect.polygon[(i + 1) % rect.polygon.length];
    const dx = end.x - start.x,
      dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    return { start, end, normal: { x: dy / length, y: -dx / length } };
  });

  return edges.flatMap((edge) => {
    let visible: Interval[] = [[0, 1]];

    const probeStart = toWorld(rect, {
      x: edge.start.x + edge.normal.x * EPSILON,

      y: edge.start.y + edge.normal.y * EPSILON,
    });

    const probeEnd = toWorld(rect, {
      x: edge.end.x + edge.normal.x * EPSILON,

      y: edge.end.y + edge.normal.y * EPSILON,
    });

    for (const neighbor of neighbors) {
      const blocked = intersectSegment(probeStart, probeEnd, neighbor);

      if (blocked) {
        visible = subtractInterval(visible, blocked);
      }

      if (!visible.length) break;
    }

    return visible
      .filter(([start, end]) => end - start > 1e-6)
      .map(([start, end]) => {
        const dx = edge.end.x - edge.start.x;
        const dy = edge.end.y - edge.start.y;

        return [
          edge.start.x + dx * start,
          edge.start.y + dy * start,

          edge.start.x + dx * end,
          edge.start.y + dy * end,
        ];
      });
  });
};

export function WallElement({
  wall,
  walls,
  scale,
  onMetricEdit,
}: WallElementProps) {
  const [hovered, setHovered] = useState(false);

  const selected = usePlanStore(
    (state) => state.selected?.type === "wall" && state.selected.id === wall.id,
  );

  const tool = usePlanStore((state) => state.tool);

  const setSelected = usePlanStore((state) => state.setSelected);

  const beginInteraction = usePlanStore((state) => state.beginInteraction);

  const previewWallTranslate = usePlanStore(
    (state) => state.previewWallTranslate,
  );

  const commitInteraction = usePlanStore((state) => state.commitInteraction);

  const settings = usePlanStore((state) => state.wallSettings);

  const startPointer = useRef<Point | null>(null);

  const appliedOffset = useRef<Point>({
    x: 0,
    y: 0,
  });

  const length = calculateWallLength(wall);

  const startX = wall.start.x * PPM;
  const startY = wall.start.y * PPM;

  const endX = wall.end.x * PPM;
  const endY = wall.end.y * PPM;

  const dx = endX - startX;
  const dy = endY - startY;

  const pixelLength = Math.hypot(dx, dy);

  const thickness = wall.thickness * PPM;
  const halfThickness = thickness / 2;

  const safeScale = Math.max(scale, 0.01);

  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  const borderColor = selected
    ? WALL_STYLE.selected
    : hovered
      ? WALL_STYLE.hover
      : WALL_STYLE.border;

  const fillColor = selected ? WALL_STYLE.selectedFill : WALL_STYLE.fill;

  const setCursor = (
    event: Konva.KonvaEventObject<MouseEvent>,
    cursor: string,
  ) => {
    const stage = event.target.getStage();

    if (stage) {
      stage.container().style.cursor = cursor;
    }
  };

  // Valida a geometria da parede.
  if (
    !Number.isFinite(pixelLength) ||
    !Number.isFinite(thickness) ||
    pixelLength < EPSILON ||
    thickness <= 0
  ) {
    return null;
  }

  // Calcula a parede considerando as junções.
  const wallRect = createWallRect(wall, walls);

  if (!wallRect) return null;

  // Calcula as geometrias das paredes vizinhas.
  const neighborRects = walls
    .filter((item) => item.id !== wall.id)
    .map((item) => createWallRect(item, walls))
    .filter((item): item is WallRect => item !== null);

  // Mantém somente os contornos externos.
  const visibleEdges = getVisibleWallEdges(wallRect, neighborRects);

  // Polígono visual da parede.
  const wallPoints = wallRect.polygon.flatMap((p) => [p.x, p.y]);

  const visualLength = wallRect.maxX - wallRect.minX;

  // Hachuras arquitetônicas.
  const hatchSpacing = Math.max(5 / safeScale, visualLength / 300);

  const showHatch = thickness * safeScale >= 8;

  const hatchLines = showHatch
    ? Array.from(
        {
          length: Math.ceil((visualLength + thickness) / hatchSpacing) + 1,
        },
        (_, index) => {
          const x = wallRect.minX + index * hatchSpacing - thickness;

          return (
            <Line
              key={`hatch-${index}`}
              points={[x, halfThickness, x + thickness, -halfThickness]}
              stroke={WALL_STYLE.hatch}
              strokeWidth={0.65 / safeScale}
              opacity={selected ? 0.25 : 0.55}
              listening={false}
              perfectDrawEnabled={false}
            />
          );
        },
      )
    : null;

  return (
    <>
      <Group
        draggable={tool === "select"}
        onMouseEnter={(event) => {
          setHovered(true);

          setCursor(event, tool === "select" ? "move" : "crosshair");
        }}
        onMouseLeave={(event) => {
          setHovered(false);
          setCursor(event, "default");
        }}
        onClick={(event) => {
          if (tool !== "select") return;

          event.cancelBubble = true;

          setSelected({
            type: "wall",
            id: wall.id,
          });
        }}
        onTap={(event) => {
          if (tool !== "select") return;

          event.cancelBubble = true;

          setSelected({
            type: "wall",
            id: wall.id,
          });
        }}
        onDragStart={(event) => {
          event.cancelBubble = true;

          setSelected({
            type: "wall",
            id: wall.id,
          });

          beginInteraction();

          const stage = event.target.getStage();

          startPointer.current = stage ? worldPointer(stage) : null;

          appliedOffset.current = {
            x: 0,
            y: 0,
          };
        }}
        onDragMove={(event) => {
          event.cancelBubble = true;

          const stage = event.target.getStage();
          const start = startPointer.current;

          const current = stage ? worldPointer(stage) : null;

          event.target.position({
            x: 0,
            y: 0,
          });

          if (!start || !current) return;

          const free = !settings.snapEnabled || event.evt.altKey;

          const target = {
            x: free
              ? current.x - start.x
              : snapValue(current.x - start.x, settings.lengthIncrement),

            y: free
              ? current.y - start.y
              : snapValue(current.y - start.y, settings.lengthIncrement),
          };

          const increment = {
            x: target.x - appliedOffset.current.x,

            y: target.y - appliedOffset.current.y,
          };

          if (Math.abs(increment.x) < 1e-6 && Math.abs(increment.y) < 1e-6) {
            return;
          }

          previewWallTranslate(
            wall.id,
            increment.x,
            increment.y,
            settings.connectedMode,
          );

          appliedOffset.current = target;
        }}
        onDragEnd={(event) => {
          event.cancelBubble = true;

          event.target.position({
            x: 0,
            y: 0,
          });

          startPointer.current = null;

          appliedOffset.current = {
            x: 0,
            y: 0,
          };

          commitInteraction();
        }}
      >
        <Group x={startX} y={startY} rotation={angle}>
          {/* Preenchimento da parede */}
          <Line
            points={wallPoints}
            closed
            fill={fillColor}
            strokeEnabled={false}
          />

          {/* Área de interação da parede */}
          <Line
            points={[0, 0, pixelLength, 0]}
            stroke="transparent"
            strokeWidth={thickness}
            hitStrokeWidth={Math.max(thickness, 18 / safeScale)}
          />

          {/* Hachuras */}
          <Group
            listening={false}
            clipFunc={(ctx) => {
              ctx.beginPath();
              wallRect.polygon.forEach((p, i) => {
                if (i === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
              });
              ctx.closePath();
            }}
          >
            {hatchLines}
          </Group>

          {/* Contornos sem divisórias internas */}
          {visibleEdges.map((points, index) => (
            <Line
              key={`wall-edge-${index}`}
              points={points}
              stroke={borderColor}
              strokeWidth={(selected ? 1.8 : 1.15) / safeScale}
              lineCap="butt"
              lineJoin="miter"
              listening={false}
              perfectDrawEnabled={false}
            />
          ))}

          {/* Destaque da parede selecionada */}
          {selected && (
            <Line
              points={[0, 0, pixelLength, 0]}
              stroke={WALL_STYLE.selected}
              strokeWidth={0.8 / safeScale}
              dash={[6 / safeScale, 4 / safeScale]}
              opacity={0.55}
              listening={false}
            />
          )}
        </Group>
      </Group>

      {/* Controles de edição */}
      {selected && (
        <>
          <WallEndpointHandle wall={wall} endpoint="start" scale={scale} />

          <WallEndpointHandle wall={wall} endpoint="end" scale={scale} />

          <Text
            x={((wall.start.x + wall.end.x) / 2) * PPM - 40 / safeScale}
            y={
              ((wall.start.y + wall.end.y) / 2) * PPM -
              halfThickness -
              18 / safeScale
            }
            width={80 / safeScale}
            align="center"
            text={`${length.toFixed(2)} m`}
            fontFamily="Inter, sans-serif"
            fontSize={12 / safeScale}
            fontStyle="bold"
            fill="#234B8F"
            onDblClick={(event) => {
              event.cancelBubble = true;

              const position = event.target.getStage()?.getPointerPosition();

              if (position) {
                onMetricEdit(wall, "length", position);
              }
            }}
          />

          <WallAngleIndicator
            wall={wall}
            scale={scale}
            onEdit={(position) => onMetricEdit(wall, "angle", position)}
          />
        </>
      )}
    </>
  );
}
