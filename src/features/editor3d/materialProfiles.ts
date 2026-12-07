import type { FurnitureInstance, Wall } from '@/types'

export type MaterialProfile = { color: string; roughness: number; metalness: number; clearcoat: number; clearcoatRoughness: number }

const profiles: Array<[RegExp, Omit<MaterialProfile, 'color'>]> = [
  [/vidro/i, { roughness: .08, metalness: .05, clearcoat: .8, clearcoatRoughness: .08 }],
  [/metal|aço|inox|crom/i, { roughness: .28, metalness: .88, clearcoat: .22, clearcoatRoughness: .18 }],
  [/laca|polid|brilho|semibrilho/i, { roughness: .24, metalness: .02, clearcoat: .62, clearcoatRoughness: .14 }],
  [/couro/i, { roughness: .58, metalness: 0, clearcoat: .1, clearcoatRoughness: .35 }],
  [/tecido|linho|veludo/i, { roughness: .96, metalness: 0, clearcoat: 0, clearcoatRoughness: 1 }],
  [/madeira|carvalho|freijó|nogueira|mdf/i, { roughness: .68, metalness: 0, clearcoat: .08, clearcoatRoughness: .5 }],
  [/mármore|granito|porcelanato/i, { roughness: .3, metalness: 0, clearcoat: .42, clearcoatRoughness: .16 }],
]

export function furnitureMaterialProfile(item: FurnitureInstance, color = item.color): MaterialProfile {
  const match = profiles.find(([pattern]) => pattern.test(item.material))
  return { color, ...(match?.[1] ?? { roughness: .72, metalness: 0, clearcoat: .04, clearcoatRoughness: .45 }) }
}

export function wallMaterialProfile(wall: Wall): MaterialProfile {
  const match = profiles.find(([pattern]) => pattern.test(wall.material))
  const finish = /acetinad/i.test(wall.material) ? { roughness: .62, metalness: 0, clearcoat: .16, clearcoatRoughness: .35 } : /cimento|pedra|tijolo/i.test(wall.material) ? { roughness: .93, metalness: 0, clearcoat: 0, clearcoatRoughness: 1 } : match?.[1]
  return { color: wall.color, ...(finish ?? { roughness: .86, metalness: 0, clearcoat: .02, clearcoatRoughness: .6 }) }
}

export const WALL_FINISHES = [
  { name: 'Tinta fosca', material: 'Tinta fosca', color: '#f1efe8' },
  { name: 'Branco gelo', material: 'Tinta acetinada', color: '#e9e7df' },
  { name: 'Areia', material: 'Tinta acetinada', color: '#cbbda6' },
  { name: 'Verde sálvia', material: 'Tinta fosca', color: '#9da99b' },
  { name: 'Azul acinzentado', material: 'Tinta fosca', color: '#8799a0' },
  { name: 'Cimento queimado', material: 'Cimento queimado', color: '#858986' },
  { name: 'Madeira ripada', material: 'Madeira ripada', color: '#9a6c45' },
  { name: 'Mármore claro', material: 'Mármore polido', color: '#ddd9d0' },
] as const

export const FURNITURE_MATERIALS = ['MDF branco', 'MDF cinza', 'MDF madeirado', 'Freijó', 'Carvalho', 'Nogueira', 'Preto fosco', 'Bege acetinado', 'Vidro', 'Metal', 'Tecido', 'Couro', 'Laca'] as const
