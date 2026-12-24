import { describe, expect, it } from 'vitest'
import { FURNITURE_CATALOG } from '../catalog'

describe('catálogo visual de móveis', () => {
  it('mantém as variantes prioritárias com identificadores únicos', () => {
    const ids = FURNITURE_CATALOG.map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining([
      'sofa-2', 'sofa-3', 'sofa-l', 'bed-single', 'bed-double', 'bed-queen',
      'wardrobe-2', 'wardrobe-3', 'wardrobe-mirror', 'wardrobe-sliding',
      'tv-rack', 'rack-drawers', 'tv-panel-slatted', 'dining-4', 'chair',
      'base-cabinet', 'wall-cabinet', 'drawer-cabinet', 'glass-cabinet',
    ]))
  })

  it('oferece acabamentos premium e modelos externos locais rastreáveis', () => {
    const sofa = FURNITURE_CATALOG.find(item => item.id === 'sofa-3')!
    expect(sofa.materials).toEqual(expect.arrayContaining(['Freijó', 'Nogueira', 'Tecido bege', 'Couro caramelo']))
    const external=FURNITURE_CATALOG.filter(item=>item.modelFormat==='gltf')
    expect(external.length).toBeGreaterThanOrEqual(20)
    expect(external.every(item=>item.model3D.startsWith('/assets/models/polyhaven/')&&item.modelLicense==='CC0 1.0'&&item.assetSourceUrl?.startsWith('https://polyhaven.com/a/'))).toBe(true)
  })

  it('publica um lote amplo, rastreável e com variações geométricas mensuráveis', () => {
    expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(450)
    expect(new Set(FURNITURE_CATALOG.map(item => item.geometrySignature)).size).toBeGreaterThanOrEqual(150)
    expect(FURNITURE_CATALOG.every(item => item.assetAuthor && item.modelLicense && item.redistributable === true)).toBe(true)
    expect(FURNITURE_CATALOG.filter(item => ['appliance','refrigerator','stove','washer'].includes(item.kind)).length).toBeGreaterThanOrEqual(80)
    expect(FURNITURE_CATALOG.filter(item => item.category === 'Banheiro').length).toBeGreaterThanOrEqual(50)
  })
})
