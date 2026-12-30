import { useCallback, useEffect, useRef, useState } from "react";

import type { Point, Wall, WallSettings } from "../../types";
import { usePlanStore } from "../../store";
import { isEntityVisible } from "../layers/layerModel";

import {
  calculateWallAngle,
  calculateWallEndpoint,
  calculateWallLength,
  nearestConnection,
  snapWallEndpoint,
  orthoSnap,
  orthoAngle,
  isOrthoActive,
} from "./wallGeometry";

/* =========================================
   CONFIGURATION
========================================= */

const DRAWING_CONFIG = {
  minLength: 0.1,

  precision: 6,

  connectionTolerance: 0.12,

  alignmentTolerance: 0.06,

  intersectionTolerance: 0.000001,

  duplicateTolerance: 0.005,
};

/* =========================================
   TYPES
========================================= */

type DrawingModifiers = {
  altKey: boolean;
  shiftKey: boolean;
};

type DrawingOverrides = {
  length?: number;
  angle?: number;
};

type UseWallDrawingProps = {
  walls: Wall[];
  snapWalls?: Wall[];

  settings: WallSettings;

  addWall: (start: Point, end: Point) => void;
};

type SnapType =
  | "none"
  | "endpoint"
  | "intersection"
  | "segment"
  | "alignment"
  | "angle";

type SnapResult = {
  point: Point;
  type: SnapType;
};

/* =========================================
   BASIC GEOMETRY
========================================= */

function isValidPoint(point: Point) {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function normalizeAngle(angle: number) {
  return ((angle % 360) + 360) % 360;
}

function roundCoordinate(value: number) {
  const factor = 10 ** DRAWING_CONFIG.precision;

  return Math.round(value * factor) / factor;
}

function normalizePoint(point: Point): Point {
  return {
    x: roundCoordinate(point.x),
    y: roundCoordinate(point.y),
  };
}

function samePoint(
  a: Point,
  b: Point,
  tolerance = DRAWING_CONFIG.duplicateTolerance,
) {
  return distance(a, b) <= tolerance;
}

/* =========================================
   POINT PROJECTION
========================================= */

function projectPointToSegment(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared < DRAWING_CONFIG.intersectionTolerance ** 2) {
    return null;
  }

  const t = Math.max(
    0,
    Math.min(
      1,
      ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
    ),
  );

  const projected = {
    x: start.x + dx * t,
    y: start.y + dy * t,
  };

  return {
    point: projected,
    distance: distance(point, projected),
    offset: t,
  };
}

/* =========================================
   SEGMENT INTERSECTION
========================================= */

function segmentIntersection(
  a: Point,
  b: Point,
  c: Point,
  d: Point,
): Point | null {
  const rx = b.x - a.x;
  const ry = b.y - a.y;

  const sx = d.x - c.x;
  const sy = d.y - c.y;

  const denominator = rx * sy - ry * sx;

  if (Math.abs(denominator) < DRAWING_CONFIG.intersectionTolerance) {
    return null;
  }

  const qx = c.x - a.x;
  const qy = c.y - a.y;

  const t = (qx * sy - qy * sx) / denominator;

  const u = (qx * ry - qy * rx) / denominator;

  if (t < 0 || t > 1 || u < 0 || u > 1) {
    return null;
  }

  return {
    x: a.x + t * rx,
    y: a.y + t * ry,
  };
}

/* =========================================
   WALL SEGMENT SNAP

   Permite conectar uma parede nova
   no meio de uma parede existente.
========================================= */

function findSegmentSnap(point: Point, walls: Wall[]): Point | undefined {
  let closest: Point | undefined;

  let minimumDistance = DRAWING_CONFIG.connectionTolerance;

  for (const wall of walls) {
    const projection = projectPointToSegment(point, wall.start, wall.end);

    if (!projection) continue;

    if (projection.distance <= minimumDistance) {
      minimumDistance = projection.distance;

      closest = projection.point;
    }
  }

  return closest;
}

/* =========================================
   INTERSECTION SNAP
========================================= */

