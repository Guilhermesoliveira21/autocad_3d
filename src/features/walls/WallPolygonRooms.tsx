import { useMemo } from "react";
import { Group, Line, Text, Rect } from "react-konva";

import type { Point, Wall } from "../../types";

import {
  findClosedWallPolygons,
  polygonArea,
  polygonPerimeter,
} from "./wallGeometry";

/* =========================================
   CONFIGURATION
========================================= */

const PPM = 80;

const ROOM_STYLE = {
  fill: "#DCE8E54D",
  border: "#95B3A7",
  text: "#34443E",
  secondaryText: "#687A70",
  labelBackground: "#FFFFFF",
};

type WallPolygonRoomsProps = {
  walls: Wall[];
  scale: number;
  showLabels?: boolean;
  showArea?: boolean;
  showPerimeter?: boolean;
  showFill?: boolean;
};

/* =========================================
   POLYGON BOUNDS
========================================= */

function getPolygonBounds(points: Point[]) {
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));

  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));

  return {
    minX,
    maxX,
    minY,
    maxY,

    width: maxX - minX,
    height: maxY - minY,

    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/* =========================================
   POLYGON CENTROID
========================================= */

function getPolygonCentroid(points: Point[]): Point {
  let signedArea = 0;
  let x = 0;
  let y = 0;

  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const next = points[(index + 1) % points.length];

    const cross = current.x * next.y - next.x * current.y;

    signedArea += cross;

    x += (current.x + next.x) * cross;
    y += (current.y + next.y) * cross;
  }

  if (Math.abs(signedArea) < 0.000001) {
    const bounds = getPolygonBounds(points);

    return {
      x: bounds.centerX,
      y: bounds.centerY,
    };
  }

  return {
    x: x / (3 * signedArea),
    y: y / (3 * signedArea),
  };
}

/* =========================================
   POINT INSIDE POLYGON
========================================= */

function isPointInsidePolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];

    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

/* =========================================
   DISTANCE TO POLYGON EDGE
========================================= */

function distanceToSegment(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared < 0.000001) {
    return Math.hypot(point.x - start.x, point.y - start.y);
  }

  const projection = Math.max(
    0,
    Math.min(
      1,
      ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
    ),
  );

  return Math.hypot(
    point.x - (start.x + projection * dx),
    point.y - (start.y + projection * dy),
  );
}

function distanceToPolygon(point: Point, polygon: Point[]): number {
  let minimum = Infinity;

  for (let index = 0; index < polygon.length; index++) {
    const current = polygon[index];

    const next = polygon[(index + 1) % polygon.length];

    minimum = Math.min(minimum, distanceToSegment(point, current, next));
  }

  return minimum;
}

/* =========================================
   SMART LABEL POSITION
========================================= */

function getLabelPosition(points: Point[]): Point | null {
  const centroid = getPolygonCentroid(points);
  const bounds = getPolygonBounds(points);

  let bestPoint: Point | null = null;
  let bestDistance = -1;

  const evaluate = (point: Point) => {
    if (!isPointInsidePolygon(point, points)) {
      return;
    }

    const distance = distanceToPolygon(point, points);

    if (distance > bestDistance) {
      bestDistance = distance;
      bestPoint = point;
    }
  };

  evaluate(centroid);

  evaluate({
    x: bounds.centerX,
    y: bounds.centerY,
  });

  // Procura uma posição interna afastada
  // das paredes, inclusive em ambientes em L.

  const resolution = 16;

  for (let row = 0; row < resolution; row++) {
    for (let column = 0; column < resolution; column++) {
      evaluate({
        x: bounds.minX + ((column + 0.5) / resolution) * bounds.width,

        y: bounds.minY + ((row + 0.5) / resolution) * bounds.height,
      });
    }
  }

  return bestPoint;
}

/* =========================================
   STABLE POLYGON KEY
========================================= */

function getPolygonKey(points: Point[]): string {
  return points
    .map((point) => `${point.x.toFixed(6)}:${point.y.toFixed(6)}`)
    .sort()
    .join("|");
}

/* =========================================
   COMPONENT
========================================= */

