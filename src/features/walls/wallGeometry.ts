import type { Point, Project, Wall } from '../../types'

export type FixedEndpoint = 'start' | 'end'
export type WallEndpoint = 'start' | 'end'

export const MIN_WALL_LENGTH = 0.1
export const CONNECTION_TOLERANCE = 0.12

export const normalizeAngle = (angle: number) => ((angle % 360) + 360) % 360

export const calculateWallLength = (wall: Pick<Wall, 'start' | 'end'>) =>
  Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y)

export const calculateWallAngle = (wall: Pick<Wall, 'start' | 'end'>) =>
  normalizeAngle(Math.atan2(wall.start.y - wall.end.y, wall.end.x - wall.start.x) * 180 / Math.PI)

export const calculateWallEndpoint = (origin: Point, length: number, angle: number): Point => {
  const radians = normalizeAngle(angle) * Math.PI / 180
  return { x: origin.x + length * Math.cos(radians), y: origin.y - length * Math.sin(radians) }
}

export const wallFromLengthAndAngle = (wall: Wall, length: number, angle: number, fixed: FixedEndpoint): Wall => {
  const safeLength = Math.max(MIN_WALL_LENGTH, length)
  if (fixed === 'start') return { ...wall, end: calculateWallEndpoint(wall.start, safeLength, angle) }
  return { ...wall, start: calculateWallEndpoint(wall.end, safeLength, normalizeAngle(angle + 180)) }
}

export const snapValue = (value: number, increment: number) => increment > 0 ? Math.round(value / increment) * increment : value

export const snapWallEndpoint = (origin: Point, target: Point, angleIncrement: number, lengthIncrement: number, free: boolean, shift: boolean) => {
  const raw = { start: origin, end: target }
  const length = calculateWallLength(raw)
  const angle = calculateWallAngle(raw)
  const snappedAngle = free ? angle : snapValue(angle, shift ? 45 : angleIncrement)
  const snappedLength = free ? length : snapValue(length, lengthIncrement)
  return calculateWallEndpoint(origin, Math.max(MIN_WALL_LENGTH, snappedLength), snappedAngle)
}

export const nearestConnection = (point: Point, walls: Wall[], excludeWallId?: string | string[]) => {
  const excluded=new Set(Array.isArray(excludeWallId)?excludeWallId:excludeWallId?[excludeWallId]:[])
  let best: { point: Point; distance: number } | undefined
  for (const wall of walls) {
    if (excluded.has(wall.id)) continue
    for (const candidate of [wall.start, wall.end]) {
      const distance = Math.hypot(point.x - candidate.x, point.y - candidate.y)
      if (distance <= CONNECTION_TOLERANCE && (!best || distance < best.distance)) best = { point: candidate, distance }
    }
  }
  return best?.point
}

const samePoint = (a: Point, b: Point, tolerance = .02) => Math.hypot(a.x - b.x, a.y - b.y) <= tolerance

export const updateConnectedWalls = (project: Project, wallId: string, oldPoint: Point, newPoint: Point) => ({
  ...project,
  walls: project.walls.map((wall) => {
    if (wall.id === wallId) return wall
    return {
      ...wall,
      start: samePoint(wall.start, oldPoint) ? { ...newPoint } : wall.start,
      end: samePoint(wall.end, oldPoint) ? { ...newPoint } : wall.end,
    }
  }),
})

export const replaceWallEndpoint = (project: Project, wallId: string, endpoint: WallEndpoint, point: Point, connected: boolean) => {
  const wall = project.walls.find(item => item.id === wallId)
  if (!wall) return project
  const oldPoint = wall[endpoint]
  const walls = project.walls.map(item => item.id === wallId ? { ...item, [endpoint]: point } : item)
  const next = { ...project, walls }
  return connected ? updateConnectedWalls(next, wallId, oldPoint, point) : next
}

export const translateWall = (project: Project, wallId: string, dx: number, dy: number, connected: boolean) => {
  const wall = project.walls.find(item => item.id === wallId)
  if (!wall) return project
  const start = { x: wall.start.x + dx, y: wall.start.y + dy }
  const end = { x: wall.end.x + dx, y: wall.end.y + dy }
  let next = { ...project, walls: project.walls.map(item => item.id === wallId ? { ...item, start, end } : item) }
  if (connected) {
    next = updateConnectedWalls(next, wallId, wall.start, start)
    next = updateConnectedWalls(next, wallId, wall.end, end)
  }
  return next
}

export const validateWallGeometry = (project: Project, wall: Wall) => {
  const length = calculateWallLength(wall)
  if (!Number.isFinite(length) || length < MIN_WALL_LENGTH) return 'A parede deve possuir pelo menos 10 cm.'
  const openings = project.openings.filter(opening => opening.wallId === wall.id)
  if (openings.some(opening => opening.width + .05 > length)) return 'Uma porta ou janela não cabe no novo comprimento da parede.'
  return ''
}

export const relativeWallAngle = (wall: Wall, walls: Wall[]) => {
  const previous = walls.find(candidate => candidate.id !== wall.id && (samePoint(candidate.end, wall.start) || samePoint(candidate.start, wall.start)))
  return previous ? normalizeAngle(calculateWallAngle(wall) - calculateWallAngle(previous)) : 0
}

export const polygonArea = (points: Point[]) => Math.abs(points.reduce((sum,point,index)=>{const next=points[(index+1)%points.length];return sum+point.x*next.y-next.x*point.y},0))/2
export const polygonPerimeter = (points: Point[]) => points.reduce((sum,point,index)=>{const next=points[(index+1)%points.length];return sum+Math.hypot(next.x-point.x,next.y-point.y)},0)

export function findClosedWallPolygons(walls: Wall[]): Point[][] {
  const key=(point:Point)=>`${Math.round(point.x*1000)}:${Math.round(point.y*1000)}`
  const points=new Map<string,Point>(),adjacency=new Map<string,Array<{edge:string;other:string}>>()
  for(const wall of walls){const a=key(wall.start),b=key(wall.end);points.set(a,wall.start);points.set(b,wall.end);adjacency.set(a,[...(adjacency.get(a)??[]),{edge:wall.id,other:b}]);adjacency.set(b,[...(adjacency.get(b)??[]),{edge:wall.id,other:a}])}
  const used=new Set<string>(),polygons:Point[][]=[]
  for(const wall of walls){if(used.has(wall.id))continue;const start=key(wall.start);let previous=start,current=key(wall.end);const path=[start,current],localEdges=new Set([wall.id]);let closed=false
    for(let guard=0;guard<walls.length+1;guard++){if(current===start){closed=true;break}const candidates=(adjacency.get(current)??[]).filter(candidate=>!localEdges.has(candidate.edge));const next=candidates.find(candidate=>candidate.other!==previous)??candidates[0];if(!next)break;localEdges.add(next.edge);previous=current;current=next.other;path.push(current)}
    if(closed&&path.length>=4){localEdges.forEach(edge=>used.add(edge));const polygon=path.slice(0,-1).map(pointKey=>points.get(pointKey)!).filter(Boolean);if(polygonArea(polygon)>.02)polygons.push(polygon)}
  }
  return polygons
}