function findIntersectionSnap(
  start: Point,
  target: Point,
  walls: Wall[],
): Point | undefined {
  let closest: Point | undefined;

  let minimumDistance = DRAWING_CONFIG.connectionTolerance;

  for (const wall of walls) {
    const intersection = segmentIntersection(
      start,
      target,
      wall.start,
      wall.end,
    );

    if (!intersection) continue;

    if (samePoint(intersection, start)) {
      continue;
    }

    const currentDistance = distance(intersection, target);

    if (currentDistance <= minimumDistance) {
      minimumDistance = currentDistance;

      closest = intersection;
    }
  }

  return closest;
}

/* =========================================
   ALIGNMENT SNAP

   Alinha extremidades com coordenadas
   de outras paredes.
========================================= */

function findAlignmentSnap(point: Point, walls: Wall[]): Point {
  let x = point.x;
  let y = point.y;

  let minimumX = DRAWING_CONFIG.alignmentTolerance;

  let minimumY = DRAWING_CONFIG.alignmentTolerance;

  for (const wall of walls) {
    const candidates = [wall.start, wall.end];

    for (const candidate of candidates) {
      const deltaX = Math.abs(point.x - candidate.x);

      const deltaY = Math.abs(point.y - candidate.y);

      if (deltaX < minimumX) {
        minimumX = deltaX;
        x = candidate.x;
      }

      if (deltaY < minimumY) {
        minimumY = deltaY;
        y = candidate.y;
      }
    }
  }

  return { x, y };
}

/* =========================================
   DUPLICATE WALL VALIDATION
========================================= */

function hasDuplicateWall(start: Point, end: Point, walls: Wall[]): boolean {
  return walls.some((wall) => {
    const sameDirection =
      samePoint(start, wall.start) && samePoint(end, wall.end);

    const oppositeDirection =
      samePoint(start, wall.end) && samePoint(end, wall.start);

    return sameDirection || oppositeDirection;
  });
}

function validateSegment(start: Point, end: Point, walls: Wall[]): boolean {
  if (!isValidPoint(start) || !isValidPoint(end)) {
    return false;
  }

  const length = calculateWallLength({
    start,
    end,
  });

  if (!Number.isFinite(length) || length < DRAWING_CONFIG.minLength) {
    return false;
  }

  return !hasDuplicateWall(start, end, walls);
}

/* =========================================
   RESOLVE START POINT
========================================= */

function resolveStartPoint(
  point: Point,
  walls: Wall[],
  settings: WallSettings,
  modifiers: DrawingModifiers,
): SnapResult {
  if (modifiers.altKey || !settings.connectedMode) {
    return {
      point: normalizePoint(point),
      type: "none",
    };
  }

  if (settings.osnap === false) return {point:normalizePoint(point),type:"none"};
  const midpoint=walls.map(w=>({x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2})).find(m=>distance(m,point)<=DRAWING_CONFIG.connectionTolerance);
  if(midpoint)return {point:normalizePoint(midpoint),type:"segment"};
  const connection = nearestConnection(point, walls);

  if (connection) {
    return {
      point: normalizePoint(connection),
      type: "endpoint",
    };
  }

  const segment = findSegmentSnap(point, walls);

  if (segment) {
    return {
      point: normalizePoint(segment),
      type: "segment",
    };
  }

  return {
    point: normalizePoint(point),
    type: "none",
  };
}

/* =========================================
   RESOLVE END POINT
========================================= */

