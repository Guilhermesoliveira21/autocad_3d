import type { Point, Project } from "@/types";

/* =========================================
   TYPES
========================================= */

export type ProjectBounds = {
  minX: number;
  minY: number;

  maxX: number;
  maxY: number;

  width: number;
  height: number;

  centerX: number;
  centerY: number;
};

export type ViewportSize = {
  width: number;
  height: number;
};

export type ViewportPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type FitViewportOptions = {
  padding?: number | Partial<ViewportPadding>;

  minScale?: number;
  maxScale?: number;

  targetScale?: number;
};

export type ViewportTransform = {
  scale: number;
  x: number;
  y: number;
};

type ProjectGeometry = Pick<Project, "walls" | "rooms" | "furniture" | "areas">;

/* =========================================
   CONFIGURATION
========================================= */

export const VIEWPORT_CONFIG = {
  defaultPadding: 56,

  minScale: 0.05,
  maxScale: 4,

  defaultScale: 1,

  minimumWorldSize: 0.01,

  epsilon: 0.000001,
};

/* =========================================
   HELPERS
========================================= */

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const isValidPoint = (point: Point): boolean =>
  Number.isFinite(point.x) && Number.isFinite(point.y);

const isPositiveNumber = (value: number): boolean =>
  Number.isFinite(value) && value > 0;

const safePadding = (value: number | undefined, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, value)
    : fallback;

/* =========================================
   BOUNDS CREATION
========================================= */

export function createBounds(
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): ProjectBounds {
  const left = Math.min(minX, maxX);
  const right = Math.max(minX, maxX);

  const top = Math.min(minY, maxY);
  const bottom = Math.max(minY, maxY);

  return {
    minX: left,
    minY: top,

    maxX: right,
    maxY: bottom,

    width: right - left,
    height: bottom - top,

    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  };
}

/* =========================================
   PROJECT BOUNDS
========================================= */

export function calculateProjectBounds(
  project: ProjectGeometry,
): ProjectBounds | null {
  let minX = Infinity;
  let minY = Infinity;

  let maxX = -Infinity;
  let maxY = -Infinity;

  let hasGeometry = false;

  const includePoint = (point: Point) => {
    if (!isValidPoint(point)) return;

    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);

    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);

    hasGeometry = true;
  };

  /* =======================================
     WALLS

     Considera a espessura física
     e a orientação de cada parede.
  ======================================= */

  for (const wall of project.walls ?? []) {
    if (!isValidPoint(wall.start) || !isValidPoint(wall.end)) {
      continue;
    }

    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;

    const length = Math.hypot(dx, dy);

    const thickness = isPositiveNumber(wall.thickness) ? wall.thickness : 0;

    const halfThickness = thickness / 2;

    if (length < VIEWPORT_CONFIG.epsilon) {
      includePoint({
        x: wall.start.x - halfThickness,
        y: wall.start.y - halfThickness,
      });

      includePoint({
        x: wall.start.x + halfThickness,
        y: wall.start.y + halfThickness,
      });

      continue;
    }

    const normalX = -dy / length;
    const normalY = dx / length;

    const offsetX = normalX * halfThickness;
    const offsetY = normalY * halfThickness;

    includePoint({
      x: wall.start.x + offsetX,
      y: wall.start.y + offsetY,
    });

    includePoint({
      x: wall.start.x - offsetX,
      y: wall.start.y - offsetY,
    });

    includePoint({
      x: wall.end.x + offsetX,
      y: wall.end.y + offsetY,
    });

    includePoint({
      x: wall.end.x - offsetX,
      y: wall.end.y - offsetY,
    });
  }

  /* =======================================
     ROOMS
  ======================================= */

  for (const room of [...(project.rooms ?? []), ...(project.areas ?? [])]) {
    if (
      !Number.isFinite(room.x) ||
      !Number.isFinite(room.y) ||
      !isPositiveNumber(room.width) ||
      !isPositiveNumber(room.length)
    ) {
      continue;
    }

    includePoint({
      x: room.x,
      y: room.y,
    });

    includePoint({
      x: room.x + room.width,
      y: room.y + room.length,
    });
  }

  /* =======================================
     FURNITURE

     Bounding box considerando rotação.
  ======================================= */

  for (const item of project.furniture ?? []) {
    if (
      !Number.isFinite(item.x) ||
      !Number.isFinite(item.y) ||
      !isPositiveNumber(item.width) ||
      !isPositiveNumber(item.depth)
    ) {
      continue;
    }

    const rotation = Number.isFinite(item.rotation) ? item.rotation : 0;

    const radians = (rotation * Math.PI) / 180;

    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));

    const halfWidth = item.width / 2;
    const halfDepth = item.depth / 2;

    const extentX = cos * halfWidth + sin * halfDepth;

    const extentY = sin * halfWidth + cos * halfDepth;

    includePoint({
      x: item.x - extentX,
      y: item.y - extentY,
    });

    includePoint({
      x: item.x + extentX,
      y: item.y + extentY,
    });
  }

  if (!hasGeometry) {
    return null;
  }

  return createBounds(minX, minY, maxX, maxY);
}

