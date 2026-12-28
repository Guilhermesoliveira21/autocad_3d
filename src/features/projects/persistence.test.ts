import { describe, expect, it } from 'vitest'
import { sanitizePersistedProjects } from '@/store'

const validProject = {
  id: 'project-1',
  name: 'Projeto recuperado',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  walls: [], rooms: [], furniture: [], openings: [], measurements: [],
  electricalPoints: [], electricalCircuits: [], electricalPaths: [],
}

describe('recuperação da persistência local', () => {
  it('rejeita envelopes truncados sem lançar exceção', () => {
    expect(sanitizePersistedProjects(null)).toEqual([])
    expect(sanitizePersistedProjects({ projects: [] })).toEqual([])
    expect(sanitizePersistedProjects([{ id: 'incompleto' }])).toEqual([])
  })

  it('preserva projetos válidos e descarta apenas entradas corrompidas', () => {
    expect(sanitizePersistedProjects([validProject, null, { id: 'quebrado' }]))
      .toEqual([validProject])
  })
})


describe('compatibilidade das coleções locais', () => {
  it('recupera projetos anteriores às coleções opcionais sem alterar a entrada', () => {
    const legacy = { id: 'old', name: 'Legado', walls: [], rooms: [] }
    const [restored] = sanitizePersistedProjects([legacy])
    expect(restored).toMatchObject({ ...legacy, furniture: [], openings: [], measurements: [], electricalPoints: [], electricalCircuits: [], electricalPaths: [] })
    expect(legacy).not.toHaveProperty('furniture')
  })
  it.each(['furniture', 'openings', 'measurements', 'electricalPoints', 'electricalCircuits', 'electricalPaths'])('não converte coleção corrompida %s em coleção vazia', key => {
    expect(sanitizePersistedProjects([{ ...validProject, [key]: null }])).toEqual([])
    expect(sanitizePersistedProjects([{ ...validProject, [key]: {} }])).toEqual([])
  })
})