function resolveEndPoint(
  start: Point,
  point: Point,
  walls: Wall[],
  settings: WallSettings,
  modifiers: DrawingModifiers,
): SnapResult {
  /* ALT: desenho livre */

  if (modifiers.altKey) {
    return {
      point: normalizePoint(point),
      type: "none",
    };
  }

  if(isOrthoActive(settings.ortho,modifiers.shiftKey,modifiers.altKey)) {
    const target=orthoSnap(start,point,walls,DRAWING_CONFIG.connectionTolerance,settings.osnap!==false&&settings.connectedMode);
    return {point:normalizePoint(target.point),type:target.snapped?"intersection":"angle"};
  }
  if(settings.osnap!==false && settings.connectedMode){
    for(const w of walls){
      const midpoint={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2};
      if(distance(point,midpoint)<=DRAWING_CONFIG.connectionTolerance)return {point:normalizePoint(midpoint),type:"segment"};
      const foot=projectPointToSegment(start,w.start,w.end);
      if(foot&&foot.offset>0&&foot.offset<1&&distance(point,foot.point)<=DRAWING_CONFIG.connectionTolerance)return {point:normalizePoint(foot.point),type:"segment"};
    }
  }
  /* Conexão com extremidades */

  if (settings.connectedMode && settings.osnap !== false) {
    const connection = nearestConnection(point, walls);

    if (connection) {
      return {
        point: normalizePoint(connection),
        type: "endpoint",
      };
    }
  }

  /* Snap angular e comprimento */

  const target = snapWallEndpoint(
    start,
    point,
    settings.angleIncrement,
    settings.lengthIncrement,
    !settings.snapEnabled || (!!settings.ortho && modifiers.shiftKey),
    false,
  );

  /* Interseções e conexões em T */

  if (settings.connectedMode && settings.osnap !== false) {
    const intersection = findIntersectionSnap(start, target, walls);

    if (intersection) {
      return {
        point: normalizePoint(intersection),
        type: "intersection",
      };
    }

    // Evita que o snap de segmento
    // desfaça a restrição angular.

    if ((!settings.snapEnabled || (!!settings.ortho && modifiers.shiftKey))) {
      const segment = findSegmentSnap(point, walls);

      if (segment) {
        return {
          point: normalizePoint(segment),
          type: "segment",
        };
      }
    }
  }

  /* Alinhamento livre com outras paredes */

  if (settings.connectedMode && settings.osnap !== false && (!settings.snapEnabled || (!!settings.ortho && modifiers.shiftKey))) {
    const aligned = findAlignmentSnap(target, walls);

    if (!samePoint(aligned, target)) {
      return {
        point: normalizePoint(aligned),
        type: "alignment",
      };
    }
  }

  return {
    point: normalizePoint(target),

    type: settings.snapEnabled && !(settings.ortho && modifiers.shiftKey) ? "angle" : "none",
  };
}

/* =========================================
   MAIN HOOK
========================================= */

