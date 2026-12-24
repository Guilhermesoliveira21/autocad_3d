import { beforeAll, describe, expect, it } from 'vitest'
import { getPlannedDefinition } from './catalog/plannedCatalog'
import { furniturePartsCsv } from './utils/partExport'
import { cabinetParts } from './utils/cabinetParts'
import { plannedConfigFromItem } from './utils/plannedConfig'
import { DEFAULT_DOCUMENTATION } from '../documentation/model'
import { buildDrawing } from '../documentation/drawing'
import { importExchangeService } from '../import-export/services/ImportExchangeService'

const values = new Map<string,string>()
beforeAll(()=>{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)
  }})
})
describe('Marcenaria: projeto e documentação',()=>{
  it('insere U com dimensões individuais, persiste e desfaz em uma operação',async()=>{
    const {usePlanStore}=await import('../../store')
    const config={...getPlannedDefinition('planned-base-cabinet')!.defaults,placementLayout:{shape:'U' as const,main:3,left:1,right:1,overrides:{'main-1':{width:.8,height:1.2,doors:0,drawers:3}}}}
    const active=()=>usePlanStore.getState().projects.find(p=>p.id===usePlanStore.getState().activeProjectId)!
    const count=active().furniture.length
    usePlanStore.getState().startPlannedFurniturePlacement(config)
    usePlanStore.getState().placePendingPlannedFurniture(1,1)
    const inserted=active().furniture.slice(count)
    expect(inserted).toHaveLength(5)
    expect(new Set(inserted.map(p=>p.id)).size).toBe(5)
    expect(inserted[1]).toMatchObject({width:.8,height:1.2,customProperties:{doors:0,drawers:3}})
    expect(inserted[3].rotation).toBe(270)
    expect(inserted[4].rotation).toBe(90)
    expect(values.get('arqplan-projects')).toContain('"drawers":3')
    usePlanStore.getState().undo()
    expect(active().furniture).toHaveLength(count)
  })
  it('preserva as peças livres ao salvar, reabrir, exportar e importar JSON e documentar',async()=>{
    const {usePlanStore}=await import('../../store')
    const base=getPlannedDefinition('planned-wall-cabinet')!.defaults
    const config={...base,freeParts:cabinetParts(base)}
    usePlanStore.getState().startPlannedFurniturePlacement(config)
    usePlanStore.getState().placePendingPlannedFurniture(2,2)
    const project=usePlanStore.getState().projects.find(p=>p.id===usePlanStore.getState().activeProjectId)!
    const saved=project.furniture.at(-1)!
    expect(plannedConfigFromItem(saved).freeParts).toEqual(config.freeParts)
    const result=await importExchangeService.importProject(new File([JSON.stringify(project)],'projeto.json',{type:'application/json'}))
    const imported=result.project.furniture.at(-1)!
    expect(plannedConfigFromItem(imported).freeParts).toEqual(config.freeParts)
    const drawing=buildDrawing(result.project,{...DEFAULT_DOCUMENTATION,furnitureId:imported.id},'joinery')
    expect(drawing.shapes.some(s=>s.type==='text'&&s.text.includes('peças livres'))).toBe(true)
    expect(drawing.shapes.length).toBeGreaterThan(config.freeParts.length)
    const list=furniturePartsCsv([imported,{...imported,id:'auto',customProperties:{planned:true}},{...imported,id:'special',definitionId:'planned-countertop',customProperties:{planned:true}}])
    expect(list.pieces).toBeGreaterThan(config.freeParts.length)
    expect(list.estimated).toBe(1)
    expect(list.pending).toBe(1)
    expect(list.csv).toContain('Peças livres')
    expect(list.csv).toContain('Pendente: detalhar manualmente')
  })
  it('rejeita extensão não JSON, JSON inválido e parede sem geometria',async()=>{
    await expect(importExchangeService.importProject(new File(['{}'],'teste.dxf'))).rejects.toMatchObject({code:'FORMAT_NOT_IMPLEMENTED'})
    await expect(importExchangeService.importProject(new File(['{'],'teste.json'))).rejects.toMatchObject({code:'INVALID_JSON'})
    await expect(importExchangeService.importProject(new File([JSON.stringify({id:'p',name:'P',createdAt:'2026',updatedAt:'2026',walls:[{id:'w'}],rooms:[]})],'teste.json'))).rejects.toMatchObject({code:'INVALID_PROJECT'})
  })
})