/* =========================================
   BOUNDS UTILITIES
========================================= */

export function expandBounds(
  bounds: ProjectBounds,
  padding: number,
): ProjectBounds {
  const amount = Number.isFinite(padding) ? Math.max(0, padding) : 0;

  return createBounds(
    bounds.minX - amount,
    bounds.minY - amount,

    bounds.maxX + amount,
    bounds.maxY + amount,
  );
}

export function mergeBounds(boundsList: ProjectBounds[]): ProjectBounds | null {
  if (boundsList.length === 0) {
    return null;
  }

  let minX = Infinity;
  let minY = Infinity;

  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const bounds of boundsList) {
    minX = Math.min(minX, bounds.minX);
    minY = Math.min(minY, bounds.minY);

    maxX = Math.max(maxX, bounds.maxX);
    maxY = Math.max(maxY, bounds.maxY);
  }

  return createBounds(minX, minY, maxX, maxY);
}

export function boundsContainPoint(
  bounds: ProjectBounds,
  point: Point,
): boolean {
  return (
    point.x >= bounds.minX &&
    point.x <= bounds.maxX &&
    point.y >= bounds.minY &&
    point.y <= bounds.maxY
  );
}

export function boundsIntersect(a: ProjectBounds, b: ProjectBounds): boolean {
  return (
    a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY
  );
}

/* =========================================
   VIEWPORT PADDING
========================================= */

function normalizePadding(
  padding: number | Partial<ViewportPadding> | undefined,
): ViewportPadding {
  const fallback = VIEWPORT_CONFIG.defaultPadding;

  if (typeof padding === "number") {
    const value = safePadding(padding, fallback);

    return {
      top: value,
      right: value,
      bottom: value,
      left: value,
    };
  }

  return {
    top: safePadding(padding?.top, fallback),

    right: safePadding(padding?.right, fallback),

    bottom: safePadding(padding?.bottom, fallback),

    left: safePadding(padding?.left, fallback),
  };
}

/* =========================================
   CENTER PROJECT
========================================= */

export function centerProjectInViewport(
  bounds: ProjectBounds,
  viewport: ViewportSize,
  pixelsPerMeter: number,
  scale = 1,
  padding: number | Partial<ViewportPadding> = 0,
): ViewportTransform {
  const safeScale = isPositiveNumber(scale)
    ? scale
    : VIEWPORT_CONFIG.defaultScale;

  const ppm = isPositiveNumber(pixelsPerMeter) ? pixelsPerMeter : 80;

  const width = isPositiveNumber(viewport.width) ? viewport.width : 1;

  const height = isPositiveNumber(viewport.height) ? viewport.height : 1;

  const inset = normalizePadding(padding);

  const availableWidth = Math.max(1, width - inset.left - inset.right);

  const availableHeight = Math.max(1, height - inset.top - inset.bottom);

  const centerX = inset.left + availableWidth / 2;

  const centerY = inset.top + availableHeight / 2;

  return {
    scale: safeScale,

    x: centerX - bounds.centerX * ppm * safeScale,

    y: centerY - bounds.centerY * ppm * safeScale,
  };
}

