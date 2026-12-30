import type { Point, Project, Wall } from "../../types";
import { isEntityLocked } from "../layers/layerModel";
import {
  constrainOrtho,
  GEOMETRY_TOLERANCE,
  pointDistance,
  projectPointToSegment,
  samePoint,
  validateWallGeometry,
  type WallEndpoint,
} from "./wallGeometry";

type Axis = "x" | "y";
type EndpointTargets = Partial<Record<WallEndpoint, Point>>;
export type OrthoEditResult = { project: Project; error?: string };

const EPS = 1e-8;
const JOIN_TOLERANCE = 0.02;
const ends = ["start", "end"] as const;

// Each coordinate has its own connectivity graph. A horizontal wall links the
// Y coordinates of its ends, a vertical wall links X. Perpendicular walls may
// therefore shorten/lengthen without rotating.
function coordinateGroups(size: number) {
  const parent = Array.from({ length: size }, (_, i) => i);
  const root = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  return {
    root,
    join: (a: number, b: number) => {
      const first = root(a), second = root(b);
      if (first !== second) parent[second] = first;
    },
  };
}

const constantAxis = (wall: Wall): Axis | undefined => {
  if (Math.abs(wall.start.y - wall.end.y) <= GEOMETRY_TOLERANCE) return "y";
  if (Math.abs(wall.start.x - wall.end.x) <= GEOMETRY_TOLERANCE) return "x";
  return undefined;
};

/**
 * Apply target coordinates to the original drag geometry, not the previous
 * frame. Wall IDs, directions of existing cardinal walls and junctions are
 * preserved. No persistent schema changes or whole-project realignment.
 */
export function planOrthoWallEdit(
  project: Project,
  wallId: string,
  targets: EndpointTargets,
  connected: boolean,
  allowSelectedRotation = false,
): OrthoEditResult {
  const selected = project.walls.findIndex(w => w.id === wallId);
  const fail = (error: string): OrthoEditResult => ({ project, error });
  if (selected < 0) return fail("Selecione uma parede válida.");

  const nodes = project.walls.flatMap(w => [w.start, w.end]);
  const groups = { x: coordinateGroups(nodes.length), y: coordinateGroups(nodes.length) };
  const tees: { node: number; host: number }[] = [];
  for (let i = 0; i < project.walls.length; i++) {
    const axis = constantAxis(project.walls[i]);
    if (axis && !(allowSelectedRotation && i === selected)) groups[axis].join(i * 2, i * 2 + 1);
  }
  if (connected) {
    // L, shared corners, and collinear wall runs.
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (Math.floor(i / 2) === Math.floor(j / 2) || !samePoint(nodes[i], nodes[j], JOIN_TOLERANCE)) continue;
        groups.x.join(i, j);
        groups.y.join(i, j);
      }
      // T-junction: a branch endpoint lies inside another segment. It follows
      // the host's perpendicular displacement; it can slide along the host.
      for (let j = 0; j < project.walls.length; j++) {
        if (j === Math.floor(i / 2)) continue;
        const host = project.walls[j], p = nodes[i];
        if (samePoint(p, host.start, JOIN_TOLERANCE) || samePoint(p, host.end, JOIN_TOLERANCE)) continue;
        const projection = projectPointToSegment(p, host.start, host.end);
        if (projection.distance > GEOMETRY_TOLERANCE) continue;
        tees.push({ node: i, host: j });
        const axis = constantAxis(host);
        if (axis && !(allowSelectedRotation && j === selected)) groups[axis].join(i, j * 2);
      }
    }
  }

  const values = { x: new Map<number, number>(), y: new Map<number, number>() };
  for (const [index, endpoint] of ends.entries()) {
    const target = targets[endpoint];
    if (!target) continue;
    const node = selected * 2 + index;
    if (!Number.isFinite(target.x) || !Number.isFinite(target.y)) return fail("Posição inválida.");
    for (const axis of ["x", "y"] as const) {
      const group = groups[axis].root(node);
      const delta = target[axis] - nodes[node][axis];
      const previous = values[axis].get(group);
      if (previous !== undefined && Math.abs(previous - delta) > GEOMETRY_TOLERANCE)
        return fail("ORTHO: esta alteração conflita com as paredes conectadas.");
      values[axis].set(group, delta);
    }
  }

  const displaced = nodes.map((p, i) => ({
    x: p.x + (values.x.get(groups.x.root(i)) ?? 0),
    y: p.y + (values.y.get(groups.y.root(i)) ?? 0),
  }));
  const changed = new Set<number>();
  const walls = project.walls.map((wall, i) => {
    const start = displaced[i * 2], end = displaced[i * 2 + 1];
    if (pointDistance(wall.start, start) < EPS && pointDistance(wall.end, end) < EPS) return wall;
    changed.add(i);
    return { ...wall, start, end };
  });
  if (!changed.size) return { project };

  // Reject the entire frame if a joined wall cannot move, would reverse or
  // become too short, or an attached opening would no longer fit.
  for (const i of changed) {
    const old = project.walls[i], wall = walls[i];
    if (isEntityLocked(project, old, "walls"))
      return fail("ORTHO: uma parede conectada está em camada bloqueada.");
    const error = validateWallGeometry(project, wall);
    if (error) return fail(error);
    const axis = constantAxis(old);
    if (axis && !(allowSelectedRotation && i === selected)) {
      const longitudinal: Axis = axis === "x" ? "y" : "x";
      if ((old.end[longitudinal] - old.start[longitudinal]) * (wall.end[longitudinal] - wall.start[longitudinal]) <= 0)
        return fail("ORTHO: não é possível inverter uma parede conectada.");
    }
  }
  for (const { node, host } of tees) {
    if (!changed.has(Math.floor(node / 2)) && !changed.has(host)) continue;
    const wall = walls[host];
    if (projectPointToSegment(displaced[node], wall.start, wall.end).distance > JOIN_TOLERANCE)
      return fail("ORTHO: o movimento separaria uma junção em T.");
  }
  return { project: { ...project, walls } };
}

export function planOrthoWallTranslation(project: Project, wallId: string, dx: number, dy: number, connected: boolean): OrthoEditResult {
  const wall = project.walls.find(w => w.id === wallId);
  if (!wall) return { project, error: "Selecione uma parede válida." };
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return { project, error: "Posição inválida." };
  const delta = constrainOrtho({ x: 0, y: 0 }, { x: dx, y: dy });
  return planOrthoWallEdit(project, wallId, {
    start: { x: wall.start.x + delta.x, y: wall.start.y + delta.y },
    end: { x: wall.end.x + delta.x, y: wall.end.y + delta.y },
  }, connected);
}

export function planOrthoWallEndpoint(project: Project, wallId: string, endpoint: WallEndpoint, point: Point, connected: boolean): OrthoEditResult {
  const wall = project.walls.find(w => w.id === wallId);
  if (!wall) return { project, error: "Selecione uma parede válida." };
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return { project, error: "Posição inválida." };
  return planOrthoWallEdit(project, wallId, { [endpoint]: constrainOrtho(wall[endpoint], point) }, connected);
}

/** Detect a free-mode frame that would violate the original cardinal axes. */
export function hasOrthoDrift(base: Project, current: Project): boolean {
  const walls = new Map(current.walls.map(w => [w.id, w]));
  return base.walls.some(old => {
    const axis = constantAxis(old), wall = walls.get(old.id);
    return !!axis && !!wall && Math.abs((wall.end[axis] - wall.start[axis]) - (old.end[axis] - old.start[axis])) > GEOMETRY_TOLERANCE;
  });
}