export function WallPolygonRooms({
  walls,
  scale,
  showLabels = true,
  showArea = true,
  showPerimeter = false,
  showFill = true,
}: WallPolygonRoomsProps) {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;

  /* =======================================
     DETECT ROOMS
  ======================================= */

  const rooms = useMemo(() => {
    const uniquePolygons = new Set<string>();

    return findClosedWallPolygons(walls)
      .filter(
        (points) =>
          points.length >= 3 &&
          points.every(
            (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
          ),
      )
      .map((points) => ({
        id: getPolygonKey(points),

        points,

        area: polygonArea(points),

        perimeter: polygonPerimeter(points),

        bounds: getPolygonBounds(points),

        center: getLabelPosition(points),
      }))
      .filter((room) => {
        if (
          !Number.isFinite(room.area) ||
          room.area < 0.05 ||
          uniquePolygons.has(room.id)
        ) {
          return false;
        }

        uniquePolygons.add(room.id);

        return true;
      });
  }, [walls]);

  /* =======================================
     RENDER ROOMS
  ======================================= */

  return (
    <>
      {rooms.map((room, index) => {
        const screenWidth = room.bounds.width * PPM * safeScale;

        const screenHeight = room.bounds.height * PPM * safeScale;

        const showName = showLabels && screenWidth >= 55 && screenHeight >= 30;

        const showAreaLabel =
          showName && showArea && screenWidth >= 85 && screenHeight >= 48;

        const showPerimeterLabel =
          showAreaLabel &&
          showPerimeter &&
          screenWidth >= 130 &&
          screenHeight >= 75;

        const labelWidth = Math.min(140, screenWidth - 12);

        const labelHeight = showPerimeterLabel ? 50 : showAreaLabel ? 35 : 20;

        const x = (room.center?.x ?? 0) * PPM;
        const y = (room.center?.y ?? 0) * PPM;

        const labelFits =
          room.center !== null &&
          distanceToPolygon(room.center, room.points) * PPM * safeScale >=
            Math.hypot(labelWidth, labelHeight) / 2;

        return (
          <Group key={room.id} listening={false}>
            {/* SUPERFÍCIE DO AMBIENTE */}

            <Line
              points={room.points.flatMap((point) => [
                point.x * PPM,
                point.y * PPM,
              ])}
              closed
              fill={showFill ? ROOM_STYLE.fill : undefined}
              fillEnabled={showFill}
              stroke={ROOM_STYLE.border}
              strokeWidth={0.85 / safeScale}
              lineJoin="miter"
              listening={false}
              perfectDrawEnabled={false}
            />

            {/* ETIQUETA DO AMBIENTE */}

            {showName && labelFits && (
              <Group
                x={x}
                y={y}
                scaleX={1 / safeScale}
                scaleY={1 / safeScale}
                listening={false}
              >
                <Rect
                  x={-labelWidth / 2}
                  y={-labelHeight / 2}
                  width={labelWidth}
                  height={labelHeight}
                  fill={ROOM_STYLE.labelBackground}
                  opacity={0.85}
                  cornerRadius={4}
                  listening={false}
                />

                <Text
                  x={-labelWidth / 2 + 3}
                  y={-labelHeight / 2 + 4}
                  width={labelWidth - 6}
                  height={14}
                  text={`Ambiente ${index + 1}`}
                  align="center"
                  fontFamily="Inter, sans-serif"
                  fontSize={11}
                  fontStyle="bold"
                  fill={ROOM_STYLE.text}
                  wrap="none"
                  ellipsis
                  listening={false}
                />

                {showAreaLabel && (
                  <Text
                    x={-labelWidth / 2 + 3}
                    y={-labelHeight / 2 + 19}
                    width={labelWidth - 6}
                    text={`${room.area.toFixed(2)} m²`}
                    align="center"
                    fontFamily="Inter, sans-serif"
                    fontSize={10}
                    fill={ROOM_STYLE.secondaryText}
                    listening={false}
                  />
                )}

                {showPerimeterLabel && (
                  <Text
                    x={-labelWidth / 2 + 3}
                    y={-labelHeight / 2 + 33}
                    width={labelWidth - 6}
                    text={`P: ${room.perimeter.toFixed(2)} m`}
                    align="center"
                    fontFamily="Inter, sans-serif"
                    fontSize={9}
                    fill={ROOM_STYLE.secondaryText}
                    listening={false}
                  />
                )}
              </Group>
            )}
          </Group>
        );
      })}
    </>
  );
}
