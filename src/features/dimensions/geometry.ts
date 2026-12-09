import type { DimensionSettings, Point, Room } from "../../types";

/* =========================================
   CONSTANTS
========================================= */

export const PPM = 80;

export const GEOMETRY_EPSILON = 0.000001;

export const MIN_DIMENSION = 0.001;

export type MeasureUnit = "m" | "cm" | "mm";

const UNIT_FACTORS: Record<MeasureUnit, number> = {
  m: 1,
  cm: 100,
  mm: 1000,
};

/* =========================================
   VALIDATION
========================================= */

export const isValidPoint = (point: Point): boolean =>
  Number.isFinite(point.x) && Number.isFinite(point.y);

export const isValidDimension = (value: number): boolean =>
  Number.isFinite(value) && value > 0;

export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/* =========================================
   UNIT CONVERSION
========================================= */

export const metersToPixels = (meters: number): number => meters * PPM;

export const pixelsToMeters = (pixels: number): number => pixels / PPM;

export const convertMeters = (meters: number, unit: MeasureUnit): number =>
  meters * UNIT_FACTORS[unit];

export const convertToMeters = (value: number, unit: MeasureUnit): number =>
  value / UNIT_FACTORS[unit];

export const pointToPixels = (point: Point): Point => ({
  x: metersToPixels(point.x),
  y: metersToPixels(point.y),
});

export const pointToMeters = (point: Point): Point => ({
  x: pixelsToMeters(point.x),
  y: pixelsToMeters(point.y),
});

/* =========================================
   PRECISION
========================================= */

export const roundToPrecision = (value: number, decimals = 3): number => {
  if (!Number.isFinite(value)) return value;

  const precision = clamp(Math.trunc(decimals), 0, 10);

  const factor = 10 ** precision;

  return Math.round(value * factor) / factor;
};

export const approximatelyEqual = (
  a: number,
  b: number,
  tolerance = GEOMETRY_EPSILON,
): boolean => Math.abs(a - b) <= tolerance;

export const snapToIncrement = (value: number, increment: number): number => {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(increment) ||
    increment <= 0
  ) {
    return value;
  }

  return roundToPrecision(Math.round(value / increment) * increment, 6);
};

/* =========================================
   FORMATTING
========================================= */

const normalizeDecimals = (decimals: number): number =>
  clamp(Number.isFinite(decimals) ? Math.trunc(decimals) : 2, 0, 6);

