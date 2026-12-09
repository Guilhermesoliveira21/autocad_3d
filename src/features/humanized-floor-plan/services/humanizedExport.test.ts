import { describe, expect, it } from 'vitest'
import type { Project } from '../../../types'
import { DEFAULT_HUMANIZED_SETTINGS } from '../types'
import { buildHumanizedSvg, createPdfFromJpeg } from './FloorPlanExportService'
import { projectBounds } from './FloorPlanRenderService'

const project:Project={
  id:'humanized-test',name:'Apartamento 01',createdAt:'2026-12-07',updatedAt:'2026-12-07',
  walls:[{id:'w1',name:'Parede',start:{x:-1,y:2},end:{x:5,y:2},thickness:.15,height:2.7,color:'#eee',material:'Alvenaria'}],
  rooms:[{id:'r1',name:'Sala & Jantar',x:0,y:2,width:5,length:4,color:'#d8cfbd',floor:'Madeira',floorFinish:null}],
  furniture:[],openings:[],measurements:[],electricalPoints:[],electricalCircuits:[],electricalPaths:[],
}

describe('humanized floor plan export',()=>{
  it('calculates bounds from real project geometry',()=>{
    expect(projectBounds(project)).toEqual({minX:-1,minY:2,maxX:5,maxY:6})
  })

  it('creates actual vector SVG without embedding a raster screenshot',()=>{
    const svg=buildHumanizedSvg(project,{...DEFAULT_HUMANIZED_SETTINGS,width:1080,height:1080,annotations:[{id:'a1',text:'Sala <ampla>',x:.2,y:.2,color:'#933',fontSize:24,opacity:1,showArrow:false}]})
    expect(svg).toContain('<svg')
    expect(svg).toContain('<line')
    expect(svg).toContain('Sala &amp; Jantar')
    expect(svg).toContain('Sala &lt;ampla&gt;')
    expect(svg).not.toContain('<image')
  })

  it('packages a JPEG stream into a valid single-page PDF structure',async()=>{
    const pdf=createPdfFromJpeg(new Uint8Array([0xff,0xd8,0xff,0xd9]),1920,1080)
    const bytes=new Uint8Array(await pdf.arrayBuffer()),text=new TextDecoder().decode(bytes)
    expect(text.startsWith('%PDF-1.4')).toBe(true)
    expect(text).toContain('/Subtype /Image')
    expect(text).toContain('%%EOF')
  })
})
