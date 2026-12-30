import type {
  OffsetPreview,
  OffsetSettings,
  Point,
  Project,
  Wall,
} from "../../types";

/* =========================================
   TYPES
========================================= */

export type FixedEndpoint = "start" | "end";
export type WallEndpoint = "start" | "end";

export type WallJunctionType =
  | "END"
  | "L"
  | "T"
  | "X"
  | "MULTIPLE"
  | "STRAIGHT";

export type WallJunction = {
  point: Point;
  wallIds: string[];
  type: WallJunctionType;
};

export type WallIntersection = {
  point: Point;
  t: number;
  u: number;
};

export type WallOutline = {
  startLeft: Point;
  startRight: Point;
  endLeft: Point;
  endRight: Point;
  polygon: Point[];
};

export type WallSegment = {
  wallId: string;
  start: Point;
  end: Point;
};

/* =========================================
   CONSTANTS
========================================= */

export const MIN_WALL_LENGTH = 0.1;

export const CONNECTION_TOLERANCE = 0.12;

export const GEOMETRY_TOLERANCE = 0.001;

const EPSILON = 0.00000001;

/* =========================================
   VECTOR OPERATIONS
========================================= */

const add = (a: Point, b: Point): Point => ({
  x: a.x + b.x,
  y: a.y + b.y,
});

const subtract = (a: Point, b: Point): Point => ({
  x: a.x - b.x,
  y: a.y - b.y,
});

const multiply = (point: Point, scalar: number): Point => ({
  x: point.x * scalar,
  y: point.y * scalar,
});

const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;

const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;

export const pointDistance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export const samePoint = (a: Point, b: Point, tolerance = 0.02) =>
  pointDistance(a, b) <= tolerance;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const normalizeVector = (point: Point): Point => {
  const length = Math.hypot(point.x, point.y);

  if (length < EPSILON) {
    return { x: 0, y: 0 };
  }

  return {
    x: point.x / length,
    y: point.y / length,
  };
};

/* =========================================
   WALL MEASUREMENTS
========================================= */

export const normalizeAngle = (angle: number) => ((angle % 360) + 360) % 360;

export const calculateWallLength = (wall: Pick<Wall, "start" | "end">) =>
  pointDistance(wall.start, wall.end);

export const calculateWallAngle = (wall: Pick<Wall, "start" | "end">) =>
  normalizeAngle(
    (Math.atan2(wall.start.y - wall.end.y, wall.end.x - wall.start.x) * 180) /
      Math.PI,
  );

export const calculateWallEndpoint = (
  origin: Point,
  length: number,
  angle: number,
): Point => {
  const radians = (normalizeAngle(angle) * Math.PI) / 180;

  return {
    x: origin.x + length * Math.cos(radians),
    y: origin.y - length * Math.sin(radians),
  };
};

export const calculateWallDirection = (
  wall: Pick<Wall, "start" | "end">,
): Point => normalizeVector(subtract(wall.end, wall.start));

export const calculateWallNormal = (
  wall: Pick<Wall, "start" | "end">,
): Point => {
  const direction = calculateWallDirection(wall);

  return {
    x: -direction.y,
    y: direction.x,
  };
};

export const calculateWallCenter = (
  wall: Pick<Wall, "start" | "end">,
): Point => ({
  x: (wall.start.x + wall.end.x) / 2,
  y: (wall.start.y + wall.end.y) / 2,
});

/* =========================================
   CAD WALL OFFSET
========================================= */

/** Parallel translation in metres, on a drawing plane with Y down. */
export function calculateWallOffset(
  wall: Wall,
  point: Point,
  settings: OffsetSettings,
): OffsetPreview | null {
  const length = calculateWallLength(wall);
  if (
    settings.mode !== "wall" ||
    !Number.isFinite(length) ||
    length < EPSILON ||
    (settings.distanceMode !== "through" && (!Number.isFinite(settings.distance) || settings.distance <= 0)) ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(wall.thickness) ||
    wall.thickness <= 0
  )
    return null;

  const normal = calculateWallNormal(wall);
  const signed = dot(subtract(point, wall.start), normal);
  if (!Number.isFinite(signed) || Math.abs(signed) < EPSILON) return null;
  const sign = signed > 0 ? 1 : -1;
  // Both walls have the same thickness; face gap excludes both half-widths.
  const displacement =
    settings.distanceMode === "through" ? Math.abs(signed) : settings.distance + (settings.reference === "face" ? wall.thickness : 0);
  const translation = multiply(normal, sign * displacement);
  const start = add(wall.start, translation);
  const end = add(wall.end, translation);
  if (![start.x, start.y, end.x, end.y].every(Number.isFinite)) return null;
  return {
    sourceWallId: wall.id,
    start,
    end,
    distance: settings.distanceMode === "through" ? Math.abs(signed) : settings.distance,
    side: sign > 0 ? "right" : "left",
    valid: true,
  };
}

/* =========================================
   WALL LENGTH AND ANGLE
========================================= */

export const wallFromLengthAndAngle = (
  wall: Wall,
  length: number,
  angle: number,
  fixed: FixedEndpoint,
): Wall => {
  if (!Number.isFinite(length) || !Number.isFinite(angle)) {
    return wall;
  }

  const safeLength = Math.max(MIN_WALL_LENGTH, length);

  if (fixed === "start") {
    return {
      ...wall,
      end: calculateWallEndpoint(wall.start, safeLength, angle),
    };
  }

  return {
    ...wall,
    start: calculateWallEndpoint(
      wall.end,
      safeLength,
      normalizeAngle(angle + 180),
    ),
  };
};

/* =========================================
   SNAP SYSTEM
========================================= */

export const snapValue = (value: number, increment: number) =>
  increment > 0 ? Math.round(value / increment) * increment : value;

