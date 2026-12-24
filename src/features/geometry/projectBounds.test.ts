import { describe, expect, it } from 'vitest'
import { calculateProjectBounds, fitProjectToViewport } from './projectBounds'

describe('limites compartilhados do projeto', () => {
  it('considera paredes, ambientes e móveis rotacionados', () => {
    const bounds = calculateProjectBounds({ walls: [{ id:'w', name:'Parede', start:{x:0,y:0}, end:{x:8,y:0}, thickness:.15, height:2.7, color:'#fff', material:'Alvenaria' }], rooms: [{ id:'r', name:'Sala', x:0, y:0, width:8, length:5, color:'#fff', floor:'', floorFinish:null }], furniture: [{ id:'f', definitionId:'x', roomId:'r', name:'Mesa', category:'Sala', x:8, y:4, width:2, depth:1, height:.8, elevation:0, rotation:90, color:'#fff', secondaryColor:'#fff', material:'', price:0, notes:'', productUrl:'', locked:false, lockAspectRatio:true, flipX:false, flipY:false, zIndex:1 }] })!
    // A parede tem eixo em y=0, mas seu limite físico inclui metade da espessura.
    expect(bounds).toMatchObject({ minX: 0, minY: -0.075, maxX: 8.5, maxY: 5, centerX: 4.25, centerY: 2.4625 })
  })

  it('centraliza sem alterar a geometria', () => {
    const view = fitProjectToViewport({ minX:0,minY:0,maxX:8,maxY:5,width:8,height:5,centerX:4,centerY:2.5 }, { width:1000,height:700 }, 80)
    expect(view.scale).toBeCloseTo(1.3875)
    expect(4 * 80 * view.scale + view.x).toBeCloseTo(500)
    expect(2.5 * 80 * view.scale + view.y).toBeCloseTo(350)
  })
})