export const formatNumber = (value: number, decimals = 2): string => {
  if (!Number.isFinite(value)) return "—";

  const precision = normalizeDecimals(decimals);

  const normalizedValue = Object.is(value, -0) ? 0 : value;

  return normalizedValue.toLocaleString("pt-BR", {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
};

export const formatMeasure = (
  meters: number,
  settings: DimensionSettings,
): string => {
  if (!Number.isFinite(meters)) return "—";

  const value = convertMeters(meters, settings.unit);

  return `${formatNumber(value, settings.decimals)} ${settings.unit}`;
};

export const formatArea = (area: number, decimals = 2): string =>
  Number.isFinite(area) && area >= 0
    ? `${formatNumber(area, decimals)} m²`
    : "—";

export const formatVolume = (volume: number, decimals = 3): string =>
  Number.isFinite(volume) && volume >= 0
    ? `${formatNumber(volume, decimals)} m³`
    : "—";

export const formatAngle = (angle: number, decimals = 1): string =>
  Number.isFinite(angle) ? `${formatNumber(angle, decimals)}°` : "—";

export const formatRoomDimensions = (
  room: Pick<Room, "width" | "length">,
  settings: DimensionSettings,
): string => {
  if (!isValidDimension(room.width) || !isValidDimension(room.length)) {
    return "—";
  }

  const width = convertMeters(room.width, settings.unit);

  const length = convertMeters(room.length, settings.unit);

  return `${formatNumber(width, settings.decimals)} × ${formatNumber(
    length,
    settings.decimals,
  )} ${settings.unit}`;
};

/* =========================================
   BASIC GEOMETRY
========================================= */

export const distance = (a: Point, b: Point): number =>
  Math.hypot(b.x - a.x, b.y - a.y);

export const distanceSquared = (a: Point, b: Point): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  return dx * dx + dy * dy;
};

export const midpoint = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

export const interpolatePoint = (
  start: Point,
  end: Point,
  factor: number,
): Point => ({
  x: start.x + (end.x - start.x) * factor,
  y: start.y + (end.y - start.y) * factor,
});

export const normalizeVector = (vector: Point): Point => {
  const length = Math.hypot(vector.x, vector.y);

  if (length < GEOMETRY_EPSILON) {
    return { x: 0, y: 0 };
  }

  return {
    x: vector.x / length,
    y: vector.y / length,
  };
};

export const segmentDirection = (start: Point, end: Point): Point =>
  normalizeVector({
    x: end.x - start.x,
    y: end.y - start.y,
  });

export const segmentNormal = (start: Point, end: Point): Point => {
  const direction = segmentDirection(start, end);

  return {
    x: -direction.y,
    y: direction.x,
  };
};

export const offsetPoint = (
  point: Point,
  normal: Point,
  offset: number,
): Point => ({
  x: point.x + normal.x * offset,
  y: point.y + normal.y * offset,
});

export const dotProduct = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;

export const crossProduct = (a: Point, b: Point): number =>
  a.x * b.y - a.y * b.x;

/* =========================================
   ANGLES
========================================= */

export const degreesToRadians = (degrees: number): number =>
  (degrees * Math.PI) / 180;

export const radiansToDegrees = (radians: number): number =>
  (radians * 180) / Math.PI;

export const normalizeAngle = (angle: number): number =>
  ((angle % 360) + 360) % 360;

export const segmentAngle = (start: Point, end: Point): number =>
  normalizeAngle(
    radiansToDegrees(Math.atan2(end.y - start.y, end.x - start.x)),
  );

export const readableTextAngle = (angle: number): number => {
  let normalized = ((((angle + 180) % 360) + 360) % 360) - 180;

  if (normalized > 90) normalized -= 180;

  if (normalized < -90) normalized += 180;

  return normalized;
};

export const angleBetweenSegments = (
  aStart: Point,
  aEnd: Point,
  bStart: Point,
  bEnd: Point,
): number | null => {
  if (
    distance(aStart, aEnd) < GEOMETRY_EPSILON ||
    distance(bStart, bEnd) < GEOMETRY_EPSILON
  ) {
    return null;
  }

  const a = segmentDirection(aStart, aEnd);
  const b = segmentDirection(bStart, bEnd);

  return radiansToDegrees(Math.acos(clamp(dotProduct(a, b), -1, 1)));
};

/* =========================================
   ROOM CALCULATIONS
========================================= */

export const roomArea = (room: Pick<Room, "width" | "length">): number =>
  isValidDimension(room.width) && isValidDimension(room.length)
    ? room.width * room.length
    : 0;

export const roomPerimeter = (room: Pick<Room, "width" | "length">): number =>
  isValidDimension(room.width) && isValidDimension(room.length)
    ? 2 * (room.width + room.length)
    : 0;

export const roomDiagonal = (room: Pick<Room, "width" | "length">): number =>
  isValidDimension(room.width) && isValidDimension(room.length)
    ? Math.hypot(room.width, room.length)
    : 0;

export const roomCenter = (
  room: Pick<Room, "x" | "y" | "width" | "length">,
): Point => ({
  x: room.x + room.width / 2,
  y: room.y + room.length / 2,
});

export const roomVolume = (
  room: Pick<Room, "width" | "length">,
  height: number,
): number => (isValidDimension(height) ? roomArea(room) * height : 0);

export const roomBounds = (
  room: Pick<Room, "x" | "y" | "width" | "length">,
) => ({
  minX: room.x,
  minY: room.y,

  maxX: room.x + room.width,
  maxY: room.y + room.length,

  width: room.width,
  height: room.length,
});

export const roomCorners = (
  room: Pick<Room, "x" | "y" | "width" | "length">,
): Point[] => [
  {
    x: room.x,
    y: room.y,
  },
  {
    x: room.x + room.width,
    y: room.y,
  },
  {
    x: room.x + room.width,
    y: room.y + room.length,
  },
  {
    x: room.x,
    y: room.y + room.length,
  },
];

/* =========================================
   POLYGON GEOMETRY
========================================= */

export const polygonSignedArea = (points: Point[]): number => {
  if (points.length < 3 || !points.every(isValidPoint)) {
    return 0;
  }

  let area = 0;

  for (let i = 0; i < points.length; i++) {
    const current = points[i];

    const next = points[(i + 1) % points.length];

    area += current.x * next.y - next.x * current.y;
  }

  return area / 2;
};

export const polygonArea = (points: Point[]): number =>
  Math.abs(polygonSignedArea(points));

export const polygonPerimeter = (points: Point[]): number => {
  if (points.length < 3 || !points.every(isValidPoint)) {
    return 0;
  }

  return points.reduce(
    (total, point, index) =>
      total + distance(point, points[(index + 1) % points.length]),
    0,
  );
};

export const polygonCentroid = (points: Point[]): Point | null => {
  const area = polygonSignedArea(points);

  if (Math.abs(area) < GEOMETRY_EPSILON) {
    return null;
  }

  let x = 0;
  let y = 0;

  for (let i = 0; i < points.length; i++) {
    const a = points[i];

    const b = points[(i + 1) % points.length];

    const cross = a.x * b.y - b.x * a.y;

    x += (a.x + b.x) * cross;
    y += (a.y + b.y) * cross;
  }

  return {
    x: x / (6 * area),
    y: y / (6 * area),
  };
};

/* =========================================
   PROJECTION
========================================= */

export const projectPointToSegment = (
  point: Point,
  start: Point,
  end: Point,
) => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared < GEOMETRY_EPSILON * GEOMETRY_EPSILON) {
    return {
      point: { ...start },
      offset: 0,
      distance: distance(point, start),
    };
  }

  const offset = clamp(
    ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
    0,
    1,
  );

  const projectedPoint = {
    x: start.x + dx * offset,
    y: start.y + dy * offset,
  };

  return {
    point: projectedPoint,
    offset,
    distance: distance(point, projectedPoint),
  };
};