export const snapWallEndpoint = (
  origin: Point,
  target: Point,
  angleIncrement: number,
  lengthIncrement: number,
  free: boolean,
  shift: boolean,
) => {
  const raw = {
    start: origin,
    end: target,
  };

  const length = calculateWallLength(raw);
  const angle = calculateWallAngle(raw);

  const snappedAngle = free
    ? angle
    : snapValue(angle, shift ? 45 : angleIncrement);

  const snappedLength = free ? length : snapValue(length, lengthIncrement);

  return calculateWallEndpoint(
    origin,
    Math.max(MIN_WALL_LENGTH, snappedLength),
    snappedAngle,
  );
};

/* =========================================
   POINT PROJECTION
========================================= */

export function projectPointToSegment(point: Point, start: Point, end: Point) {
  const direction = subtract(end, start);
  const lengthSquared = dot(direction, direction);

  if (lengthSquared < EPSILON) {
    return {
      point: { ...start },
      distance: pointDistance(point, start),
      t: 0,
    };
  }

  const t = clamp(dot(subtract(point, start), direction) / lengthSquared, 0, 1);

  const projected = add(start, multiply(direction, t));

  return {
    point: projected,
    distance: pointDistance(point, projected),
    t,
  };
}

/* =========================================
   WALL CONNECTIONS
========================================= */

export const nearestConnection = (
  point: Point,
  walls: Wall[],
  excludeWallId?: string | string[],
) => {
  const excluded = new Set(
    Array.isArray(excludeWallId)
      ? excludeWallId
      : excludeWallId
        ? [excludeWallId]
        : [],
  );

  let best:
    | {
        point: Point;
        distance: number;
      }
    | undefined;

  for (const wall of walls) {
    if (excluded.has(wall.id)) continue;

    for (const candidate of [wall.start, wall.end]) {
      const distance = pointDistance(point, candidate);

      if (
        distance <= CONNECTION_TOLERANCE &&
        (!best || distance < best.distance)
      ) {
        best = {
          point: candidate,
          distance,
        };
      }
    }
  }

  return best ? { ...best.point } : undefined;
};

/*
 * Utilizar esta função quando o editor permitir
 * conectar uma parede ao meio de outra parede.
 */

export function nearestWallConnection(
  point: Point,
  walls: Wall[],
  excludeWallId?: string | string[],
) {
  const endpoint = nearestConnection(point, walls, excludeWallId);

  if (endpoint) return endpoint;

  const excluded = new Set(
    Array.isArray(excludeWallId)
      ? excludeWallId
      : excludeWallId
        ? [excludeWallId]
        : [],
  );

  let best:
    | {
        point: Point;
        distance: number;
      }
    | undefined;

  for (const wall of walls) {
    if (excluded.has(wall.id)) continue;

    const projection = projectPointToSegment(point, wall.start, wall.end);

    if (
      projection.distance <= CONNECTION_TOLERANCE &&
      (!best || projection.distance < best.distance)
    ) {
      best = projection;
    }
  }

  return best?.point;
}

/* =========================================
   WALL INTERSECTIONS
========================================= */

export function intersectSegments(
  a: Point,
  b: Point,
  c: Point,
  d: Point,
): WallIntersection | null {
  const r = subtract(b, a);
  const s = subtract(d, c);

  const denominator = cross(r, s);

  if (Math.abs(denominator) < EPSILON) {
    return null;
  }

  const delta = subtract(c, a);

  const t = cross(delta, s) / denominator;
  const u = cross(delta, r) / denominator;

  if (t < -EPSILON || t > 1 + EPSILON || u < -EPSILON || u > 1 + EPSILON) {
    return null;
  }

  return {
    point: add(a, multiply(r, clamp(t, 0, 1))),
    t: clamp(t, 0, 1),
    u: clamp(u, 0, 1),
  };
}

export function intersectLines(
  a: Point,
  b: Point,
  c: Point,
  d: Point,
): Point | null {
  const r = subtract(b, a);
  const s = subtract(d, c);

  const denominator = cross(r, s);

  if (Math.abs(denominator) < EPSILON) {
    return null;
  }

  const t = cross(subtract(c, a), s) / denominator;

  return add(a, multiply(r, t));
}

/* =========================================
   PHYSICAL WALL OUTLINE
========================================= */

export function calculateWallOutline(wall: Wall): WallOutline {
  const normal = calculateWallNormal(wall);

  const thickness = Math.max(GEOMETRY_TOLERANCE, wall.thickness);

  const offset = multiply(normal, thickness / 2);

  const startLeft = add(wall.start, offset);
  const startRight = subtract(wall.start, offset);

  const endLeft = add(wall.end, offset);
  const endRight = subtract(wall.end, offset);

  return {
    startLeft,
    startRight,
    endLeft,
    endRight,

    polygon: [startLeft, endLeft, endRight, startRight],
  };
}

/* =========================================
   MITER CORNERS
========================================= */

/*
 * Calcula o encontro das linhas de contorno.
 * O limite evita pontas excessivamente longas
 * em ângulos muito fechados.
 */

export function calculateMiterCorner(
  junction: Point,
  firstDirection: Point,
  secondDirection: Point,
  firstThickness: number,
  secondThickness: number,
  firstSide = 1,
  secondSide = -1,
): Point | null {
  const a = normalizeVector(firstDirection);
  const b = normalizeVector(secondDirection);

  const normalA = {
    x: -a.y,
    y: a.x,
  };

  const normalB = {
    x: -b.y,
    y: b.x,
  };

  const offsetA = add(
    junction,
    multiply(normalA, (firstThickness / 2) * firstSide),
  );

  const offsetB = add(
    junction,
    multiply(normalB, (secondThickness / 2) * secondSide),
  );

  const intersection = intersectLines(
    offsetA,
    add(offsetA, a),
    offsetB,
    add(offsetB, b),
  );

  if (!intersection) return null;

  const maxMiter = Math.max(firstThickness, secondThickness) * 4;

  if (pointDistance(intersection, junction) > maxMiter) {
    return null;
  }

  return intersection;
}

/* =========================================
   SPLIT WALLS AT INTERSECTIONS
========================================= */

/*
 * Segmentação exclusivamente geométrica.
 * Não altera IDs nem modifica o projeto salvo.
 */

