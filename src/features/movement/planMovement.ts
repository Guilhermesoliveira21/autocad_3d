import type { Point, Project, Room, Wall } from '../../types'

export type RoomSide = 'top' | 'right' | 'bottom' | 'left'

export const MOVE_SNAP = 0.05
export const MIN_ROOM_SIZE = 0.3
const EPSILON = 0.06

const close = (a: number, b: number) => Math.abs(a - b) <= EPSILON
const overlap = (a1: number, a2: number, b1: number, b2: number) =>
  Math.min(a2, b2) - Math.max(a1, b1) > EPSILON
const samePoint = (a: Point, b: Point) => close(a.x, b.x) && close(a.y, b.y)

export const snapMeters = (value: number, free: boolean) =>
  free ? value : Math.round(value / MOVE_SNAP) * MOVE_SNAP

const roomEdge = (room: Room, side: RoomSide) => {
  if (side === 'left') return room.x
  if (side === 'right') return room.x + room.width
  if (side === 'top') return room.y
  return room.y + room.length
}

const wallOnSide = (wall: Wall, room: Room, side: RoomSide) => {
  const edge = roomEdge(room, side)
  if (side === 'left' || side === 'right') {
    return close(wall.start.x, edge) && close(wall.end.x, edge) &&
      overlap(Math.min(wall.start.y, wall.end.y), Math.max(wall.start.y, wall.end.y), room.y, room.y + room.length)
  }
  return close(wall.start.y, edge) && close(wall.end.y, edge) &&
    overlap(Math.min(wall.start.x, wall.end.x), Math.max(wall.start.x, wall.end.x), room.x, room.x + room.width)
}

const sharedNeighbor = (room: Room, neighbor: Room, side: RoomSide) => {
  if (side === 'left') return close(neighbor.x + neighbor.width, room.x) && overlap(neighbor.y, neighbor.y + neighbor.length, room.y, room.y + room.length)
  if (side === 'right') return close(neighbor.x, room.x + room.width) && overlap(neighbor.y, neighbor.y + neighbor.length, room.y, room.y + room.length)
  if (side === 'top') return close(neighbor.y + neighbor.length, room.y) && overlap(neighbor.x, neighbor.x + neighbor.width, room.x, room.x + room.width)
  return close(neighbor.y, room.y + room.length) && overlap(neighbor.x, neighbor.x + neighbor.width, room.x, room.x + room.width)
}

const resizeNeighbor = (neighbor: Room, side: RoomSide, coordinate: number): Room => {
  if (side === 'left') return { ...neighbor, width: coordinate - neighbor.x }
  if (side === 'right') {
    const right = neighbor.x + neighbor.width
    return { ...neighbor, x: coordinate, width: right - coordinate }
  }
  if (side === 'top') return { ...neighbor, length: coordinate - neighbor.y }
  const bottom = neighbor.y + neighbor.length
  return { ...neighbor, y: coordinate, length: bottom - coordinate }
}

const clampEdge = (project: Project, room: Room, side: RoomSide, requested: number) => {
  let minimum = Number.NEGATIVE_INFINITY
  let maximum = Number.POSITIVE_INFINITY
  if (side === 'left') maximum = room.x + room.width - MIN_ROOM_SIZE
  if (side === 'right') minimum = room.x + MIN_ROOM_SIZE
  if (side === 'top') maximum = room.y + room.length - MIN_ROOM_SIZE
  if (side === 'bottom') minimum = room.y + MIN_ROOM_SIZE

  for (const neighbor of project.rooms) {
    if (neighbor.id === room.id) continue
    if (sharedNeighbor(room, neighbor, side)) {
      if (side === 'left') minimum = Math.max(minimum, neighbor.x + MIN_ROOM_SIZE)
      if (side === 'right') maximum = Math.min(maximum, neighbor.x + neighbor.width - MIN_ROOM_SIZE)
      if (side === 'top') minimum = Math.max(minimum, neighbor.y + MIN_ROOM_SIZE)
      if (side === 'bottom') maximum = Math.min(maximum, neighbor.y + neighbor.length - MIN_ROOM_SIZE)
      continue
    }
    const oldEdge = roomEdge(room, side)
    if (side === 'left' && overlap(neighbor.y, neighbor.y + neighbor.length, room.y, room.y + room.length) && neighbor.x + neighbor.width <= oldEdge + EPSILON) minimum = Math.max(minimum, neighbor.x + neighbor.width)
    if (side === 'right' && overlap(neighbor.y, neighbor.y + neighbor.length, room.y, room.y + room.length) && neighbor.x >= oldEdge - EPSILON) maximum = Math.min(maximum, neighbor.x)
    if (side === 'top' && overlap(neighbor.x, neighbor.x + neighbor.width, room.x, room.x + room.width) && neighbor.y + neighbor.length <= oldEdge + EPSILON) minimum = Math.max(minimum, neighbor.y + neighbor.length)
    if (side === 'bottom' && overlap(neighbor.x, neighbor.x + neighbor.width, room.x, room.x + room.width) && neighbor.y >= oldEdge - EPSILON) maximum = Math.min(maximum, neighbor.y)
  }
  return Math.max(minimum, Math.min(maximum, requested))
}

