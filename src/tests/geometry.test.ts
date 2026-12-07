import { describe, expect, it } from 'vitest'
import { distance, roomArea, roomPerimeter } from '@/features/dimensions/geometry'
import { calculateWallAngle, calculateWallEndpoint, calculateWallLength, normalizeAngle } from '@/features/walls/wallGeometry'

describe('geometria arquitetônica', () => {
  it('calcula distância e comprimento de paredes', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
    expect(calculateWallLength({ start: { x: 1, y: 1 }, end: { x: 4, y: 5 } })).toBe(5)
  })

  it('calcula área e perímetro de um ambiente', () => {
    expect(roomArea({ width: 4, length: 3.5 })).toBe(14)
    expect(roomPerimeter({ width: 4, length: 3.5 })).toBe(15)
  })

  it('normaliza ângulos e preserva a convenção do canvas', () => {
    expect(normalizeAngle(-90)).toBe(270)
    expect(calculateWallAngle({ start: { x: 0, y: 0 }, end: { x: 4, y: 0 } })).toBe(0)
    expect(calculateWallEndpoint({ x: 0, y: 0 }, 2, 90)).toEqual({ x: expect.closeTo(0), y: -2 })
  })
})