export function splitWallsAtIntersections(walls: Wall[]): WallSegment[] {
  const validWalls = walls.filter(
    (wall) =>
      Number.isFinite(calculateWallLength(wall)) &&
      calculateWallLength(wall) > GEOMETRY_TOLERANCE,
  );

  const parameters = validWalls.map(() => [0, 1]);

  for (let i = 0; i < validWalls.length; i++) {
    const first = validWalls[i];

    for (let j = i + 1; j < validWalls.length; j++) {
      const second = validWalls[j];

      const intersection = intersectSegments(
        first.start,
        first.end,
        second.start,
        second.end,
      );

      if (intersection) {
        parameters[i].push(intersection.t);
        parameters[j].push(intersection.u);
      }

      // Trata também encontros colineares.

      for (const point of [second.start, second.end]) {
        const projection = projectPointToSegment(point, first.start, first.end);

        if (projection.distance <= GEOMETRY_TOLERANCE) {
          parameters[i].push(projection.t);
        }
      }

      for (const point of [first.start, first.end]) {
        const projection = projectPointToSegment(
          point,
          second.start,
          second.end,
        );

        if (projection.distance <= GEOMETRY_TOLERANCE) {
          parameters[j].push(projection.t);
        }
      }
    }
  }

  const segments: WallSegment[] = [];

  validWalls.forEach((wall, index) => {
    const direction = subtract(wall.end, wall.start);

    const values = parameters[index]
      .sort((a, b) => a - b)
      .filter(
        (value, i, array) =>
          i === 0 || Math.abs(value - array[i - 1]) > EPSILON,
      );

    for (let i = 0; i < values.length - 1; i++) {
      const start = add(wall.start, multiply(direction, values[i]));

      const end = add(wall.start, multiply(direction, values[i + 1]));

      if (pointDistance(start, end) <= GEOMETRY_TOLERANCE) {
        continue;
      }

      segments.push({
        wallId: wall.id,
        start,
        end,
      });
    }
  });

  return segments;
}

/* =========================================
   GEOMETRY GRAPH
========================================= */

type GraphNode = {
  point: Point;
  neighbors: Set<number>;
  wallIds: Set<string>;
};

function buildWallGraph(walls: Wall[]) {
  const segments = splitWallsAtIntersections(walls);

  const nodes: GraphNode[] = [];

  function getNode(point: Point): number {
    const existing = nodes.findIndex((node) =>
      samePoint(node.point, point, GEOMETRY_TOLERANCE),
    );

    if (existing >= 0) return existing;

    nodes.push({
      point: { ...point },
      neighbors: new Set(),
      wallIds: new Set(),
    });

    return nodes.length - 1;
  }

  for (const segment of segments) {
    const a = getNode(segment.start);
    const b = getNode(segment.end);

    if (a === b) continue;

    nodes[a].neighbors.add(b);
    nodes[b].neighbors.add(a);

    nodes[a].wallIds.add(segment.wallId);
    nodes[b].wallIds.add(segment.wallId);
  }

  return nodes;
}

/* =========================================
   WALL JUNCTIONS
========================================= */

export function findWallJunctions(walls: Wall[]): WallJunction[] {
  const nodes = buildWallGraph(walls);

  return nodes.map((node) => {
    const degree = node.neighbors.size;
    let type: WallJunctionType = "END";

    if (degree === 2) {
      const [first, second] = [...node.neighbors];

      const a = normalizeVector(subtract(nodes[first].point, node.point));

      const b = normalizeVector(subtract(nodes[second].point, node.point));

      const straight = dot(a, b) < -0.999;

      type = straight ? "STRAIGHT" : "L";
    }

    if (degree === 3) type = "T";
    if (degree === 4) type = "X";
    if (degree > 4) type = "MULTIPLE";

    return {
      point: { ...node.point },
      wallIds: [...node.wallIds],
      type,
    };
  });
}

/* =========================================
   CONNECTED WALLS
========================================= */

export const updateConnectedWalls = (
  project: Project,
  wallId: string,
  oldPoint: Point,
  newPoint: Point,
) => ({
  ...project,

  walls: project.walls.map((wall) => {
    if (wall.id === wallId) return wall;

    return {
      ...wall,

      start: samePoint(wall.start, oldPoint) ? { ...newPoint } : wall.start,

      end: samePoint(wall.end, oldPoint) ? { ...newPoint } : wall.end,
    };
  }),
});

export const replaceWallEndpoint = (
  project: Project,
  wallId: string,
  endpoint: WallEndpoint,
  point: Point,
  connected: boolean,
) => {
  const wall = project.walls.find((item) => item.id === wallId);

  if (!wall) return project;

  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    return project;
  }

  const oldPoint = wall[endpoint];

  const walls = project.walls.map((item) =>
    item.id === wallId
      ? {
          ...item,
          [endpoint]: { ...point },
        }
      : item,
  );

  const next = {
    ...project,
    walls,
  };

  return connected ? updateConnectedWalls(next, wallId, oldPoint, point) : next;
};

/* =========================================
   WALL TRANSLATION
========================================= */

export const translateWall = (
  project: Project,
  wallId: string,
  dx: number,
  dy: number,
  connected: boolean,
) => {
  const wall = project.walls.find((item) => item.id === wallId);

  if (!wall) return project;

  if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
    return project;
  }

  const start = {
    x: wall.start.x + dx,
    y: wall.start.y + dy,
  };

  const end = {
    x: wall.end.x + dx,
    y: wall.end.y + dy,
  };

  return {
    ...project,

    walls: project.walls.map((item) => {
      if (item.id === wallId) {
        return {
          ...item,
          start,
          end,
        };
      }

      if (!connected) return item;

      const moveEndpoint = (point: Point): Point => {
        if (samePoint(point, wall.start)) {
          return { ...start };
        }

        if (samePoint(point, wall.end)) {
          return { ...end };
        }

        return point;
      };

      return {
        ...item,
        start: moveEndpoint(item.start),
        end: moveEndpoint(item.end),
      };
    }),
  };
};

