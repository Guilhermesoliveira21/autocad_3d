import { describe, expect, it } from 'vitest'
import type { Project } from '../../types'
import { countLayerEntities, createDefaultLayers, getProjectLayers, isEntityLocked, isEntityVisible } from './layerModel'

const project = (): Project => ({
  id:'p1',name:'Teste',createdAt:'2026-01-01',updatedAt:'2026-01-01',
  walls:[{id:'w1',name:'Parede',start:{x:0,y:0},end:{x:4,y:0},thickness:.15,height:2.7,color:'#fff',material:'Alvenaria'}],
  rooms:[],furniture:[],openings:[],measurements:[],electricalPoints:[],electricalCircuits:[],electricalPaths:[],
})

describe('drawing layers',()=>{
  it('creates the complete standard layer set with stable order',()=>{
    const layers=createDefaultLayers()
    expect(layers).toHaveLength(18)
    expect(layers[0]).toMatchObject({id:'walls',name:'Paredes',order:0,builtIn:true})
    expect(layers.at(-1)).toMatchObject({id:'terrain',order:17})
  })

  it('keeps legacy projects compatible through semantic fallback layers',()=>{
    const legacy=project()
    expect(getProjectLayers(legacy)).toHaveLength(18)
    expect(isEntityVisible(legacy,legacy.walls[0],'walls','2d')).toBe(true)
    expect(countLayerEntities(legacy,'walls')).toBe(1)
  })

  it('uses explicit layer assignment for visibility and locking',()=>{
    const value=project(),layers=createDefaultLayers()
    layers.push({id:'hidden',name:'Oculta',color:'#000',visible2D:false,visible3D:true,locked:true,order:18,lineWidth:1,lineStyle:'solid',parentId:null,builtIn:false})
    value.layers=layers
    value.walls[0].layerId='hidden'
    expect(isEntityVisible(value,value.walls[0],'walls','2d')).toBe(false)
    expect(isEntityVisible(value,value.walls[0],'walls','3d')).toBe(true)
    expect(isEntityLocked(value,value.walls[0],'walls')).toBe(true)
    expect(countLayerEntities(value,'hidden')).toBe(1)
  })
})
