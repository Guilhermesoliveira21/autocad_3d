import { describe, expect, it } from 'vitest'
import { BUILT_IN_TEMPLATES } from '../catalog'
import { calculateProjectArea, createProjectFromTemplate, validateProjectReferences } from '../services/template.service'

describe('biblioteca de templates', () => {
  it('fornece vinte modelos editáveis com geometria e referências válidas', () => {
    expect(BUILT_IN_TEMPLATES).toHaveLength(20)
    for (const template of BUILT_IN_TEMPLATES) {
      expect(template.project.walls.length).toBeGreaterThan(3)
      expect(template.project.rooms.length).toBeGreaterThan(0)
      expect(calculateProjectArea(template.project)).toBeGreaterThan(0)
      expect(validateProjectReferences(template.project)).toBe(true)
      expect(template.furnished).toBe(template.project.furniture.length > 0)
      expect(template.project.furniture.length).toBeGreaterThan(0)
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

  it('publica o apartamento familiar compacto com programa arquitetônico consistente', () => {
    const pilot = BUILT_IN_TEMPLATES.find(template => template.id === 'pro-apartment-45')!
    expect(pilot).toBeDefined()
    expect(pilot.area).toBeDefined()
    expect(calculateProjectArea(pilot.project)).toBeCloseTo(pilot.area ?? 0, 2)
    expect(pilot.bedrooms).toBe(2)
    expect(pilot.project.rooms.map(room => room.name)).toEqual(expect.arrayContaining([
      'Sala de estar e jantar', 'Cozinha', 'Dormitório casal',
      'Dormitório 2', 'Circulação', 'Banheiro',
    ]))
    expect(pilot.project.furniture.length).toBeGreaterThanOrEqual(8)
    expect(pilot.project.walls.length).toBeGreaterThanOrEqual(10)
    expect(validateProjectReferences(pilot.project)).toBe(true)
  })
})