/* =========================================
   GEOMETRY VALIDATION
========================================= */

export const validateWallGeometry = (project: Project, wall: Wall) => {
  const length = calculateWallLength(wall);

  if (!Number.isFinite(length) || length < MIN_WALL_LENGTH) {
    return "A parede deve possuir pelo menos 10 cm.";
  }

  if (!Number.isFinite(wall.thickness) || wall.thickness <= 0) {
    return "Informe uma espessura válida para a parede.";
  }

  if (!Number.isFinite(wall.height) || wall.height <= 0) {
    return "Informe uma altura válida para a parede.";
  }

  const openings = (project.openings ?? []).filter(
    (opening) => opening.wallId === wall.id,
  );

  for (const opening of openings) {
    if (
      !Number.isFinite(opening.width) ||
      !Number.isFinite(opening.height) ||
      !Number.isFinite(opening.offset) ||
      !Number.isFinite(opening.sillHeight) ||
      opening.width <= 0 ||
      opening.height <= 0 ||
      opening.sillHeight < 0
    ) {
      return "Existe uma abertura com dimensões inválidas.";
    }

    if (opening.width + 0.05 > length) {
      return "Uma porta ou janela não cabe no novo comprimento da parede.";
    }

    if (
      opening.sillHeight + opening.height >
      wall.height + GEOMETRY_TOLERANCE
    ) {
      return "Uma porta ou janela ultrapassa a altura da parede.";
    }

    const center = opening.offset * length;

    const left = center - opening.width / 2;
    const right = center + opening.width / 2;

    if (left < -GEOMETRY_TOLERANCE || right > length + GEOMETRY_TOLERANCE) {
      return "Uma abertura ultrapassa os limites da parede.";
    }
  }

  return "";
};

/* =========================================
   RELATIVE WALL ANGLE
========================================= */

export const relativeWallAngle = (wall: Wall, walls: Wall[]) => {
  const previous = walls.find(
    (candidate) =>
      candidate.id !== wall.id &&
      (samePoint(candidate.end, wall.start) ||
        samePoint(candidate.start, wall.start)),
  );

  if (!previous) return 0;

  return normalizeAngle(
    calculateWallAngle(wall) - calculateWallAngle(previous),
  );
};

/* =========================================
   POLYGON OPERATIONS
========================================= */

export const signedPolygonArea = (points: Point[]) =>
  points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];

    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2;

export const polygonArea = (points: Point[]) =>
  Math.abs(signedPolygonArea(points));

export const polygonPerimeter = (points: Point[]) =>
  points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];

    return sum + pointDistance(point, next);
  }, 0);

export function polygonCentroid(points: Point[]): Point {
  if (!points.length) {
    return { x: 0, y: 0 };
  }

  const area = signedPolygonArea(points);

  if (Math.abs(area) < EPSILON) {
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,

      y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    };
  }

  let x = 0;
  let y = 0;

  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];

    const factor = point.x * next.y - next.x * point.y;

    x += (point.x + next.x) * factor;
    y += (point.y + next.y) * factor;
  });

  return {
    x: x / (6 * area),
    y: y / (6 * area),
  };
}

/* =========================================
   CLOSED WALL POLYGONS
========================================= */

/*
 * Percorre arestas direcionadas.
 *
 * Uma mesma parede pode participar de dois
 * ambientes diferentes, um de cada lado.
 */

export function findClosedWallPolygons(walls: Wall[]): Point[][] {
  const nodes = buildWallGraph(walls);

  if (!nodes.length) return [];

  // Remove ramificações abertas da detecção de faces.

  const active = nodes.map(() => true);

  const degrees = nodes.map((node) => node.neighbors.size);

  const queue: number[] = [];

  degrees.forEach((degree, index) => {
    if (degree < 2) queue.push(index);
  });

  while (queue.length) {
    const index = queue.pop()!;

    if (!active[index]) continue;

    active[index] = false;

    for (const neighbor of nodes[index].neighbors) {
      if (!active[neighbor]) continue;

      degrees[neighbor]--;

      if (degrees[neighbor] < 2) {
        queue.push(neighbor);
      }
    }
  }

  const adjacency = nodes.map((node, index) => {
    if (!active[index]) return [];

    return [...node.neighbors]
      .filter((neighbor) => active[neighbor])
      .sort((a, b) => {
        const first = nodes[a].point;
        const second = nodes[b].point;

        return (
          Math.atan2(first.y - node.point.y, first.x - node.point.x) -
          Math.atan2(second.y - node.point.y, second.x - node.point.x)
        );
      });
  });

  const visited = new Set<string>();
  const polygons: Point[][] = [];

  const edgeKey = (a: number, b: number) => `${a}:${b}`;

  const maxSteps =
    adjacency.reduce((sum, neighbors) => sum + neighbors.length, 0) + 1;

  for (let start = 0; start < nodes.length; start++) {
    for (const first of adjacency[start]) {
      if (visited.has(edgeKey(start, first))) {
        continue;
      }

      const path: number[] = [];

      let previous = start;
      let current = first;
      let closed = false;

      for (let step = 0; step < maxSteps; step++) {
        const key = edgeKey(previous, current);

        if (visited.has(key)) break;

        visited.add(key);
        path.push(previous);

        const neighbors = adjacency[current];

        const incoming = neighbors.indexOf(previous);

        if (incoming < 0 || !neighbors.length) break;

        const next =
          neighbors[(incoming - 1 + neighbors.length) % neighbors.length];

        previous = current;
        current = next;

        if (previous === start && current === first) {
          closed = true;
          break;
        }
      }

      if (!closed || path.length < 3) continue;

      // Ignora contornos que repetem um mesmo vértice.

      if (new Set(path).size !== path.length) {
        continue;
      }

      const polygon = path.map((index) => ({
        ...nodes[index].point,
      }));

      // Descarta a face externa e áreas degeneradas.

      if (signedPolygonArea(polygon) <= 0.02) {
        continue;
      }

      polygons.push(polygon);
    }
  }

  return polygons;
}