/* =========================================
   FIT PROJECT TO VIEWPORT

   Mantém compatibilidade com a assinatura
   anterior que recebia padding numérico.
========================================= */

export function fitProjectToViewport(
  bounds: ProjectBounds,
  viewport: ViewportSize,
  pixelsPerMeter: number,
  paddingOrOptions:
    | number
    | FitViewportOptions = VIEWPORT_CONFIG.defaultPadding,
): ViewportTransform {
  const options: FitViewportOptions =
    typeof paddingOrOptions === "number"
      ? { padding: paddingOrOptions }
      : paddingOrOptions;

  const padding = normalizePadding(options.padding);

  const ppm = isPositiveNumber(pixelsPerMeter) ? pixelsPerMeter : 80;

  const viewportWidth = isPositiveNumber(viewport.width) ? viewport.width : 1;

  const viewportHeight = isPositiveNumber(viewport.height)
    ? viewport.height
    : 1;

  const minScale =
    typeof options.minScale === "number" && isPositiveNumber(options.minScale)
      ? options.minScale
      : VIEWPORT_CONFIG.minScale;

  const maxScale = Math.max(
    minScale,

    typeof options.maxScale === "number" && isPositiveNumber(options.maxScale)
      ? options.maxScale
      : VIEWPORT_CONFIG.maxScale,
  );

  const availableWidth = Math.max(
    1,
    viewportWidth - padding.left - padding.right,
  );

  const availableHeight = Math.max(
    1,
    viewportHeight - padding.top - padding.bottom,
  );

  const worldWidth =
    Math.max(VIEWPORT_CONFIG.minimumWorldSize, bounds.width) * ppm;

  const worldHeight =
    Math.max(VIEWPORT_CONFIG.minimumWorldSize, bounds.height) * ppm;

  const fitScale = Math.min(
    availableWidth / worldWidth,
    availableHeight / worldHeight,
  );

  const requestedScale =
    typeof options.targetScale === "number" &&
    isPositiveNumber(options.targetScale)
      ? options.targetScale
      : fitScale;

  const scale = clamp(requestedScale, minScale, maxScale);

  return centerProjectInViewport(
    bounds,
    {
      width: viewportWidth,
      height: viewportHeight,
    },
    ppm,
    scale,
    padding,
  );
}

/* =========================================
   ZOOM AT POINT

   Mantém a posição do mouse como
   referência durante o zoom.
========================================= */

export function zoomViewportAtPoint(
  pointer: Point,
  current: ViewportTransform,
  nextScale: number,
  minScale = VIEWPORT_CONFIG.minScale,
  maxScale = VIEWPORT_CONFIG.maxScale,
): ViewportTransform {
  if (
    !isValidPoint(pointer) ||
    !isPositiveNumber(current.scale) ||
    !isPositiveNumber(nextScale) ||
    !Number.isFinite(current.x) ||
    !Number.isFinite(current.y)
  ) {
    return current;
  }

  const scale = clamp(nextScale, minScale, maxScale);

  const worldX = (pointer.x - current.x) / current.scale;

  const worldY = (pointer.y - current.y) / current.scale;

  return {
    scale,

    x: pointer.x - worldX * scale,

    y: pointer.y - worldY * scale,
  };
}

/* =========================================
   VISIBLE WORLD BOUNDS

   Útil para renderizar apenas elementos
   dentro da região visível do editor.
========================================= */

export function calculateVisibleWorldBounds(
  viewport: ViewportSize,
  transform: ViewportTransform,
  pixelsPerMeter: number,
): ProjectBounds {
  const scale = isPositiveNumber(transform.scale) ? transform.scale : 1;

  const ppm = isPositiveNumber(pixelsPerMeter) ? pixelsPerMeter : 80;

  const factor = scale * ppm;

  return createBounds(
    -transform.x / factor,

    -transform.y / factor,

    (viewport.width - transform.x) / factor,

    (viewport.height - transform.y) / factor,
  );
}
