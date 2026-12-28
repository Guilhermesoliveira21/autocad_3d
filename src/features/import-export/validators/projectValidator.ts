import { z } from 'zod'
import type { Project } from '@/types'
import { validateVerticalBackup } from '@/features/vertical/model'
import { ImportExchangeError } from '../domain/errors'

const MAX_ENTITIES_PER_COLLECTION = 100_000
const entitySchema = z.object({ id: z.string().min(1).max(256) }).passthrough()
const positive = z.number().finite().positive()
const coordinate = z.number().finite()
const pointSchema = z.object({ x: coordinate, y: coordinate })
const wallSchema = entitySchema.extend({ start: pointSchema, end: pointSchema, thickness: positive, height: positive })
const roomSchema = entitySchema.extend({ x: coordinate, y: coordinate, width: positive, length: positive })
const furnitureSchema = entitySchema.extend({ x: coordinate, y: coordinate, width: positive, depth: positive, height: positive, elevation: coordinate, rotation: coordinate, definitionId: z.string(), name: z.string(), color: z.string(), category: z.string(), material: z.string() })
const measurementSchema = entitySchema.extend({ start: pointSchema, end: pointSchema })
const electricalPathSchema = entitySchema.extend({ points: z.array(pointSchema).min(2).max(MAX_ENTITIES_PER_COLLECTION), elevation: coordinate })
const openingSchema = entitySchema.extend({
  wallId: z.string().min(1), kind: z.enum(['door', 'window']),
  width: positive, height: positive, offset: coordinate.nonnegative(), sillHeight: coordinate.nonnegative(),
})
const layerSchema = entitySchema.extend({ name: z.string().min(1).max(256) })
const projectSchema = z.object({
  id: z.string().min(1).max(256),
  name: z.string().min(1).max(500),
  createdAt: z.string().min(1).max(100),
  updatedAt: z.string().min(1).max(100),
  walls: z.array(wallSchema).max(MAX_ENTITIES_PER_COLLECTION),
  rooms: z.array(roomSchema).max(MAX_ENTITIES_PER_COLLECTION),
  furniture: z.array(furnitureSchema).max(MAX_ENTITIES_PER_COLLECTION).optional().default([]),
  openings: z.array(openingSchema).max(MAX_ENTITIES_PER_COLLECTION).optional().default([]),
  measurements: z.array(measurementSchema).max(MAX_ENTITIES_PER_COLLECTION).optional().default([]),
  electricalPoints: z.array(entitySchema).max(MAX_ENTITIES_PER_COLLECTION).optional().default([]),
  electricalCircuits: z.array(entitySchema).max(MAX_ENTITIES_PER_COLLECTION).optional().default([]),
  electricalPaths: z.array(electricalPathSchema).max(MAX_ENTITIES_PER_COLLECTION).optional().default([]),
  areas: z.array(entitySchema).max(MAX_ENTITIES_PER_COLLECTION).optional(),
  layers: z.array(layerSchema).max(10_000).optional(),
  activeLayerId: z.string().max(256).optional(),
  vertical: z.object({
    activeId: z.string().min(1),
    levels: z.array(entitySchema.extend({ name: z.string(), elevation: coordinate, height: positive, content: z.record(z.string(), z.unknown()).optional() })).min(1).max(1000),
    slabs: z.array(entitySchema).max(MAX_ENTITIES_PER_COLLECTION),
    stairs: z.array(entitySchema).max(MAX_ENTITIES_PER_COLLECTION),
  }).passthrough().optional(),
  documentation: z.unknown().optional(),
}).passthrough()

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor'])

function inspectUntrustedValue(value: unknown, depth = 0, budget = { nodes: 0 }) {
  if (depth > 64) throw new ImportExchangeError('O arquivo excede o limite de profundidade.', 'JSON_DEPTH_LIMIT')
  if (++budget.nodes > 500_000) throw new ImportExchangeError('O arquivo excede o limite de complexidade.', 'JSON_COMPLEXITY_LIMIT')
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) {
    value.forEach(item => inspectUntrustedValue(item, depth + 1, budget))
    return
  }
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key)) throw new ImportExchangeError(`A chave não permitida "${key}" foi encontrada.`, 'UNSAFE_JSON_KEY')
    inspectUntrustedValue(child, depth + 1, budget)
  }
}

function assertUniqueIds(project: Partial<Record<'walls' | 'rooms' | 'furniture' | 'openings' | 'measurements' | 'electricalPoints' | 'electricalCircuits' | 'electricalPaths' | 'areas', { id: string }[]>>) {
  const collections = ['walls', 'rooms', 'furniture', 'openings', 'measurements', 'electricalPoints', 'electricalCircuits', 'electricalPaths', 'areas'] as const
  for (const collection of collections) {
    const values = project[collection] ?? []
    if (new Set(values.map(value => value.id)).size !== values.length) {
      throw new ImportExchangeError(`Existem identificadores duplicados em ${collection}.`, 'DUPLICATE_ENTITY_ID')
    }
  }
}

export function validateProject(value: unknown): Project {
  inspectUntrustedValue(value)
  const result = projectSchema.safeParse(value)
  if (!result.success) {
    const issue = result.error.issues[0]
    throw new ImportExchangeError(`Projeto inválido em ${issue.path.join('.') || 'raiz'}: ${issue.message}`, 'INVALID_PROJECT')
  }
  const project = result.data as unknown as Project
  assertUniqueIds(project)
  try {
    validateVerticalBackup(project)
  } catch (error) {
    throw new ImportExchangeError(error instanceof Error ? error.message : 'Pavimentos inválidos.', 'INVALID_PROJECT')
  }
  // Inactive floors become the editor's root collections when selected.
  for (const level of project.vertical?.levels ?? []) {
    if (!level.content) continue
    const floor = projectSchema.safeParse({ ...project, ...level.content, vertical: undefined })
    if (!floor.success) throw new ImportExchangeError(`Conteúdo inválido no pavimento ${level.name}.`, 'INVALID_PROJECT')
    assertUniqueIds(floor.data)
  }
  return structuredClone(project)
}

export function projectCounts(project: Project): Record<string, number> {
  return {
    paredes: project.walls.length,
    comodos: project.rooms.length,
    moveis: project.furniture?.length ?? 0,
    aberturas: project.openings?.length ?? 0,
    medicoes: project.measurements?.length ?? 0,
    pontosEletricos: project.electricalPoints?.length ?? 0,
    camadas: project.layers?.length ?? 0,
    pavimentos: project.vertical?.levels?.length ?? 1,
  }
}
