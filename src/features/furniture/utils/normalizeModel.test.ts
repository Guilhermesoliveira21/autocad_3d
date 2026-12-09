import { BoxGeometry, Group, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { normalizeModel } from './normalizeModel'

describe('normalização de modelos de móveis', () => {
  it('centraliza a base e escala o bounding box para as dimensões do projeto', () => {
    const root = new Group()
    const mesh = new Mesh(new BoxGeometry(2, 4, 6))
    mesh.position.set(1, 2, 3)
    root.add(mesh)

    const transform = normalizeModel(root, 1, 2, 3)

    expect(transform.offset).toEqual([-1, 0, -3])
    expect(transform.scale).toEqual([.5, .5, .5])
  })

  it('evita escala infinita em eixos vazios', () => {
    const transform = normalizeModel(new Group(), 1, 1, 1)
    expect(transform.offset).toEqual([0, 0, 0])
    expect(transform.scale.every(Number.isFinite)).toBe(true)
  })
})
