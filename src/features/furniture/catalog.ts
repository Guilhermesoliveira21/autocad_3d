import type { FurnitureDefinition } from '../../types'
import { bedroomCatalog } from './catalog/bedroom'
import { makeCatalog, type CatalogSpec } from './catalog/factory'
import { kitchenCatalog } from './catalog/kitchen'
import { livingRoomCatalog } from './catalog/livingRoom'
import { extendedCatalog } from './catalog/extended'

const essentials = makeCatalog('Jantar', [
  ['dining-4','Mesa de quatro lugares','table',1.2,.8,.75,'Mesas'],
  ['dining-round','Mesa redonda','table',1.1,1.1,.76,'Mesas'],
  ['chair','Cadeira estofada','chair',.48,.52,.86,'Cadeiras'],
] as const satisfies readonly CatalogSpec[]).concat(
  makeCatalog('Banheiro', [
    ['toilet','Vaso sanitário','sanitary',.4,.68,.78,'Louças'],
    ['bathtub','Banheira','sanitary',.8,1.7,.58,'Banho'],
  ] as const satisfies readonly CatalogSpec[]),
  makeCatalog('Escritório', [
    ['desk','Mesa de escritório','desk',1.3,.62,.76,'Mesas'],
    ['office-chair','Cadeira ergonômica','chair',.62,.62,1.12,'Cadeiras'],
  ] as const satisfies readonly CatalogSpec[]),
  makeCatalog('Decoração', [
    ['plant','Planta decorativa','plant',.55,.55,1.2,'Plantas'],
    ['rug-geometry','Tapete geométrico','rug',1.6,2.3,.02,'Tapetes'],
  ] as const satisfies readonly CatalogSpec[]),
)

export const FURNITURE_CATALOG: FurnitureDefinition[] = [
  ...livingRoomCatalog,
  ...bedroomCatalog,
  ...kitchenCatalog,
  ...essentials,
  ...extendedCatalog,
]

export const getDefinition = (id: string) => FURNITURE_CATALOG.find(item => item.id === id)