/* CAD editing — all coordinates are world metres. */
export type CadOperation = "trim" | "extend" | "join" | "break" | "mirror" | "array" | "rect-array" | "polar-array" | "chamfer" | "fillet";
export type CadRequest = { operation: CadOperation; ids: string[]; points: Point[]; distance: number; count: number; rows: number; angle: number };
export type CadResult = { project: Project; ids: string[] };
const cadFail = (message: string): never => { throw new Error(message); };
const cadPoint = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y);
const cadParameter = (p: Point, w: Wall) => dot(subtract(p,w.start),subtract(w.end,w.start)) / dot(subtract(w.end,w.start),subtract(w.end,w.start));
const cadStyle = (w: Wall) => { const {id: _id, name: _name, start: _start, end: _end, ...style} = w; return JSON.stringify(style); };
export function cadEdit(project: Project, req: CadRequest, uid: () => string): CadResult {
  if(req.operation==="trim"){
    const [wallId,...boundaryIds]=req.ids;const point=req.points[0];
    if(!wallId||!boundaryIds.length||!point)return cadFail("Selecione a parede, o limite e o trecho.");
    return trimWallEdits(project,[{wallId,point,boundaryIds}],uid);
  }
  const ids = [...new Set(req.ids)];
  const walls = ids.map(id => project.walls.find(w=>w.id===id));
  if (!walls.length || walls.some(w=>!w)) return cadFail("Selecione paredes válidas.");
  const selected = walls as Wall[];
  const locked = (entity: {layerId?: string}, fallback: string) => project.layers?.some(l=>l.id===(entity.layerId??fallback)&&l.locked) ?? false;
  if (selected.some(w=>locked(w,"walls") || calculateWallLength(w)<MIN_WALL_LENGTH)) return cadFail("Parede bloqueada ou inválida.");
  if (!req.points.every(cadPoint)) return cadFail("Pontos inválidos.");
  const [a,b] = selected;
  if(selected.length>500) return cadFail("Selecione até 500 paredes.");
  const [p,q] = req.points;
  const attachments = (w: Wall) => [...project.openings.filter(o=>o.wallId===w.id), ...project.electricalPoints.filter(o=>o.wallId===w.id)];
  const attached = (w: Wall) => attachments(w).length>0;
  let next = structuredClone(project);
  let result: Wall[] = [];
  const copy = (w: Wall,start:Point,end:Point) => ({...structuredClone(w),id:uid(),name:`${w.name} cópia`,start,end});
  const replace = (w:Wall, pieces:Wall[]) => {
    for (const o of attachments(w)) {
      const isOpening = "sillHeight" in o;
      const fallback = isOpening ? (o.kind === "door" ? "doors" : "windows") : (o.kind === "light" ? "lighting" : "electrical");
      if (locked(o,fallback)) cadFail("Há um elemento vinculado em camada bloqueada.");
      const center = add(w.start,multiply(subtract(w.end,w.start),o.offset));
      const target = pieces.find(piece=>{
        const t=cadParameter(center,piece), len=calculateWallLength(piece), half=o.width/2;
        return Number.isFinite(t)&&projectPointToSegment(center,piece.start,piece.end).distance<=GEOMETRY_TOLERANCE && t*len>=half-GEOMETRY_TOLERANCE && (1-t)*len>=half-GEOMETRY_TOLERANCE;
      });
      if (!target) return cadFail("A operação cortaria uma abertura ou componente elétrico.");
      const offset = cadParameter(center,target);
      if (isOpening) next.openings=next.openings.map(x=>x.id===o.id?{...x,wallId:target.id,offset}:x);
      else next.electricalPoints=next.electricalPoints.map(x=>x.id===o.id?{...x,wallId:target.id,offset}:x);
    }
  };
  const requireTwo = () => {if(selected.length!==2) cadFail("Selecione exatamente duas paredes.");};
  const remove = new Set<string>();
  switch(req.operation) {
    case "extend": {
      requireTwo();
      const hit=intersectLines(a.start,a.end,b.start,b.end); if(!hit) return cadFail("Paredes paralelas.");
      const t=cadParameter(hit,a), u=cadParameter(hit,b);
      if(u < -EPSILON || u > 1+EPSILON) return cadFail("A interseção não está na parede limite.");
      if(t>=0&&t<=1) return cadFail("A parede já alcança o limite.");
      const w=t<0?{...a,start:hit}:{...a,end:hit};
      replace(a,[w]);remove.add(a.id);result=[w];break;
    }
    case "break": {
      if(selected.length!==1||!p) return cadFail("Selecione uma parede e clique no ponto de divisão.");
      const hit=projectPointToSegment(p,a.start,a.end).point;
      const first={...a,end:hit},second={...copy(a,hit,a.end),name:a.name+" — 2"};
      replace(a,[first,second]);remove.add(a.id);result=[first,second];break;
    }
    case "join": {
      requireTwo();
      if(cadStyle(a)!==cadStyle(b)) return cadFail("As paredes precisam ter espessura, camada e acabamento iguais.");
      if(dot(calculateWallDirection(a),calculateWallDirection(b))<0.999999) return cadFail("Use paredes colineares com o mesmo sentido.");
      let w:Wall;
      if(samePoint(a.end,b.start,GEOMETRY_TOLERANCE)) w={...a,end:b.end};
      else if(samePoint(b.end,a.start,GEOMETRY_TOLERANCE)) w={...a,start:b.start};
      else return cadFail("As extremidades precisam coincidir.");
      replace(a,[w]);replace(b,[w]);remove.add(a.id);remove.add(b.id);result=[w];break;
    }
    case "mirror": {
      if(!p||!q||pointDistance(p,q)<GEOMETRY_TOLERANCE) return cadFail("Defina dois pontos distintos do eixo.");
      if(selected.some(attached)) return cadFail("Espelhamento de paredes com elementos vinculados ainda não disponível.");
      const d=normalizeVector(subtract(q,p));
      const reflect=(x:Point)=>add(p,subtract(multiply(d,2*dot(subtract(x,p),d)),subtract(x,p)));
      result=selected.map(w=>({...copy(w,reflect(w.start),reflect(w.end)),faceMaterials:w.faceMaterials?{front:w.faceMaterials.back,back:w.faceMaterials.front}:undefined,baseboards:w.baseboards?{front:w.baseboards.back,back:w.baseboards.front}:undefined}));break;
    }
    case "array": case "rect-array": case "polar-array": {
      if(!Number.isInteger(req.count)||req.count<2||req.count>50||!Number.isInteger(req.rows)||req.rows<1||req.rows>20) return cadFail("Quantidade inválida (2 a 50 colunas; 1 a 20 linhas).");
      if(selected.some(attached)) return cadFail("Matriz de paredes com elementos vinculados ainda não disponível.");
      if(selected.length*req.count*(req.operation==="rect-array"?req.rows:1)>500)return cadFail("Limite de 500 paredes na matriz.");
      if(req.operation==="polar-array") {
        if(!p||!Number.isFinite(req.angle)||Math.abs(req.angle)<EPSILON||Math.abs(req.angle)>360) return cadFail("Informe centro e ângulo total válido.");
        for(let i=1;i<req.count;i++) {const rad=req.angle*Math.PI/180*i/(Math.abs(req.angle)===360?req.count:req.count-1); const rotate=(x:Point)=>{const d=subtract(x,p);return add(p,{x:d.x*Math.cos(rad)-d.y*Math.sin(rad),y:d.x*Math.sin(rad)+d.y*Math.cos(rad)});};for(const w of selected) result.push(copy(w,rotate(w.start),rotate(w.end)));}
      } else {
        if(!p||!q||pointDistance(p,q)<GEOMETRY_TOLERANCE||!Number.isFinite(req.distance)||req.distance<=0) return cadFail("Defina direção e espaçamento positivos.");
        const d=normalizeVector(subtract(q,p)), n={x:-d.y,y:d.x};
        for(let row=0;row<(req.operation==="rect-array"?req.rows:1);row++) for(let col=0;col<req.count;col++) {if(!row&&!col)continue;const delta=add(multiply(d,col*req.distance),multiply(n,row*req.distance));for(const w of selected)result.push(copy(w,add(w.start,delta),add(w.end,delta)));}
      }
      break;
    }
    case "chamfer": case "fillet": {
      requireTwo(); if(!Number.isFinite(req.distance)||req.distance<=0) return cadFail("Informe uma distância ou raio positivo.");
      const hit=intersectLines(a.start,a.end,b.start,b.end);
      if(!hit) return cadFail("Paredes paralelas.");
      const endpoint=(w:Wall)=>samePoint(w.start,hit,GEOMETRY_TOLERANCE)?"start":samePoint(w.end,hit,GEOMETRY_TOLERANCE)?"end":null;
      const ea=endpoint(a), eb=endpoint(b);if(!ea||!eb)return cadFail("Selecione duas paredes com uma quina comum.");
      if(project.walls.some(w=>!ids.includes(w.id)&&projectPointToSegment(hit,w.start,w.end).distance<=GEOMETRY_TOLERANCE)) return cadFail("Quina compartilhada por outras paredes.");
      const da=normalizeVector(subtract(a[ea==="start"?"end":"start"],hit)),db=normalizeVector(subtract(b[eb==="start"?"end":"start"],hit));
      const theta=Math.acos(clamp(dot(da,db),-1,1));if(theta<0.01||theta>Math.PI-0.01)return cadFail("Ângulo inválido.");
      const dist=req.operation==="fillet"?req.distance/Math.tan(theta/2):req.distance;
      if(dist>=Math.min(calculateWallLength(a),calculateWallLength(b))-MIN_WALL_LENGTH) return cadFail("Distância maior que a quina disponível.");
      const pa=add(hit,multiply(da,dist)),pb=add(hit,multiply(db,dist));
      const wa={...a,[ea]:pa},wb={...b,[eb]:pb};replace(a,[wa]);replace(b,[wb]);remove.add(a.id);remove.add(b.id);result=[wa,wb];
      if(req.operation==="chamfer")result.push(copy(a,pa,pb));
      else {
        const center=add(hit,multiply(normalizeVector(add(da,db)),req.distance/Math.sin(theta/2)));
        const startAngle=Math.atan2(pa.y-center.y,pa.x-center.x),endAngle=Math.atan2(pb.y-center.y,pb.x-center.x);
        const sweep=Math.atan2(Math.sin(endAngle-startAngle),Math.cos(endAngle-startAngle));
        // Segments are intentional: the current project schema has no arc walls.
        const count=Math.min(24,Math.max(1,Math.ceil(Math.abs(sweep)*req.distance/0.25)));
        let previous=pa;
        for(let i=1;i<=count;i++){const angle=startAngle+sweep*i/count;const point=i===count?pb:add(center,{x:Math.cos(angle)*req.distance,y:Math.sin(angle)*req.distance});result.push(copy(a,previous,point));previous=point;}
      }break;
    }
  }
  if(result.length>500) return cadFail("Limite de 500 paredes por operação.");
  next.walls=next.walls.filter(w=>!remove.has(w.id));
  for(const w of result){
    const error=validateWallGeometry(next,w);if(error) return cadFail(error);
    if(next.walls.some(x=>(samePoint(x.start,w.start,GEOMETRY_TOLERANCE)&&samePoint(x.end,w.end,GEOMETRY_TOLERANCE))||(samePoint(x.start,w.end,GEOMETRY_TOLERANCE)&&samePoint(x.end,w.start,GEOMETRY_TOLERANCE)))) return cadFail("A operação criaria uma parede duplicada.");
    next.walls.push(w);
  }
  return {project:next,ids:result.map(w=>w.id)};
}

