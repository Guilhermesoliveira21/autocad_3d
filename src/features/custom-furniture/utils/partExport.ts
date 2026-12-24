import type { PlannedFurnitureConfig } from '../../../types'
/** Spreadsheet-safe text; dimensions in millimetres. This is a piece inventory, not an optimized cut plan. */
const cell = (value: string|number) => {
  let s=String(value)
  if(typeof value==='string'&&/^[\s]*[=+@-]/.test(s))s="'"+s
  return '"'+s.replaceAll('"','""')+'"'
}
export function partsCsv(c: PlannedFurnitureConfig) {
  const rows: (string|number)[][]=[['Peça','Tipo','Material','Largura (mm)','Altura (mm)','Profundidade (mm)','X (mm)','Y (mm)','Z (mm)']]
  for(const p of c.freeParts??[])rows.push([p.name,p.kind,p.kind==='door'||p.kind==='drawer'?c.doorMaterial??c.material:c.material,...[p.width,p.height,p.depth,p.x,p.y,p.z].map(n=>Math.round(n*10000)/10)])
  return '\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n')
}

import type { FurnitureInstance } from '../../../types'
import { plannedConfigFromItem } from './plannedConfig'
import { cabinetParts } from './cabinetParts'
import { partIssues } from './freeParts'

/** Visible furniture inventory for the active floor. Unsupported geometry is listed as pending. */
export function furniturePartsCsv(items: FurnitureInstance[]) {
  const rows:(string|number)[][]=[['Móvel','ID móvel','Origem','Peça','Tipo','Material','Largura (mm)','Altura (mm)','Profundidade (mm)','X (mm)','Y (mm)','Z (mm)']]
  let pieces=0, estimated=0, pending=0
  for(const item of items.filter(f=>f.customProperties?.planned===true||f.category==='Planejados')){
    const c=plannedConfigFromItem(item), isFree=c.freeParts!==undefined
    const unsupported=/planned-(countertop|corner-cabinet|tv-panel)/.test(c.definitionId)
    const parts=c.freeParts??(unsupported?[]:cabinetParts(c))
    const origin=isFree?'Peças livres':'Estimativa do gabinete retangular'
    if(!parts.length||partIssues({...c,freeParts:parts}).length){
      rows.push([item.name,item.id,'Pendente: detalhar manualmente','','','','','','','','',''])
      pending++
      continue
    }
    if(!isFree)estimated++
    for(const p of parts){
      rows.push([item.name,item.id,origin,p.name,p.kind,p.kind==='door'||p.kind==='drawer'?c.doorMaterial??c.material:c.material,...[p.width,p.height,p.depth,p.x,p.y,p.z].map(n=>Math.round(n*10000)/10)])
      pieces++
    }
  }
  return {csv:'\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n'),pieces,estimated,pending}
}