const resizedRoom = (room: Room, side: RoomSide, coordinate: number): Room => {
  if (side === 'left') return { ...room, x: coordinate, width: room.x + room.width - coordinate }
  if (side === 'right') return { ...room, width: coordinate - room.x }
  if (side === 'top') return { ...room, y: coordinate, length: room.y + room.length - coordinate }
  return { ...room, length: coordinate - room.y }
}

export function resizeRoomSide(project: Project, roomId: string, side: RoomSide, requested: number): Project {
  const room = project.rooms.find((item) => item.id === roomId)
  if (!room) return project
  const oldCoordinate = roomEdge(room, side)
  const coordinate = clampEdge(project, room, side, requested)
  if (Math.abs(oldCoordinate - coordinate) < 1e-6) return project
  const oldCorners = side === 'left' || side === 'right'
    ? [{ x: oldCoordinate, y: room.y }, { x: oldCoordinate, y: room.y + room.length }]
    : [{ x: room.x, y: oldCoordinate }, { x: room.x + room.width, y: oldCoordinate }]

  const rooms = project.rooms.map((item) => {
    if (item.id === room.id) return resizedRoom(item, side, coordinate)
    return sharedNeighbor(room, item, side) ? resizeNeighbor(item, side, coordinate) : item
  })
  const walls = project.walls.map((wall) => {
    if (wallOnSide(wall, room, side)) {
      return side === 'left' || side === 'right'
        ? { ...wall, start: { ...wall.start, x: coordinate }, end: { ...wall.end, x: coordinate } }
        : { ...wall, start: { ...wall.start, y: coordinate }, end: { ...wall.end, y: coordinate } }
    }
    const moveEndpoint = (point: Point) => {
      if (!oldCorners.some((corner) => samePoint(point, corner))) return point
      return side === 'left' || side === 'right' ? { ...point, x: coordinate } : { ...point, y: coordinate }
    }
    return { ...wall, start: moveEndpoint(wall.start), end: moveEndpoint(wall.end) }
  })
  return { ...project, rooms, walls }
}

const clampRoomDelta = (project: Project, room: Room, dx: number, dy: number) => {
  let minDx = Number.NEGATIVE_INFINITY, maxDx = Number.POSITIVE_INFINITY
  let minDy = Number.NEGATIVE_INFINITY, maxDy = Number.POSITIVE_INFINITY
  for (const neighbor of project.rooms) {
    if (neighbor.id === room.id) continue
    if (sharedNeighbor(room, neighbor, 'left')) minDx = Math.max(minDx, -(neighbor.width - MIN_ROOM_SIZE))
    if (sharedNeighbor(room, neighbor, 'right')) maxDx = Math.min(maxDx, neighbor.width - MIN_ROOM_SIZE)
    if (sharedNeighbor(room, neighbor, 'top')) minDy = Math.max(minDy, -(neighbor.length - MIN_ROOM_SIZE))
    if (sharedNeighbor(room, neighbor, 'bottom')) maxDy = Math.min(maxDy, neighbor.length - MIN_ROOM_SIZE)
  }
  return { dx: Math.max(minDx, Math.min(maxDx, dx)), dy: Math.max(minDy, Math.min(maxDy, dy)) }
}

