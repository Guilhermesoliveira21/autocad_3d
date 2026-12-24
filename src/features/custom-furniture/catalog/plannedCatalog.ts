import type { PlannedFurnitureConfig } from '../../../types'

export type PlannedFurnitureDefinition={id:string;name:string;group:string;description:string;defaults:PlannedFurnitureConfig}
const item=(id:string,name:string,group:string,width:number,depth:number,height:number,doors=2,drawers=0,shelves=2,elevation=0):PlannedFurnitureDefinition=>({id,name,group,description:`${name} paramétrico com estrutura, portas, gavetas e divisões editáveis.`,defaults:{definitionId:id,name,width,depth,height,elevation,doors,drawers,shelves,dividers:Math.max(0,doors-1),modules:Math.max(1,doors),panelThickness:.018,material:'MDF branco',color:'#e5e0d5',doorColor:'#d6cec0',handleType:'Barra',doorOpen:0,drawerOpen:0}})
export const PLANNED_FURNITURE_CATALOG:PlannedFurnitureDefinition[]=[
  item('planned-base-cabinet','Armário inferior','Cozinha',1.2,.6,.9,2,2,1),
  item('planned-base-drawers','Gaveteiro inferior','Cozinha',.6,.6,.9,0,3,0),
  item('planned-base-pantry','Despenseiro','Cozinha',.6,.6,2.1,2,0,4),
  item('planned-base-sink','Gabinete de pia (sem recorte)','Cozinha',1.2,.6,.9,2,0,0),
  item('planned-wall-cabinet','Armário aéreo','Cozinha',1.2,.38,.72,2,0,1,1.45),
  item('planned-corner-cabinet','Armário de canto','Cozinha',.95,.95,.9,2,1,1),
  item('planned-wardrobe','Guarda-roupa','Dormitório',2.4,.6,2.3,4,2,3),
  item('planned-closet','Closet','Dormitório',2.2,.55,2.3,0,4,5),
  item('planned-tv-rack','Rack de televisão','Sala',1.8,.45,.55,2,3,1),
  item('planned-tv-panel','Painel de televisão','Sala',1.8,.1,1.3,0,0,0,.65),
  item('planned-bath-cabinet','Gabinete de banheiro','Banheiro',.9,.48,.72,2,2,1,.15),
  item('planned-countertop','Bancada reta','Bancadas',1.8,.62,.92,0,0,0),
  item('planned-countertop-l','Bancada em L','Bancadas',1.8,1.2,.92,0,0,0),
  item('planned-countertop-u','Bancada em U','Bancadas',2.2,1.5,.92,0,0,0),
  item('planned-bookcase','Estante','Sala',1.2,.35,2,0,0,5),
  item('planned-niche','Nicho','Multiuso',.8,.3,.45,0,0,1,1.2),
  item('planned-island','Ilha de cozinha','Cozinha',1.8,.9,.92,2,4,1),
  item('planned-tall-unit','Torre quente','Cozinha',.7,.65,2.3,2,2,3),
]
export const getPlannedDefinition=(id:string)=>PLANNED_FURNITURE_CATALOG.find(item=>item.id===id)
