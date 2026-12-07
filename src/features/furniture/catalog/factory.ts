import type { FurnitureCategory, FurnitureDefinition, FurnitureKind, PlacementType } from '../../../types'

export type CatalogSpec = readonly [
  id: string,
  name: string,
  kind: FurnitureKind,
  width: number,
  depth: number,
  height: number,
  subcategory?: string,
  placementType?: PlacementType,
]

const palette: Partial<Record<FurnitureKind, [string, string, string]>> = {
  sofa: ['#9d8977', '#d7c7b4', 'Linho'], bed: ['#d9d2c5', '#a98d76', 'Linho'],
  table: ['#9a7655', '#594334', 'Madeira natural'], chair: ['#8d6b4e', '#c9b39c', 'Madeira natural'],
  storage: ['#d8d0c1', '#84684f', 'MDF amadeirado'], cabinet: ['#e5e0d5', '#9b795b', 'MDF branco'],
  wardrobe: ['#ded8ca', '#9c8c78', 'MDF branco'], tv: ['#202827', '#68736f', 'Vidro'],
  electronics: ['#3d4544', '#8e9996', 'Metal'], refrigerator: ['#d8dcdb', '#747e7c', 'Aço inoxidável'],
  stove: ['#555e5c', '#bdc3c0', 'Aço inoxidável'], appliance: ['#d6dbd9', '#7a8581', 'Aço inoxidável'],
  sink: ['#ddd8ce', '#747b78', 'Quartzo'], shelf: ['#a77e5a', '#5e4938', 'Madeira natural'],
  light: ['#353e3c', '#e8d29a', 'Metal'], rug: ['#b57f63', '#e5d1b8', 'Algodão'],
  plant: ['#557b59', '#9b6847', 'Natural'], decor: ['#b58a67', '#e0c9ad', 'Cerâmica'],
  curtain: ['#d3c8b7', '#9f9485', 'Linho'], mirror: ['#b9d0d2', '#4f5c58', 'Vidro'],
  desk: ['#9b7453', '#4e4035', 'MDF amadeirado'], washer: ['#e1e5e3', '#66706d', 'Aço inoxidável'],
  sanitary: ['#f0efea', '#b9c7c5', 'Cerâmica'],
}

const commonMaterials = ['MDF branco', 'MDF preto', 'MDF cinza', 'Freijó', 'Carvalho', 'Nogueira', 'Madeira natural', 'Metal', 'Vidro']

export function makeCatalog(category: FurnitureCategory, specs: readonly CatalogSpec[]): FurnitureDefinition[] {
  return specs.map(([id, name, kind, width, depth, height, subcategory = category, placementType = 'floor']) => {
    const [color, secondaryColor, material] = palette[kind] ?? ['#b6aaa0', '#6c7773', 'Madeira natural']
    return {
      id, name, category, subcategory, kind, width, depth, height,
      defaultWidth: width, defaultDepth: depth, defaultHeight: height,
      defaultElevation: placementType === 'wall' ? 1.2 : placementType === 'ceiling' ? 2.4 : placementType === 'surface' ? .9 : 0,
      color, secondaryColor, defaultColor: color, material, placementType,
      description: `${name} residencial com dimensões reais e acabamento personalizável.`,
      thumbnail: `procedural:${kind}:${id}`, icon2D: kind, model3D: `procedural:${kind}`,
      materials: [...new Set([material, ...commonMaterials])],
      customizableProperties: ['width', 'depth', 'height', 'color', 'secondaryColor', 'material', 'elevation'],
      tags: [category, subcategory, kind, ...name.toLowerCase().split(/\s+/)], style: 'Contemporâneo',
      modelFormat: 'procedural', modelLicense: 'Modelo procedural próprio do ArqPlan Studio', modelSource: 'internal', origin: placementType === 'wall' ? 'wall' : 'center-floor', defaultRotation: 0,
    }
  })
}
