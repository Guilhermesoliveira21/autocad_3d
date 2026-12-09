import type { Point, Project, Wall } from "../../types";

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