export function useWallDrawing({
  walls,
  snapWalls=walls,
  settings,
  addWall,
}: UseWallDrawingProps) {
  const [start, setStart] = useState<Point | null>(null);

  const [end, setEnd] = useState<Point | null>(null);

  const [segmentId, setSegmentId] = useState(0);

  const [snapType, setSnapType] = useState<SnapType>("none");

  const [snapPoint, setSnapPoint] = useState<Point | null>(null);

  const [error, setError] = useState<string | null>(null);
  const lastPointer = useRef<Point | null>(null);
  const [modifiers, setModifiers] = useState<DrawingModifiers>({shiftKey:false,altKey:false});
  const orthoActive = isOrthoActive(settings.ortho,modifiers.shiftKey,modifiers.altKey);

  /* CAD OFFSET — shared state lives in the existing store. */
  const offsetState = usePlanStore((state) => state.offsetState);
  const offsetSettings = usePlanStore((state) => state.offsetSettings);

  const offsetClick = useCallback(
    (point: Point, hitTolerance = 0.12): boolean => {
      if (!isValidPoint(point)) return false;
      const state = usePlanStore.getState();
      if (state.tool !== "offset" || state.interactionSnapshot) return false;
      const project = state.projects.find(
        (p) => p.id === state.activeProjectId,
      );
      if (!project) return false;

      if (state.offsetState.step === "select-side") {
        const source = project.walls.find(
          (w) => w.id === state.offsetState.sourceWallId,
        );
        if (!source || !isEntityVisible(project, source, "walls", "2d")) {
          state.cancelOffset();
          return false;
        }
        return state.confirmOffset(point);
      }

      const tolerance = Number.isFinite(hitTolerance)
        ? Math.max(0, hitTolerance)
        : 0.12;
      let nearest: Wall | undefined;
      let bestDistance = Infinity;
      for (const wall of project.walls) {
        if (!isEntityVisible(project, wall, "walls", "2d")) continue;
        if (!Number.isFinite(wall.thickness) || wall.thickness <= 0) continue;
        const projection = projectPointToSegment(point, wall.start, wall.end);
        if (!projection || !Number.isFinite(projection.distance)) continue;
        if (
          projection.distance <= wall.thickness / 2 + tolerance &&
          projection.distance < bestDistance
        ) {
          nearest = wall;
          bestDistance = projection.distance;
        }
      }
      return nearest ? state.setOffsetSource(nearest.id) : false;
    },
    [],
  );

  const offsetUpdate = useCallback((point: Point | null) => {
    const state = usePlanStore.getState();
    if (state.tool !== "offset" || state.offsetState.step !== "select-side")
      return;
    const project = state.projects.find((p) => p.id === state.activeProjectId);
    const source = project?.walls.find(
      (w) => w.id === state.offsetState.sourceWallId,
    );
    if (
      !project ||
      !source ||
      !isEntityVisible(project, source, "walls", "2d")
    ) {
      state.cancelOffset();
      return;
    }
    state.setOffsetPreview(point && isValidPoint(point) ? point : null);
  }, []);

  const offsetCancel = useCallback(() => {
    const state = usePlanStore.getState();
    if (state.tool !== "offset") return;
    state.cancelOffset();
    state.setTool("select");
  }, []);

  /* =======================================
     COMMIT SEGMENT
  ======================================= */

  const commitSegment = useCallback(
    (origin: Point, target: Point) => {
      const normalizedOrigin = normalizePoint(origin);

      const normalizedTarget = normalizePoint(target);

      if (!validateSegment(normalizedOrigin, normalizedTarget, walls)) {
        setError("Segmento inválido, muito curto ou duplicado.");

        return false;
      }

      addWall(normalizedOrigin, normalizedTarget);

      // Continua o desenho a partir
      // da extremidade recém-criada.

      setStart(normalizedTarget);

      setEnd(normalizedTarget);

      setSegmentId((value) => value + 1);

      setSnapType("none");

      setSnapPoint(null);

      setError(null);

      return true;
    },
    [walls, addWall],
  );

  /* =======================================
     UPDATE PREVIEW
  ======================================= */

  const update = useCallback(
    (point: Point, modifiers: DrawingModifiers) => {
      if (!start || !isValidPoint(point)) {
        return;
      }

      lastPointer.current=point;
      setModifiers(old=>old.shiftKey===modifiers.shiftKey&&old.altKey===modifiers.altKey?old:{shiftKey:modifiers.shiftKey,altKey:modifiers.altKey});
      const result = resolveEndPoint(start, point, snapWalls, settings, modifiers);

      setEnd(result.point);

      setSnapType(result.type);

      setSnapPoint(result.type !== "none" ? result.point : null);

      setError(null);
    },
    [start, snapWalls, settings],
  );

  useEffect(()=>{
    if(!start)return;
    const refresh=(event:KeyboardEvent)=>{
      if(event.key!=="Shift"&&event.key!=="Alt")return;
      if(lastPointer.current)update(lastPointer.current,event);
    };
    const blur=()=>{if(lastPointer.current)update(lastPointer.current,{shiftKey:false,altKey:false});};
    window.addEventListener("keydown",refresh);
    window.addEventListener("keyup",refresh);
    window.addEventListener("blur",blur);
    return()=>{window.removeEventListener("keydown",refresh);window.removeEventListener("keyup",refresh);window.removeEventListener("blur",blur);};
  },[start,update]);
  const previousOrtho=useRef(settings.ortho);
  useEffect(()=>{
    if(previousOrtho.current!==settings.ortho){
      previousOrtho.current=settings.ortho;
      if(start&&lastPointer.current)update(lastPointer.current,modifiers);
    }
  },[settings.ortho,start,update,modifiers]);

  /* =======================================
     CLICK
  ======================================= */

  const click = useCallback(
    (point: Point, modifiers: DrawingModifiers) => {
      if (!isValidPoint(point)) {
        return;
      }

      lastPointer.current=point;
      setModifiers({shiftKey:modifiers.shiftKey,altKey:modifiers.altKey});
      /* Inicia um novo desenho */

      if (!start) {
        const result = resolveStartPoint(point, snapWalls, settings, modifiers);

        setStart(result.point);

        setEnd(result.point);

        setSnapType(result.type);

        setSnapPoint(result.type !== "none" ? result.point : null);

        setError(null);

        setSegmentId((value) => value + 1);

        return;
      }

      /* Confirma o próximo segmento */

      const result = resolveEndPoint(start, point, snapWalls, settings, modifiers);

      commitSegment(start, result.point);
    },
    [start, snapWalls, settings, commitSegment],
  );

  /* =======================================
     CONFIRM WITH EXACT DIMENSIONS
  ======================================= */

  const confirm = useCallback(
    (overrides?: DrawingOverrides) => {
      if (!start || !end) return;

      const length =
        overrides?.length ??
        calculateWallLength({
          start,
          end,
        });

      const angle =
        overrides?.angle ??
        calculateWallAngle({
          start,
          end,
        });

      if (
        !Number.isFinite(length) ||
        !Number.isFinite(angle) ||
        length < DRAWING_CONFIG.minLength
      ) {
        setError("Informe um comprimento e um ângulo válidos.");

        return;
      }

      const hasOverride =
        overrides?.length !== undefined || overrides?.angle !== undefined;

      // Sem edição numérica, mantém
      // exatamente o ponto conectado.

      const target = hasOverride || orthoActive
        ? calculateWallEndpoint(start, length, orthoActive?orthoAngle(angle):normalizeAngle(angle))
        : end;

      commitSegment(start, target);
    },
    [start, end, commitSegment, orthoActive],
  );

  /* =======================================
     CANCEL
  ======================================= */

  const cancel = useCallback(() => {
    setStart(null);

    setEnd(null);

    setSnapPoint(null);

    setSnapType("none");

    setError(null);
  }, []);

  /* =======================================
     SET EXACT LENGTH
  ======================================= */

  const setLength = useCallback(
    (length: number) => {
      if (
        !start ||
        !end ||
        !Number.isFinite(length) ||
        length < DRAWING_CONFIG.minLength
      ) {
        return;
      }

      const angle = calculateWallAngle({
        start,
        end,
      });

      const target = calculateWallEndpoint(start, length, orthoActive?orthoAngle(angle):angle);

      setEnd(normalizePoint(target));

      setSnapType("none");

      setSnapPoint(null);

      setError(null);
    },
    [start, end, orthoActive],
  );

  /* =======================================
     SET EXACT ANGLE
  ======================================= */

  const setAngle = useCallback(
    (angle: number) => {
      if (!start || !end || !Number.isFinite(angle)) {
        return;
      }

      const length = Math.max(
        DRAWING_CONFIG.minLength,
        calculateWallLength({
          start,
          end,
        }),
      );

      const target = calculateWallEndpoint(
        start,
        length,
        orthoActive?orthoAngle(angle):normalizeAngle(angle),
      );

      setEnd(normalizePoint(target));

      setSnapType("none");

      setSnapPoint(null);

      setError(null);
    },
    [start, end, orthoActive],
  );

  /* =======================================
     CURRENT METRICS
  ======================================= */

  const length =
    start && end
      ? calculateWallLength({
          start,
          end,
        })
      : 0;

  const angle =
    start && end
      ? normalizeAngle(
          calculateWallAngle({
            start,
            end,
          }),
        )
      : 0;

  /* =======================================
     PUBLIC API
  ======================================= */

  return {
    start,

    end,

    segmentId,

    active: Boolean(start),
    orthoActive,

    length,

    angle,

    snapType,

    snapPoint,

    error,

    click,

    update,

    confirm,

    cancel,

    setLength,

    setAngle,

    offsetState,
    offsetSettings,
    offsetClick,
    offsetUpdate,
    offsetCancel,
  };
}
