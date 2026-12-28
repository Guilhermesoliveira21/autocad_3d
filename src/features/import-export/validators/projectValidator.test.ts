import { describe, expect, it } from 'vitest'
import { validateProject } from './projectValidator'
import { addFloor } from '@/features/vertical/model'

const legacy = () => ({ id: 'p', name: 'Legado', createdAt: '2026-01-01', updatedAt: '2026-01-01', walls: [], rooms: [] })

describe('validação de geometrias importadas', () => {
  it('mantém compatibilidade com coleções ausentes e campos adicionais', () => {
    const result = validateProject({ ...legacy(), extension: { note: 'preservar' } })
    expect(result).toMatchObject({ furniture: [], openings: [], measurements: [], electricalPaths: [], extension: { note: 'preservar' } })
  })
  it.each([
    { measurements: [{ id: 'm' }] },
    { measurements: [{ id: 'm', start: { x: 0, y: 0 }, end: { x: Infinity, y: 1 } }] },
    { electricalPaths: [{ id: 'path' }] },
    { electricalPaths: [{ id: 'path', elevation: 0, points: [{ x: 0, y: 0 }] }] },
    { openings: [{ id: 'door' }] },
    { openings: [{ id: 'door', wallId: 'w', kind: 'door', width: -1, height: 2, offset: 0, sillHeight: 0 }] },
  ])('rejeita geometria incompleta ou inválida: %j', collections => {
    expect(() => validateProject({ ...legacy(), ...collections })).toThrow()
  })
  it('aceita cotas e trajetos completos e mantém seus atributos', () => {
    const measurement = { id: 'm', start: { x: -1, y: 0 }, end: { x: 3, y: 4 }, label: 'Cota' }
    const path = { id: 'path', elevation: 2.4, points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], color: '#000000' }
    expect(validateProject({ ...legacy(), measurements: [measurement], electricalPaths: [path] })).toMatchObject({ measurements: [measurement], electricalPaths: [path] })
  })
  it('rejeita IDs repetidos', () => {
    const measurement = { id: 'm', start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }
    expect(() => validateProject({ ...legacy(), measurements: [measurement, measurement] })).toThrow(/duplicados/)
  })
  it('valida pavimentos antes de apresentar uma importação como válida', () => {
    expect(() => validateProject({ ...legacy(), vertical: { activeId: 'missing', levels: [], slabs: [], stairs: [] } })).toThrow()
  })
  it('rejeita geometria corrompida em pavimento inativo', () => {
    const project = addFloor(validateProject(legacy()), 'upper', 'Superior', 3, 2.8)
    const corrupted = JSON.parse(JSON.stringify(project))
    corrupted.vertical.levels[0].content.walls = [{ id: 'broken' }]
    expect(() => validateProject(corrupted)).toThrow(/pavimento/)
    expect(validateProject(project).vertical?.levels).toHaveLength(2)
  })
})


it.each([null, false, 0, 'invalid', { activeId: 'ground', levels: [null], slabs: [], stairs: [] }])('rejeita envelope vertical inválido: %j', vertical => {
  expect(() => validateProject({ ...legacy(), vertical })).toThrow()
})
