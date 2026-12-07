import type { FloorFinish } from '../../types'

export type FloorDefinition=FloorFinish&{description:string}
const floor=(materialId:string,name:string,color:string,tileWidth:number,tileLength:number,finish:string,roughness:number):FloorDefinition=>({materialId,name,color,textureAssetId:null,tileWidth,tileLength,thickness:.009,finish,groutColor:'#d8d2c8',groutWidth:.002,rotation:0,pattern:'grid',brightness:1,roughness,pricePerSquareMeter:0,description:`${name} com paginação proporcional e textura procedural.`})
export const FLOOR_CATALOG:FloorDefinition[]=[
  floor('floor-porcelain-beige','Porcelanato bege','#c9b79d',.9,.9,'Acetinado',.48),
  floor('floor-porcelain-white','Porcelanato branco','#eceae3',.9,.9,'Acetinado',.42),
  floor('floor-porcelain-gray','Porcelanato cinza','#aaa9a5',.8,.8,'Fosco',.72),
  floor('floor-porcelain-marble','Porcelanato marmorizado','#dedbd3',.9,.9,'Polido',.22),
  floor('floor-porcelain-wood','Porcelanato amadeirado','#a67d55',.2,1.2,'Acetinado',.55),
  floor('floor-porcelain-satin','Porcelanato acetinado','#cfc9bd',.8,.8,'Acetinado',.5),
  floor('floor-porcelain-polished','Porcelanato polido','#e5e2dc',1.2,1.2,'Polido',.16),
  floor('floor-ceramic','Cerâmica','#cdbb9d',.45,.45,'Acetinado',.62),
  floor('floor-vinyl','Piso vinílico','#a77d55',.18,1.22,'Madeirado',.7),
  floor('floor-laminate','Piso laminado','#b89165',.2,1.35,'Madeirado',.68),
  floor('floor-wood','Madeira','#946b45',.14,1.2,'Natural',.72),
  floor('floor-granite','Granito','#777976',.6,.6,'Polido',.28),
  floor('floor-marble','Mármore','#ddd9d0',.9,.9,'Polido',.22),
  floor('floor-cement','Cimento queimado','#888a87',1,1,'Fosco',.88),
]
export const getFloorDefinition=(id:string)=>FLOOR_CATALOG.find(item=>item.materialId===id)
