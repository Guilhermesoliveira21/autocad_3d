import type { Point, Project, WallOpening } from '../../types'

export const DOCUMENTS = [
  ['technical','Planta baixa técnica','A01'], ['humanized','Planta humanizada','A02'],
  ['section-x','Corte longitudinal','A03'], ['section-y','Corte transversal','A04'],
  ['facade','Fachadas','A05'], ['interior','Elevações internas','A06'],
  ['layout','Planta de layout','A07'], ['site','Planta de implantação','A08'], ['electrical','Planta elétrica','E01'],
  ['hydraulic','Planta hidráulica','H01'], ['floor','Paginação de pisos','D01'],
  ['demolition','Demolição e construção','D02'], ['joinery','Detalhamento de marcenaria','D03'],
  ['memorial','Memorial descritivo','R01'], ['quantities','Quantitativos','R02'],
  ['budget','Orçamento estimativo','R03'], ['openings','Quadro de esquadrias','R04'],
  ['finishes','Quadro de acabamentos','R05'],
] as const
export type DocumentKind = typeof DOCUMENTS[number][0]
export const PAPERS = { A0:[841,1189], A1:[594,841], A2:[420,594], A3:[297,420], A4:[210,297] } as const
export type Paper = keyof typeof PAPERS
export type Phase = 'existing'|'remove'|'new'
export type HydraulicKind = 'cold'|'hot'|'sewage'
export type HydraulicMark = { id:string; kind:HydraulicKind; points:Point[]; label:string; diameter:string }
export type DocumentationSettings = {
  paper:Paper; landscape:boolean; scale:number; client:string; address:string; office:string; responsible:string; registration:string; responsibility:string; revision:string; date:string; notes:string;
  sheetNumber:string; showDimensions:boolean; includeHidden:boolean; sectionX:number|null; sectionY:number|null; direction:'north'|'south'|'east'|'west'; wallId:string; furnitureId:string;
  loss:number; paintCoverage:number; paintCoats:number; wallPrice:number; paintPrice:number; laborPrice:number;
  phases:Record<string,Phase>; hydraulic:HydraulicMark[];
}
export const DEFAULT_DOCUMENTATION:DocumentationSettings = {
  paper:'A3', landscape:true, scale:50, client:'', address:'', office:'', responsible:'', registration:'', responsibility:'', revision:'00', date:'', notes:'', sheetNumber:'', showDimensions:true, includeHidden:false,
  sectionX:null,sectionY:null,direction:'south',wallId:'',furnitureId:'',loss:10,paintCoverage:10,paintCoats:2,wallPrice:0,paintPrice:0,laborPrice:0,phases:{},hydraulic:[],
}
export const isReport=(kind:DocumentKind)=>['memorial','quantities','budget','openings','finishes'].includes(kind)
export const documentInfo=(kind:DocumentKind)=>DOCUMENTS.find(x=>x[0]===kind)??DOCUMENTS[0]
export const finite=(v:unknown,fallback=0)=>typeof v==='number'&&Number.isFinite(v)?v:fallback
export const bounded=(v:unknown,min:number,max:number,fallback:number)=>Math.max(min,Math.min(max,finite(v,fallback)))
export const format=(v:number,digits=2)=>finite(v).toLocaleString('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits})
export const money=(v:number)=>finite(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export const isPoint=(v:unknown):v is Point=>!!v&&typeof v==='object'&&Number.isFinite((v as Point).x)&&Number.isFinite((v as Point).y)
export function normalizeDocumentation(input:unknown):DocumentationSettings {
  const raw=input&&typeof input==='object'?input as Partial<DocumentationSettings>:{}
  const s={...DEFAULT_DOCUMENTATION}
  for(const k of ['client','address','office','responsible','registration','responsibility','revision','date','notes','sheetNumber','wallId','furnitureId'] as const) if(typeof raw[k]==='string')s[k]=raw[k]!.slice(0,k==='notes'?2000:200)
  if(raw.paper&&Object.hasOwn(PAPERS,raw.paper))s.paper=raw.paper
  if([10,20,25,50,75,100,200,500].includes(raw.scale??0))s.scale=raw.scale!
  for(const k of ['landscape','showDimensions','includeHidden'] as const)if(typeof raw[k]==='boolean')s[k]=raw[k]!
  for(const k of ['sectionX','sectionY'] as const)if(typeof raw[k]==='number'&&Number.isFinite(raw[k]))s[k]=raw[k]!
  if(raw.direction&&['north','south','east','west'].includes(raw.direction))s.direction=raw.direction
  s.loss=bounded(raw.loss,0,100,10);s.paintCoverage=bounded(raw.paintCoverage,.1,100,10);s.paintCoats=Math.round(bounded(raw.paintCoats,1,10,2))
  for(const k of ['wallPrice','paintPrice','laborPrice'] as const)s[k]=bounded(raw[k],0,1000000,0)
  s.phases=Object.fromEntries(Object.entries(raw.phases??{}).filter(([id,phase])=>!['__proto__','constructor','prototype'].includes(id)&&['existing','remove','new'].includes(phase)))
  s.hydraulic=Array.isArray(raw.hydraulic)?raw.hydraulic.filter(m=>m&&typeof m.id==='string'&&['cold','hot','sewage'].includes(m.kind)&&Array.isArray(m.points)&&m.points.length>0&&m.points.length<=200&&m.points.every(isPoint)).slice(0,500).map(m=>({...m,label:String(m.label??'').slice(0,80),diameter:String(m.diameter??'').slice(0,30)})):[]
  return s
}
export function filterProject(project:Project,s:DocumentationSettings):Project {
  if(s.includeHidden)return project
  const visible=(entity:{layerId?:string},fallback:string)=>project.layers?.find(l=>l.id===(entity.layerId??fallback))?.visible2D!==false
  const walls=project.walls.filter(w=>visible(w,'walls')), ids=new Set(walls.map(w=>w.id))
  return {...project,walls,rooms:project.rooms.filter(r=>visible(r,'floors')), furniture:project.furniture.filter(f=>visible(f,f.customProperties?.planned===true||f.category==='Planejados'?'planned':f.category==='Decoração'?'decoration':f.category==='Iluminação'?'lighting':'furniture')),openings:project.openings.filter(o=>ids.has(o.wallId)&&visible(o,o.kind==='door'?'doors':'windows')), measurements:project.measurements.filter(m=>visible(m,'dimensions')),electricalPoints:project.electricalPoints.filter(e=>ids.has(e.wallId)&&visible(e,e.kind==='light'?'lighting':'electrical')),electricalPaths:project.electricalPaths.filter(e=>visible(e,'electrical'))}
}

export function openingCode(project:Project,o:WallOpening){const index=project.openings.filter(v=>v.kind===o.kind).findIndex(v=>v.id===o.id);return `${o.kind==='door'?'P':'J'}${String(index+1).padStart(2,'0')}`}