export function moveRoom(project: Project, roomId: string, requestedX: number, requestedY: number): Project {
  const room = project.rooms.find((item) => item.id === roomId)
  if (!room) return project
  const delta = clampRoomDelta(project, room, requestedX - room.x, requestedY - room.y)
  if (Math.abs(delta.dx) < 1e-6 && Math.abs(delta.dy) < 1e-6) return project
  const sides: RoomSide[] = ['top', 'right', 'bottom', 'left']
  const target = { x: room.x + delta.dx, y: room.y + delta.dy, width: room.width, length: room.length }
  const collides = project.rooms.some((other) => {
    if (other.id === room.id || sides.some((side) => sharedNeighbor(room, other, side))) return false
    return overlap(target.x, target.x + target.width, other.x, other.x + other.width) &&
      overlap(target.y, target.y + target.length, other.y, other.y + other.length)
  })
  if (collides) return project
  const rooms = project.rooms.map((item) => {
    if (item.id === room.id) return { ...item, x: item.x + delta.dx, y: item.y + delta.dy }
    let next = item
    for (const side of sides) {
      if (!sharedNeighbor(room, next, side)) continue
      const coordinate = roomEdge(room, side) + (side === 'left' || side === 'right' ? delta.dx : delta.dy)
      next = resizeNeighbor(next, side, coordinate)
    }
    return next
  })
  const boundaryWallIds = new Set(project.walls.filter((wall) => sides.some((side) => wallOnSide(wall, room, side))).map((wall) => wall.id))
  const walls = project.walls.map((wall) => boundaryWallIds.has(wall.id) ? {
    ...wall,
    start: { x: wall.start.x + delta.dx, y: wall.start.y + delta.dy },
    end: { x: wall.end.x + delta.dx, y: wall.end.y + delta.dy },
  } : wall)
  const furniture = project.furniture.map((item) => item.roomId === room.id ? {
    ...item,
    x: item.x + delta.dx,
    y: item.y + delta.dy,
  } : item)
  return { ...project, rooms, walls, furniture }
}

export function moveWallPerpendicular(project: Project, wallId: string, dx: number, dy: number): Project {
  const wall = project.walls.find((item) => item.id === wallId)
  if (!wall) return project
  const horizontal = Math.abs(wall.end.y - wall.start.y) <= EPSILON
  const vertical = Math.abs(wall.end.x - wall.start.x) <= EPSILON
  if (horizontal || vertical) {
    const sideMatch = project.rooms.flatMap((room) => (['top', 'right', 'bottom', 'left'] as RoomSide[])
      .filter((side) => wallOnSide(wall, room, side)).map((side) => ({ room, side })))[0]
    if (sideMatch) {
      const coordinate = horizontal ? wall.start.y + dy : wall.start.x + dx
      return resizeRoomSide(project, sideMatch.room.id, sideMatch.side, coordinate)
    }
  }

  const translation = { x: dx, y: dy }
  const oldStart = wall.start, oldEnd = wall.end
  const walls = project.walls.map((item) => {
    if (item.id === wall.id) return {
      ...item,
      start: { x: item.start.x + translation.x, y: item.start.y + translation.y },
      end: { x: item.end.x + translation.x, y: item.end.y + translation.y },
    }
    const moveConnected = (point: Point) => samePoint(point, oldStart) || samePoint(point, oldEnd)
      ? { x: point.x + translation.x, y: point.y + translation.y }
      : point
    return { ...item, start: moveConnected(item.start), end: moveConnected(item.end) }
  })
  return { ...project, walls }
}

export function movementWarning(project: Project) {
  const shortOpening = project.openings.some((opening) => {
    const wall = project.walls.find((item) => item.id === opening.wallId)
    return !wall || Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y) < opening.width + 0.05
  })
  if (shortOpening) return 'Atenção: uma porta ou janela não cabe mais na parede.'
  const outsideFurniture = project.furniture.some((item) => {
    if (!item.roomId) return false
    const room = project.rooms.find((candidate) => candidate.id === item.roomId)
    if (!room) return true
    const angle = item.rotation * Math.PI / 180
    const halfWidth = Math.abs(Math.cos(angle)) * item.width / 2 + Math.abs(Math.sin(angle)) * item.depth / 2
    const halfDepth = Math.abs(Math.sin(angle)) * item.width / 2 + Math.abs(Math.cos(angle)) * item.depth / 2
    return item.x - halfWidth < room.x || item.x + halfWidth > room.x + room.width ||
      item.y - halfDepth < room.y || item.y + halfDepth > room.y + room.length
  })
  return outsideFurniture ? 'Atenção: um móvel ficou fora dos limites do cômodo.' : ''
}
