import type { DrawingLayer, LayeredEntity, Project } from '../../types'

const standard = [
  ['walls', 'Paredes', '#465c55'], ['doors', 'Portas', '#a76f3b'], ['windows', 'Janelas', '#4d91a8'],
  ['structure', 'Estrutura', '#555d65'], ['columns', 'Pilares', '#6c7077'], ['beams', 'Vigas', '#777b82'],
  ['furniture', 'Mobiliário', '#80634e'], ['planned', 'Planejados', '#8b5d78'], ['decoration', 'Decoração', '#ad7f65'],
  ['floors', 'Pisos', '#8b8069'], ['electrical', 'Elétrica', '#d59a25'], ['hydraulic', 'Hidráulica', '#367db1'],
  ['lighting', 'Iluminação', '#e1b73b'], ['dimensions', 'Cotas', '#64736e'], ['texts', 'Textos', '#555555'],
  ['annotations', 'Anotações', '#7d62a8'], ['roof', 'Cobertura', '#9a554b'], ['terrain', 'Terreno', '#628257'],
] as const

export const createDefaultLayers = (): DrawingLayer[] => standard.map(([id, name, color], order) => ({
  id, name, color, visible2D: true, visible3D: true, locked: false, order,
  lineWidth: 1, lineStyle: 'solid', parentId: null, builtIn: true,
}))

export const getProjectLayers = (project: Pick<Project, 'layers'>) => project.layers?.length ? project.layers : createDefaultLayers()

export const isEntityVisible = (project: Pick<Project, 'layers'>, entity: LayeredEntity, fallbackLayerId: string, view: '2d' | '3d') => {
  const layer = getProjectLayers(project).find(item => item.id === (entity.layerId ?? fallbackLayerId))
  return layer ? (view === '2d' ? layer.visible2D : layer.visible3D) : true
}

export const isEntityLocked = (project: Pick<Project, 'layers'>, entity: LayeredEntity, fallbackLayerId: string) =>
  getProjectLayers(project).find(item => item.id === (entity.layerId ?? fallbackLayerId))?.locked ?? false

export const defaultFurnitureLayer = (entity: { category?: string; customProperties?: Record<string, string | number | boolean> }) =>
  entity.customProperties?.planned === true || entity.category === 'Planejados' ? 'planned' : entity.category === 'Decoração' ? 'decoration' : entity.category === 'Iluminação' ? 'lighting' : 'furniture'

export const countLayerEntities = (project: Project, layerId: string) => [
  ...project.walls.map(item => [item, 'walls'] as const),
  ...project.rooms.map(item => [item, 'floors'] as const),
  ...project.openings.map(item => [item, item.kind === 'door' ? 'doors' : 'windows'] as const),
  ...project.furniture.map(item => [item, defaultFurnitureLayer(item)] as const),
  ...project.measurements.map(item => [item, 'dimensions'] as const),
  ...project.electricalPoints.map(item => [item, item.kind === 'light' ? 'lighting' : 'electrical'] as const),
].filter(([item, fallback]) => (item.layerId ?? fallback) === layerId).length