/** CAD TRIM / EXTEND for straight architectural wall axes. */
export type TrimRequest = {
  wallId: string;
  point: Point;
  boundaryIds: string[];
  extendEdges?: boolean;
  extendTarget?: boolean;
  eraseUncut?: boolean;
};
export type TrimPlan = { wall: Wall; keep: {start:Point;end:Point}[]; removed: {start:Point;end:Point} | null };
const interpolateWall = (w: Wall, t: number): Point => add(w.start,multiply(subtract(w.end,w.start),t));

/** Trim the clicked interval between adjacent intersections, or extend the chosen end. */
export function planWallTrim(project: Project, request: TrimRequest): TrimPlan {
  const wall = project.walls.find(w=>w.id===request.wallId);
  if(!wall || !cadPoint(request.point) || calculateWallLength(wall)<MIN_WALL_LENGTH) return cadFail("Selecione uma parede válida.");
  if(project.layers?.some(l=>l.id===(wall.layerId??"walls")&&l.locked)) return cadFail("Parede em camada bloqueada.");
  const len = calculateWallLength(wall);
  const tolerance = GEOMETRY_TOLERANCE / len;
  const hits:number[]=[];
  const boundaries=new Set(request.boundaryIds);
  for(const boundary of project.walls){
    if(boundary.id===wall.id||!boundaries.has(boundary.id))continue;
    const hit=intersectLines(wall.start,wall.end,boundary.start,boundary.end);
    if(!hit)continue;
    const t=cadParameter(hit,wall),u=cadParameter(hit,boundary);
    if(!Number.isFinite(t)||!Number.isFinite(u))continue;
    if(!request.extendEdges&&(u < -EPSILON || u > 1+EPSILON))continue;
    if(!hits.some(x=>Math.abs(x-t)<=tolerance))hits.push(t);
  }
  hits.sort((a,b)=>a-b);
  const pick=clamp(cadParameter(request.point,wall),0,1);
  if(request.extendTarget){
    const before=pick<.5;
    const t=before?hits.filter(x=>x < -tolerance).at(-1):hits.find(x=>x>1+tolerance);
    if(t===undefined)return cadFail("Nenhum limite encontrado na direção escolhida.");
    return {wall,keep:[{start:before?interpolateWall(wall,t):wall.start,end:before?wall.end:interpolateWall(wall,t)}],removed:null};
  }
  const cuts=hits.filter(t=>t>tolerance&&t<1-tolerance);
  if(!cuts.length){
    if(request.eraseUncut)return {wall,keep:[],removed:{start:wall.start,end:wall.end}};
    return cadFail("Nenhuma interseção interna. A parede será preservada.");
  }
  if(cuts.some(t=>Math.abs(t-pick)<=tolerance))return cadFail("Clique no trecho ao lado da interseção, não sobre ela.");
  const lo=cuts.filter(t=>t<pick).at(-1)??0;
  const hi=cuts.find(t=>t>pick)??1;
  const keep:TrimPlan["keep"]=[];
  if(lo>0)keep.push({start:wall.start,end:interpolateWall(wall,lo)});
  if(hi<1)keep.push({start:interpolateWall(wall,hi),end:wall.end});
  if(keep.some(w=>calculateWallLength(w)<MIN_WALL_LENGTH))return cadFail("O recorte deixaria uma parede menor que 10 cm.");
  return {wall,keep,removed:{start:interpolateWall(wall,lo),end:interpolateWall(wall,hi)}};
}

