import { describe, expect, it } from 'vitest'
import { plannedHandleVariant, plannedMaterialAppearance } from '../utils/plannedVisuals'

describe('materiais e puxadores dos móveis planejados', () => {
  it('produz propriedades físicas diferentes para MDF, vidro, espelho, madeira e metal', () => {
    const mdf = plannedMaterialAppearance('MDF branco', '#ffffff')
    const glass = plannedMaterialAppearance('Vidro fumê', '#ffffff')
    const mirror = plannedMaterialAppearance('Espelho', '#ffffff')
    const wood = plannedMaterialAppearance('Freijó', '#b88b61')
    const metal = plannedMaterialAppearance('Metal escovado', '#999999')
    expect(glass.transmission).toBeGreaterThan(0)
    expect(mirror.metalness).toBeGreaterThan(.8)
    expect(metal.metalness).toBeGreaterThan(.8)
    expect(wood.roughness).not.toBe(mdf.roughness)
  })

  it('mapeia cada família de puxador para uma geometria própria', () => {
    expect(['Barra','Alça','Concha','Botão','Cava','Perfil','Sem puxador'].map(plannedHandleVariant)).toEqual(['bar','loop','shell','knob','recessed','profile','none'])
  })
})
