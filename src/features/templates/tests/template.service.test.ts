import { describe, expect, it } from 'vitest'
import { BUILT_IN_TEMPLATES } from '../catalog'
import { calculateProjectArea, createProjectFromTemplate, validateProjectReferences } from '../services/template.service'

describe('biblioteca de templates', () => {
  it('fornece os dez modelos prioritários com geometria e referências válidas', () => {
    expect(BUILT_IN_TEMPLATES).toHaveLength(10)
    for (const template of BUILT_IN_TEMPLATES) {
      expect(template.project.walls.length).toBeGreaterThan(3)
      expect(template.project.rooms.length).toBeGreaterThan(0)
      expect(calculateProjectArea(template.project)).toBeGreaterThan(0)
      expect(validateProjectReferences(template.project)).toBe(true)
    }
  })

  it('cria cópias independentes e remapeia todas as referências', () => {
    const template = BUILT_IN_TEMPLATES[0]
    const first = createProjectFromTemplate(template, 'Cópia A', 'complete')
    const second = createProjectFromTemplate(template, 'Cópia B', 'complete')
    const sourceIds = new Set([template.project.id, ...template.project.walls.map(item => item.id), ...template.project.rooms.map(item => item.id), ...template.project.furniture.map(item => item.id), ...template.project.openings.map(item => item.id)])
    const firstIds = [first.id, ...first.walls.map(item => item.id), ...first.rooms.map(item => item.id), ...first.furniture.map(item => item.id), ...first.openings.map(item => item.id)]
    const secondIds = new Set([second.id, ...second.walls.map(item => item.id), ...second.rooms.map(item => item.id), ...second.furniture.map(item => item.id), ...second.openings.map(item => item.id)])
    expect(firstIds.every(id => !sourceIds.has(id) && !secondIds.has(id))).toBe(true)
    expect(validateProjectReferences(first)).toBe(true)
    expect(validateProjectReferences(second)).toBe(true)
  })

  it('remove instalações sem deixar dependências inválidas', () => {
    const project = createProjectFromTemplate(BUILT_IN_TEMPLATES[0], 'Sem instalações', 'without-installations')
    expect(project.electricalPoints).toEqual([])
    expect(project.electricalCircuits).toEqual([])
    expect(project.electricalPaths).toEqual([])
    expect(validateProjectReferences(project)).toBe(true)
  })

  it('respeita as dependências dos modos de importação', () => {
    const template = BUILT_IN_TEMPLATES[0]
    const finishes = createProjectFromTemplate(template, 'Acabamentos', 'structure-finishes')
    const furnished = createProjectFromTemplate(template, 'Mobiliado', 'structure-furniture')
    expect(finishes.furniture).toEqual([])
    expect(finishes.rooms.every(room => room.floorFinish !== null)).toBe(true)
    expect(furnished.furniture.length).toBeGreaterThan(0)
    expect(furnished.rooms.every(room => room.floorFinish === null)).toBe(true)
  })
})