/** Applies all requested edits atomically; preserve attached objects at world positions. */
export function trimWallEdits(project:Project, requests:TrimRequest[], uid:()=>string):CadResult {
  if(!requests.length||requests.length>500)return cadFail("Selecione de 1 a 500 trechos.");
  if(new Set(requests.map(r=>r.wallId)).size!==requests.length)return cadFail("Selecione um trecho por parede em cada operação.");
  // All cut boundaries are evaluated against the original drawing. Only linked
  // collections are cloned; a rejected batch cannot change the original project.
  const plans=requests.map(request=>planWallTrim(project,request));
  const next:Project={...project,walls:[...project.walls],openings:(project.openings??[]).map(o=>({...o})),electricalPoints:(project.electricalPoints??[]).map(o=>({...o}))};
  const replacements=new Map<string,Wall[]>();
  const ids:string[]=[];
  const locked=(entity:{layerId?:string},fallback:string)=>next.layers?.some(l=>l.id===(entity.layerId??fallback)&&l.locked);
  for(const plan of plans){
    const pieces=plan.keep.map((segment,index)=>({...structuredClone(plan.wall),...segment,id:index===0?plan.wall.id:uid(),name:index===0?plan.wall.name:plan.wall.name+" — 2"}));
    for(const item of [...next.openings,...next.electricalPoints].filter(o=>o.wallId===plan.wall.id)){
      if(locked(item,"sillHeight" in item?(item.kind==="door"?"doors":"windows"):(item.kind==="light"?"lighting":"electrical")))return cadFail("Há um elemento vinculado em camada bloqueada.");
      const center=interpolateWall(plan.wall,item.offset);
      const piece=pieces.find(p=>{const t=cadParameter(center,p),length=calculateWallLength(p);return t*length>=item.width/2-GEOMETRY_TOLERANCE&&(1-t)*length>=item.width/2-GEOMETRY_TOLERANCE;});
      if(!piece)return cadFail("O recorte atingiria uma porta, janela ou componente elétrico.");
      item.wallId=piece.id;item.offset=cadParameter(center,piece);
    }
    replacements.set(plan.wall.id,pieces);
    ids.push(...pieces.map(p=>p.id));
  }
  next.walls=next.walls.flatMap(w=>replacements.get(w.id)??[w]);
  for(const piece of [...replacements.values()].flat()){
    const error=validateWallGeometry(next,piece);
    if(error)return cadFail(error);
    if(next.walls.some(w=>w.id!==piece.id&&sameWallAxis(w,piece)))return cadFail("A operação criaria uma parede duplicada.");
  }
  return {project:next,ids};
}
export function sameWallAxis(a:Pick<Wall,"start"|"end">,b:Pick<Wall,"start"|"end">):boolean{
  return (samePoint(a.start,b.start,GEOMETRY_TOLERANCE)&&samePoint(a.end,b.end,GEOMETRY_TOLERANCE))||(samePoint(a.start,b.end,GEOMETRY_TOLERANCE)&&samePoint(a.end,b.start,GEOMETRY_TOLERANCE));
}

