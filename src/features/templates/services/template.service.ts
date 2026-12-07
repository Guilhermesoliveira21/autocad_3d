import type { Project } from '@/types'
import type { ProjectTemplate, SaveTemplateInput, TemplateImportMode } from '../types/template.types'

const uid = () => crypto.randomUUID()
const remap = (ids: Map<string, string>, id: string | null) => id ? ids.get(id) ?? id : null

export function calculateProjectArea(project: Project) { return project.rooms.reduce((sum, room) => sum + room.width * room.length, 0) }

export function createPersonalTemplate(project: Project, input: SaveTemplateInput): ProjectTemplate {
  const copy = structuredClone(project), timestamp = new Date().toISOString()
  if (!input.includeFurniture) copy.furniture = []
  if (!input.includeFinishes) copy.rooms = copy.rooms.map(room => ({ ...room, floor: 'Padrão', color: '#dce8e5', floorFinish: null }))
  if (!input.includeInstallations) { copy.electricalPoints = []; copy.electricalCircuits = []; copy.electricalPaths = [] }
  copy.id = uid(); copy.name = input.name.trim(); copy.createdAt = timestamp; copy.updatedAt = timestamp
  return { id: uid(), name: input.name.trim(), description: input.description.trim(), category: input.category, style: input.style, access: 'personal', featured: false, bedrooms: copy.rooms.filter(room => /dormitório|quarto|suíte/i.test(room.name)).length, bathrooms: copy.rooms.filter(room => /banheiro|lavabo/i.test(room.name)).length, floors: 1, furnished: copy.furniture.length > 0, author: 'Você', license: input.visibility === 'private' ? 'Uso privado' : 'Compartilhável por link', publicationStatus: 'draft', publishedAt: timestamp, project: copy, personal: true }
}

export function validateProjectReferences(project: Project) {
  const wallIds = new Set(project.walls.map(item => item.id)), roomIds = new Set(project.rooms.map(item => item.id)), circuitIds = new Set(project.electricalCircuits.map(item => item.id)), furnitureIds = new Set(project.furniture.map(item => item.id))
  return project.openings.every(item => wallIds.has(item.wallId)) && project.furniture.every(item => (!item.roomId || roomIds.has(item.roomId)) && (!item.parentId || furnitureIds.has(item.parentId))) && project.electricalPoints.every(item => wallIds.has(item.wallId) && (!item.roomId || roomIds.has(item.roomId)) && (!item.circuitId || circuitIds.has(item.circuitId))) && project.electricalPaths.every(item => !item.circuitId || circuitIds.has(item.circuitId))
}

export function createProjectFromTemplate(template: ProjectTemplate, name: string, mode: TemplateImportMode): Project {
  const source = structuredClone(template.project), ids = new Map<string, string>()
  ;[...source.walls, ...source.rooms, ...source.furniture, ...source.openings, ...source.measurements, ...source.electricalPoints, ...source.electricalCircuits, ...source.electricalPaths].forEach(item => ids.set(item.id, uid()))
  const includeFurniture = ['complete', 'structure-furniture', 'without-decoration', 'without-installations'].includes(mode)
  const includeFinishes = ['complete', 'structure-finishes', 'without-decoration', 'without-installations'].includes(mode)
  const includeInstallations = !['structure', 'structure-furniture', 'structure-finishes', 'without-installations'].includes(mode)
  const furnitureSource = includeFurniture ? source.furniture.filter(item => mode !== 'without-decoration' || !['Decoração', 'Iluminação'].includes(item.category)) : []
  const includedFurnitureIds = new Set(furnitureSource.map(item => item.id))
  const rooms = source.rooms.map(room => ({ ...room, id: remap(ids, room.id)!, ...(includeFinishes ? {} : { floor: 'Padrão', color: '#dce8e5', floorFinish: null }) }))
  return {
    ...source, id: uid(), name: name.trim() || template.name, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    walls: source.walls.map(wall => ({ ...wall, id: remap(ids, wall.id)! })), rooms,
    furniture: furnitureSource.map(item => ({ ...item, id: remap(ids, item.id)!, roomId: remap(ids, item.roomId), parentId: item.parentId && includedFurnitureIds.has(item.parentId) ? remap(ids, item.parentId) : null })),
    openings: source.openings.map(item => ({ ...item, id: remap(ids, item.id)!, wallId: remap(ids, item.wallId)! })),
    measurements: source.measurements.map(item => ({ ...item, id: remap(ids, item.id)! })),
    electricalPoints: includeInstallations ? source.electricalPoints.map(item => ({ ...item, id: remap(ids, item.id)!, wallId: remap(ids, item.wallId)!, roomId: remap(ids, item.roomId), circuitId: remap(ids, item.circuitId), linkedLightIds: item.linkedLightIds.map(id => remap(ids, id)!) })) : [],
    electricalCircuits: includeInstallations ? source.electricalCircuits.map(item => ({ ...item, id: remap(ids, item.id)!, panelId: remap(ids, item.panelId) })) : [],
    electricalPaths: includeInstallations ? source.electricalPaths.map(item => ({ ...item, id: remap(ids, item.id)!, circuitId: remap(ids, item.circuitId) })) : [],
  }
}