export const distanceToSegment = (
  point: Point,
  start: Point,
  end: Point,
): number => projectPointToSegment(point, start, end).distance;

/* =========================================
   DIMENSION GEOMETRY
========================================= */

export const createDimensionGeometry = (
  start: Point,
  end: Point,
  offset: number,
  reverse = false,
) => {
  const length = distance(start, end);

  const direction = segmentDirection(start, end);

  const baseNormal = segmentNormal(start, end);

  const normal = {
    x: baseNormal.x * (reverse ? -1 : 1),
    y: baseNormal.y * (reverse ? -1 : 1),
  };

  const dimensionStart = offsetPoint(start, normal, offset);

  const dimensionEnd = offsetPoint(end, normal, offset);

  return {
    start,
    end,

    length,
    direction,
    normal,

    dimensionStart,
    dimensionEnd,

    center: midpoint(dimensionStart, dimensionEnd),

    angle: readableTextAngle(segmentAngle(start, end)),
  };
};

/* =========================================
   ARCHITECTURAL SCALE
========================================= */

export const ARCHITECTURAL_SCALES = [
  10, 20, 25, 50, 75, 100, 125, 200, 500,
] as const;

export type ArchitecturalScale = (typeof ARCHITECTURAL_SCALES)[number];

export const realMetersToPaperMillimeters = (
  meters: number,
  scale: ArchitecturalScale,
): number => (meters * 1000) / scale;

export const paperMillimetersToRealMeters = (
  millimeters: number,
  scale: ArchitecturalScale,
): number => (millimeters * scale) / 1000;

export const formatArchitecturalScale = (scale: ArchitecturalScale): string =>
  `1:${scale}`;

/* =========================================
   SCREEN GEOMETRY
========================================= */

export const screenToWorld = (
  point: Point,
  position: Point,
  scale: number,
): Point => {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;

  return {
    x: (point.x - position.x) / safeScale,
    y: (point.y - position.y) / safeScale,
  };
};

export const worldToScreen = (
  point: Point,
  position: Point,
  scale: number,
): Point => {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;

  return {
    x: point.x * safeScale + position.x,
    y: point.y * safeScale + position.y,
  };
};

export const screenToMeters = (
  point: Point,
  position: Point,
  scale: number,
): Point => pointToMeters(screenToWorld(point, position, scale));

export const metersToScreen = (
  point: Point,
  position: Point,
  scale: number,
): Point => worldToScreen(pointToPixels(point), position, scale);