/** Detect overlapping collinear wall axes, including partial duplicates. */
export function overlappingWallAxis(a:Pick<Wall,"start"|"end">,b:Pick<Wall,"start"|"end">):boolean{
  const direction=calculateWallDirection(a),normal=calculateWallNormal(a),len=calculateWallLength(a);
  if(len<MIN_WALL_LENGTH)return false;
  if(Math.abs(dot(subtract(b.start,a.start),normal))>GEOMETRY_TOLERANCE||Math.abs(dot(subtract(b.end,a.start),normal))>GEOMETRY_TOLERANCE)return false;
  const u=dot(subtract(b.start,a.start),direction),v=dot(subtract(b.end,a.start),direction);
  return Math.min(len,Math.max(u,v))-Math.max(0,Math.min(u,v))>GEOMETRY_TOLERANCE;
}

export function constrainOrtho(origin:Point,target:Point):Point {
  return Math.abs(target.x-origin.x)>=Math.abs(target.y-origin.y)?{x:target.x,y:origin.y}:{x:origin.x,y:target.y};
}
export const orthoAngle = (angle:number):number => normalizeAngle(Math.round(angle/90)*90);
export const isOrthoActive = (enabled:boolean|undefined,shift:boolean,alt=false):boolean=>!alt&&(Boolean(enabled)!==shift);
/** Object snaps may refine distance but cannot break the current orthogonal axis. */
export function orthoSnap(origin:Point,pointer:Point,walls:Wall[],tolerance:number,objectSnap:boolean):{point:Point;snapped:boolean}{
  const target=constrainOrtho(origin,pointer);
  if(!objectSnap)return {point:target,snapped:false};
  const horizontal=target.y===origin.y;
  const axisEnd=horizontal?{x:origin.x+1,y:origin.y}:{x:origin.x,y:origin.y+1};
  let best=target,bestDistance=tolerance;
  for(const wall of walls){
    const midpoint=calculateWallCenter(wall);
    const hit=intersectLines(origin,axisEnd,wall.start,wall.end);
    const candidates=[wall.start,wall.end,midpoint];
    if(hit){const t=cadParameter(hit,wall);if(t>=-EPSILON&&t<=1+EPSILON)candidates.push(hit);}
    for(const candidate of candidates){
      if(Math.abs(horizontal?candidate.y-origin.y:candidate.x-origin.x)>GEOMETRY_TOLERANCE)continue;
      const aligned=horizontal?{x:candidate.x,y:origin.y}:{x:origin.x,y:candidate.y};
      const d=pointDistance(aligned,pointer);
      if(d<=bestDistance&&pointDistance(aligned,origin)>GEOMETRY_TOLERANCE){best=aligned;bestDistance=d;}
    }
  }
  return {point:best,snapped:best!==target};
}

/** Preview and commit share this exact validation. */
export function offsetWallError(project:Project,source:Wall,preview:OffsetPreview,settings:OffsetSettings):string {
  const layerId=settings.layerMode==="current"?(project.activeLayerId??"walls"):(source.layerId??"walls");
  if(project.layers?.some(l=>l.locked&&(l.id===(source.layerId??"walls")||l.id===layerId)))return "A camada de origem ou destino está bloqueada.";
  const candidate={...source,id:"__offset_preview__",start:preview.start,end:preview.end,layerId};
  const error=validateWallGeometry(project,candidate);
  if(error)return error;
  if(project.walls.some(w=>w.id!==source.id&&overlappingWallAxis(w,candidate)))return "Já existe uma parede sobre esse eixo.";
  if(overlappingWallAxis(source,candidate))return "Distância insuficiente.";
  const openings=(project.openings??[]).filter(o=>o.wallId===source.id);
  if(settings.eraseSource&&(openings.length||(project.electricalPoints??[]).some(o=>o.wallId===source.id)))return "Não é possível apagar a origem com aberturas ou componentes vinculados.";
  if(settings.copyOpenings&&openings.some(o=>project.layers?.some(l=>l.locked&&l.id===(o.layerId??(o.kind==="door"?"doors":"windows")))))return "Uma abertura está em camada bloqueada.";
  return "";
}

/** Two-point selection for TRIM: line fence or crossing rectangle. */
export function trimSelectionPoints(walls:Wall[],a:Point,b:Point,mode:"fence"|"crossing"):{wallId:string;point:Point}[]{
  if(!cadPoint(a)||!cadPoint(b)||pointDistance(a,b)<GEOMETRY_TOLERANCE)return [];
  const picks:{wallId:string;point:Point;order:number}[]=[];
  const minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minY=Math.min(a.y,b.y),maxY=Math.max(a.y,b.y);
  const corners=[{x:minX,y:minY},{x:maxX,y:minY},{x:maxX,y:maxY},{x:minX,y:maxY}];
  for(const wall of walls){
    if(mode==="fence"){
      const hit=intersectSegments(a,b,wall.start,wall.end);
      if(hit)picks.push({wallId:wall.id,point:hit.point,order:hit.t});
    }else{
      const inside=(p:Point)=>p.x>=minX&&p.x<=maxX&&p.y>=minY&&p.y<=maxY;
      const values:number[]=[];
      if(inside(wall.start))values.push(0);
      if(inside(wall.end))values.push(1);
      for(let i=0;i<4;i++){const hit=intersectSegments(wall.start,wall.end,corners[i],corners[(i+1)%4]);if(hit)values.push(hit.t);}
      if(values.length){const first=Math.min(...values),last=Math.max(...values);picks.push({wallId:wall.id,point:interpolateWall(wall,(first+last)/2),order:pointDistance(a,interpolateWall(wall,first))});}
    }
  }
  return picks.sort((x,y)=>x.order-y.order).map(({wallId,point})=>({wallId,point}));
}
