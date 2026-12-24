import { readParts } from '../custom-furniture/utils/freeParts'
import { areaMetrics, groundFloorId } from "../areas/model";
import { shapePieces, shapeArea, shapeLabel, shapeEdges } from "../geometry/roomShape";
import { vertical, stairSteps, stepOutline, openingsFor, floorContent } from '../vertical/model';
import type { Point, Project, Wall, WallOpening } from '../../types'
import { type DocumentationSettings, type DocumentKind, format, finite, openingCode, filterProject } from './model'

export type Ink = { layer:string; color:string; weight:number; dash?:boolean }
export type Shape = (Ink & { type:'path'; points:Point[]; closed?:boolean; fill?:string }) | (Ink & { type:'text'; at:Point; text:string; size:number; align?:'start'|'middle'; angle?:number })
export type Drawing = { shapes:Shape[]; warnings:string[] }
const P=(x:number,y:number):Point=>({x,y})
const black='#26322d', gray='#67776f'
export const length=(w:Wall)=>Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)
const valid=(p:Point)=>Number.isFinite(p.x)&&Number.isFinite(p.y)
const mix=(a:Point,b:Point,t:number)=>P(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)
const add=(a:Point,b:Point)=>P(a.x+b.x,a.y+b.y)
const mul=(a:Point,n:number)=>P(a.x*n,a.y*n)
const normal=(w:Wall)=>P(-(w.end.y-w.start.y)/length(w),(w.end.x-w.start.x)/length(w))
const rectPoints=(x:number,y:number,w:number,h:number)=>[P(x,y),P(x+w,y),P(x+w,y+h),P(x,y+h)]
export const wallPolygon=(w:Wall,a=0,b=1)=>{const n=mul(normal(w),w.thickness/2),s=mix(w.start,w.end,a),e=mix(w.start,w.end,b);return [add(s,n),add(e,n),add(e,mul(n,-1)),add(s,mul(n,-1))]}
export const openingInterval=(w:Wall,o:WallOpening):[number,number]=>[Math.max(0,Math.min(1,o.offset-o.width/(2*length(w)))),Math.max(0,Math.min(1,o.offset+o.width/(2*length(w))))]
const validWall=(w:Wall)=>valid(w.start)&&valid(w.end)&&length(w)>.0001&&w.thickness>0&&Number.isFinite(w.thickness)&&w.height>0&&Number.isFinite(w.height)
const validOpening=(o:WallOpening)=>Number.isFinite(o.offset)&&o.width>0&&Number.isFinite(o.width)&&o.height>0&&Number.isFinite(o.height)&&Number.isFinite(o.sillHeight)
export function wallSpans(w:Wall,openings:WallOpening[]) {
  const intervals=openings.filter(o=>o.wallId===w.id&&validOpening(o)).map(o=>openingInterval(w,o)).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);const spans:[number,number][]=[];let cursor=0
  for(const [a,b] of intervals){if(a>cursor)spans.push([cursor,a]);cursor=Math.max(cursor,b)}if(cursor<1)spans.push([cursor,1]);return spans
}
export function bounds(shapes:Shape[], scale=50) {
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
  const include=(p:Point)=>{if(!valid(p))return;minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y)}
  for(const s of shapes){if(s.type==='path')s.points.forEach(include);else{const h=s.size*scale/1000,w=Math.max(h*.5,s.text.length*h*.58),a=s.align==='middle'?-w/2:0;const angle=(s.angle??0)*Math.PI/180;for(const p of rectPoints(a,-h,w,h*1.35))include(add(s.at,P(p.x*Math.cos(angle)-p.y*Math.sin(angle),p.x*Math.sin(angle)+p.y*Math.cos(angle))))}}
  return Number.isFinite(minX)?{minX,minY,maxX,maxY}:{minX:0,minY:0,maxX:1,maxY:1}
}
export function projectExtent(p:Project) {const pts:Point[]=[];const v=vertical(p);for(const slab of v.slabs.filter(t=>t.floorId===v.activeId))pts.push(...rectPoints(slab.x,slab.y,slab.width,slab.length));for(const stair of v.stairs.filter(t=>t.from===v.activeId||t.to===v.activeId))pts.push(...stairSteps(v,stair).flatMap(t=>stepOutline(stair,t)));for(const w of p.walls)if(validWall(w))pts.push(...wallPolygon(w));for(const r of p.rooms)if(Number.isFinite(r.width)&&Number.isFinite(r.length))pts.push(...rectPoints(r.x,r.y,r.width,r.length));return bounds([{type:'path',points:pts,layer:'0',color:black,weight:.2}])}
export function buildingExtent(p:Project){const v=vertical(p);const ext=v.levels.map(l=>projectExtent({...p,...floorContent(p,l.id),vertical:{...v,activeId:l.id}}));return {minX:Math.min(...ext.map(e=>e.minX)),minY:Math.min(...ext.map(e=>e.minY)),maxX:Math.max(...ext.map(e=>e.maxX)),maxY:Math.max(...ext.map(e=>e.maxY))};}
class Builder {
  shapes:Shape[]=[];warnings:string[]=[]
  path(points:Point[],layer:string,color=black,weight=.25,closed=false,fill?:string,dash=false){if(points.length>1&&points.every(valid))this.shapes.push({type:'path',points,layer,color,weight,closed,fill,dash})}
  line(a:Point,b:Point,layer='COTAS',color=gray,weight=.18,dash=false){this.path([a,b],layer,color,weight,false,undefined,dash)}
  rect(x:number,y:number,w:number,h:number,layer:string,color=black,fill?:string,weight=.25){if(w>0&&h>0)this.path(rectPoints(x,y,w,h),layer,color,weight,true,fill)}
  text(at:Point,text:string,layer='TEXTOS',size=2.5,color=black,align:'start'|'middle'='middle',angle=0){if(valid(at)&&text)this.shapes.push({type:'text',at,text:text.replace(/[\r\n]+/g,' ').slice(0,180),layer,color,weight:.15,size,align,angle})}
  dim(a:Point,b:Point,off:number,scale:number,label?:string){const d=Math.hypot(b.x-a.x,b.y-a.y);if(d<.001)return;const u=P((b.x-a.x)/d,(b.y-a.y)/d),n=P(-u.y,u.x),p=add(a,mul(n,off)),q=add(b,mul(n,off)),tick=.9*scale/1000;this.line(a,add(p,mul(n,Math.sign(off||1)*tick)));this.line(b,add(q,mul(n,Math.sign(off||1)*tick)));this.line(p,q);for(const v of [p,q])this.line(add(v,mul(add(u,n),-tick)),add(v,mul(add(u,n),tick)));let angle=Math.atan2(u.y,u.x)*180/Math.PI;if(angle>90)angle-=180;if(angle< -90)angle+=180;this.text(add(mix(p,q,.5),mul(n,(angle===-90?-1:1)*-1.6*scale/1000)),label??`${format(d)} m`,'COTAS',2.2,gray,'middle',angle)}
}
const hydraulicColors={cold:'#1766a5',hot:'#b83d30',sewage:'#77583c'} as const
const hydraulicNames={cold:'AF',hot:'AQ',sewage:'ES'} as const
function grid(b:Builder,r:Project['rooms'][number],holes:import('../vertical/model').Rectangle[] = []) {
  const f=r.floorFinish;if(!f)return
  if(!['grid','diagonal','brick','alternating'].includes(f.pattern)){b.warnings.push(`${r.name}: padrão ${f.pattern} não detalhado; somente contorno e informação do revestimento.`);return}
  const tw=f.tileWidth,th=f.tileLength;if(!(tw>=.02&&th>=.02&&Number.isFinite(tw)&&Number.isFinite(th)))return
  const a=((f.rotation||0)+(f.pattern==='diagonal'?45:0))*Math.PI/180,c=Math.cos(a),s=Math.sin(a),cx=r.x+r.width/2,cy=r.y+r.length/2
  const span=Math.hypot(r.width,r.length);if(span/tw*span/th>25000){b.warnings.push(`${r.name}: paginação muito densa; linhas omitidas.`);return}
  const toWorld=(x:number,y:number)=>P(cx+x*c-y*s,cy+x*s+y*c)
  const pieces=shapePieces(r,holes);const clip=(p:Point,q:Point)=>{for(const rect of pieces){let lo=0,hi=1;const dx=q.x-p.x,dy=q.y-p.y;let ok=true;for(const [v,w] of [[-dx,p.x-rect.x],[dx,rect.x+rect.width-p.x],[-dy,p.y-rect.y],[dy,rect.y+rect.length-p.y]]){if(Math.abs(v)<1e-9){if(w<0){ok=false;break}continue}const t=w/v;if(v<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi){ok=false;break}}if(ok)b.line(mix(p,q,lo),mix(p,q,hi),'PISOS','#a2aba4',.13)}}
  const nx=Math.ceil(span/tw),ny=Math.ceil(span/th);for(let j=-ny;j<=ny;j++)clip(toWorld(-span,j*th),toWorld(span,j*th))
  if(f.pattern==='brick'||f.pattern==='alternating'){for(let j=-ny;j<ny;j++)for(let i=-nx;i<=nx;i++){const x=(i+(Math.abs(j)%2)*.5)*tw;clip(toWorld(x,j*th),toWorld(x,(j+1)*th))}}
  else for(let i=-nx;i<=nx;i++)clip(toWorld(i*tw,-span),toWorld(i*tw,span))
}
function plan(b:Builder,p:Project,s:DocumentationSettings,kind:DocumentKind) {
  const colored=kind==='humanized',layout=colored||kind==='layout',floor=kind==='floor';const gap=s.scale/1000
  for(const r of p.rooms){const holes=openingsFor(vertical(p),vertical(p).activeId);for(const a of shapePieces(r,holes))if(colored)b.rect(a.x,a.y,a.width,a.length,'AMBIENTES',r.floorFinish?.color??r.color,r.floorFinish?.color??r.color,.01);for(const e of shapeEdges(r))b.line(e.a,e.b,'AMBIENTES','#bdc5bf',.15);if(floor)grid(b,r,holes)}
  for(const w of p.walls.filter(validWall)){
    const phase=s.phases[w.id]??'existing',color=kind==='demolition'?(phase==='remove'?'#bc3e39':phase==='new'?'#17724a':black):black,layer=kind==='demolition'?`FASE_${phase.toUpperCase()}`:'PAREDES'
    for(const [a,z] of wallSpans(w,p.openings))b.path(wallPolygon(w,a,z),layer,color,.28,true,kind==='demolition'?(phase==='remove'?'#f6d9d5':phase==='new'?'#d7ebdf':'#dfe3df'):colored?w.color:'#dfe3df',phase==='remove'&&kind==='demolition')
    if(s.showDimensions&&(kind==='technical'||kind==='demolition'))b.dim(w.start,w.end,-(w.thickness/2+6*gap),s.scale)
    if(kind==='demolition'&&phase!=='existing')b.text(mix(w.start,w.end,.5),phase==='remove'?'DEMOLIR':'CONSTRUIR','FASES',2,color)
  }
  for(const o of p.openings.filter(validOpening)){
    const w=p.walls.find(w=>w.id===o.wallId&&validWall(w));if(!w)continue;const [a,z]=openingInterval(w,o),start=mix(w.start,w.end,a),end=mix(w.start,w.end,z),n=normal(w),u=mul(P(w.end.x-w.start.x,w.end.y-w.start.y),1/length(w));if(z<=a)continue
    const layer=o.kind==='window'?'JANELAS':'PORTAS',color='#365b70'
    for(const x of [start,end])b.line(add(x,mul(n,-w.thickness/2)),add(x,mul(n,w.thickness/2)),layer,color,.2)
    if(o.kind==='window')for(const k of [-.28,.28])b.line(add(start,mul(n,w.thickness*k)),add(end,mul(n,w.thickness*k)),layer,color,.18)
    else if(o.openingType==='sliding')b.line(start,end,layer,color,.2)
    else{const hinge=o.openingType==='pivot'?mix(start,end,.5):o.openingSide==='right'?end:start,sign=o.openingSide==='right'?-1:1,side=o.openingDirection==='outside'?-1:1,radius=Math.hypot(end.x-start.x,end.y-start.y)*(o.openingType==='pivot'?.5:1);const pts=Array.from({length:17},(_,i)=>{const a=i*Math.PI/32;return add(hinge,add(mul(u,sign*radius*Math.cos(a)),mul(n,side*radius*Math.sin(a))))});b.line(hinge,pts[pts.length-1],layer,color,.22);b.path(pts,layer,color,.13)}
    if(kind==='technical')b.text(add(mix(start,end,.5),mul(n,w.thickness/2+3*gap)),`${openingCode(p,o)} ${format(o.width,2)}×${format(o.height,2)}`,'ESQUADRIAS',2,gray)
  }
  if(layout)for(const f of p.furniture){const a=f.rotation*Math.PI/180;const pts=rectPoints(-f.width/2,-f.depth/2,f.width,f.depth).map(v=>P(f.x+v.x*Math.cos(a)-v.y*Math.sin(a),f.y+v.x*Math.sin(a)+v.y*Math.cos(a)));b.path(pts,'MOBILIARIO','#68796d',.2,true,colored?f.color:'#e5ebe5');if(kind==='layout')b.text(P(f.x,f.y),f.name,'MOBILIARIO',2,black)}
  for(const r of p.rooms){b.text(shapeLabel(r),r.name,'AMBIENTES',2.6);b.text(P(shapeLabel(r).x,shapeLabel(r).y+3.3*gap),`${format(shapeArea(r,openingsFor(vertical(p),vertical(p).activeId)))} m²`,'AMBIENTES',2.2,gray);if(floor&&r.floorFinish)b.text(P(shapeLabel(r).x,shapeLabel(r).y+6.6*gap),`${r.floorFinish.name} ${format(r.floorFinish.tileWidth*100,0)}×${format(r.floorFinish.tileLength*100,0)} cm`,'PISOS',2,gray)}
  if(kind==='technical'&&s.showDimensions){const e=projectExtent(p);if(e.maxX>e.minX&&e.maxY>e.minY){b.dim(P(e.minX,e.minY),P(e.maxX,e.minY),-13*gap,s.scale);b.dim(P(e.minX,e.minY),P(e.minX,e.maxY),13*gap,s.scale)}for(const m of p.measurements)b.dim(m.start,m.end,0,s.scale,m.label)}
  if(kind==='electrical'){
    for(const e of p.electricalPaths)b.path(e.points,'ELETRODUTOS',e.color,.25,false,undefined,true)
    for(const e of p.electricalPoints){const w=p.walls.find(w=>w.id===e.wallId&&validWall(w));if(!w)continue;const pt=add(mix(w.start,w.end,e.offset),mul(normal(w),(e.side==='outside'?-1:1)*(w.thickness/2+2*gap))),r=1.8*gap;const circle=Array.from({length:20},(_,i)=>P(pt.x+Math.cos(i*Math.PI/10)*r,pt.y+Math.sin(i*Math.PI/10)*r));b.path(circle,'PONTOS_ELETRICOS','#a26613',.25,true,'#fff5df');b.text(P(pt.x,pt.y+.7*gap),({light:'L',switch:'I',panel:'Q',outlet:'T',communication:'C',climate:'AC',equipment:'EQ',infrastructure:'IN'}[e.kind]??'?'),'PONTOS_ELETRICOS',1.8,'#754900');b.text(P(pt.x,pt.y-3*gap),`${e.name}${e.circuitId?' · '+(p.electricalCircuits.find(c=>c.id===e.circuitId)?.name??'circuito?'):''}`,'TEXTOS',2)}
    b.warnings.push('Representação dos pontos e circuitos cadastrados. Não verifica dimensionamento, proteção ou conformidade elétrica.')
  }
  if(kind==='hydraulic'){for(const m of s.hydraulic){const c=hydraulicColors[m.kind],at=m.points[m.points.length-1],r=1.5*gap;b.path(m.points,'HIDRAULICA_'+m.kind.toUpperCase(),c,.35,false,undefined,m.kind==='sewage');b.path(Array.from({length:16},(_,i)=>P(at.x+r*Math.cos(i*Math.PI/8),at.y+r*Math.sin(i*Math.PI/8))),'HIDRAULICA',c,.25,true,'#ffffff');b.text(P(at.x,at.y-2.5*gap),`${hydraulicNames[m.kind]} ${m.label}${m.diameter?' · '+m.diameter:''}`,'HIDRAULICA',2.2,c)}b.warnings.push('Traçado manual de pontos e tubulações; sem dimensionamento, declividade, conexões ou validação hidráulica.')}
  if(kind==='demolition')b.warnings.push('Cinza: existente · vermelho: demolir · verde: construir. Classificação manual; não altera a geometria nem comprova viabilidade estrutural.')
  if(floor)b.warnings.push('Paginação estimativa a partir das dimensões cadastradas; confira origem, recortes e juntas em obra.')
  if(p.walls.some(w=>!validWall(w)))b.warnings.push('Paredes inválidas foram omitidas da representação. Revise a geometria.');
  if(layout)b.warnings.push('Mobiliário representado por suas dimensões externas e rotação, sem contornos detalhados de cada modelo.')
}
// Intersect a convex polygon with a constant-coordinate section plane.
export function sectionInterval(poly:Point[],axis:'x'|'y',cut:number):[number,number]|null {
  const cross=axis==='x'?'y':'x',values:number[]=[]
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[cross]-cut,db=b[cross]-cut;if(Math.abs(da)<1e-9)values.push(a[axis]);if(da*db<0)values.push(a[axis]+(b[axis]-a[axis])*da/(da-db))}
  if(values.length<2)return null;const lo=Math.min(...values),hi=Math.max(...values);return hi-lo>1e-7?[lo,hi]:null
}
// Longitudinal wall strips with vertical openings subtracted, including lintels and sills.
export function solidWallParts(w:Wall,openings:WallOpening[]) {
  const items=openings.filter(o=>o.wallId===w.id&&validOpening(o)).map(o=>({o,range:openingInterval(w,o)}));const cuts=[...new Set([0,1,...items.flatMap(i=>i.range)])].sort((a,b)=>a-b),parts:{a:number;b:number;bottom:number;top:number}[]=[]
  for(let i=0;i<cuts.length-1;i++){const a=cuts[i],b=cuts[i+1],mid=(a+b)/2;if(b-a<1e-8)continue;const voids=items.filter(v=>v.range[0]<mid&&v.range[1]>mid).map(({o})=>[Math.max(0,Math.min(w.height,o.sillHeight)),Math.max(0,Math.min(w.height,o.sillHeight+o.height))]).sort((a,b)=>a[0]-b[0]);let cursor=0;for(const [lo,hi] of voids){if(lo>cursor)parts.push({a,b,bottom:cursor,top:lo});cursor=Math.max(cursor,hi)}if(cursor<w.height)parts.push({a,b,bottom:cursor,top:w.height})}return parts
}
function section(b:Builder,p:Project,s:DocumentationSettings,axis:'x'|'y') {
  const ext=projectExtent(p),cut=axis==='x'?s.sectionY??(ext.minY+ext.maxY)/2:s.sectionX??(ext.minX+ext.maxX)/2,lo=axis==='x'?ext.minX:ext.minY,hi=axis==='x'?ext.maxX:ext.maxY;let maxH=0,hits=0
  for(const w of p.walls.filter(validWall)){for(const part of solidWallParts(w,p.openings)){const interval=sectionInterval(wallPolygon(w,part.a,part.b),axis,cut);if(!interval)continue;hits++;maxH=Math.max(maxH,part.top);b.rect(interval[0],-part.top,interval[1]-interval[0],part.top-part.bottom,'CORTE',black,'#bac5bf',.35)}}
  if(!hits)b.warnings.push('O plano de corte não intercepta paredes. Ajuste a posição.')
  b.line(P(lo,0),P(hi,0),'NIVEL',black,.35);if(s.showDimensions&&maxH>0)b.dim(P(hi,0),P(hi,-maxH),6*s.scale/1000,s.scale);b.text(P((lo+hi)/2,4*s.scale/1000),`Nível 0,00 · corte em ${axis==='x'?'Y':'X'} = ${format(cut)} m`,'NIVEL',2.5)
  b.warnings.push('Corte geométrico das paredes e vãos interceptados. Não inclui fundações, lajes, cobertura ou elementos não modelados; não é uma seção executiva completa.')
}
function elevation(b:Builder,p:Project,s:DocumentationSettings,interior:boolean){
  const axis=s.direction==='north'||s.direction==='south'?'x':'y',cross=axis==='x'?'y':'x',reverse=s.direction==='north'||s.direction==='east';const projectX=(v:Point)=>v[axis]*(reverse?-1:1)
  const walls=p.walls.filter(validWall);if(interior){const w=walls.find(x=>x.id===s.wallId)??walls[0];if(!w){b.warnings.push('Nenhuma parede disponível.');return}const L=length(w);b.rect(0,-w.height,L,w.height,'ELEVACAO',black,w.faceMaterials?.front?.color??w.color,.35);for(const o of p.openings.filter(o=>o.wallId===w.id&&validOpening(o))){const [a,z]=openingInterval(w,o);b.rect(a*L,-Math.min(w.height,o.sillHeight+o.height),(z-a)*L,Math.max(0,Math.min(w.height,o.sillHeight+o.height)-Math.max(0,o.sillHeight)),'VAOS','#365b70','#ffffff')}
    if(s.showDimensions){b.dim(P(0,0),P(L,0),5*s.scale/1000,s.scale);b.dim(P(L,0),P(L,-w.height),5*s.scale/1000,s.scale)}b.text(P(L/2,-w.height-4*s.scale/1000),w.name);b.warnings.push('Elevação da face frontal da parede selecionada. Não representa todos os objetos posicionados diante dela.');return}
  // Painter approximation, back-to-front by average wall depth, not full hidden-line removal.
  walls.sort((a,z)=>((a.start[cross]+a.end[cross])-(z.start[cross]+z.end[cross]))*(s.direction==='south'||s.direction==='east'?1:-1))
  let lo=Infinity,hi=-Infinity,maxH=0
  for(const w of walls){const xs=wallPolygon(w).map(projectX),a=Math.min(...xs),z=Math.max(...xs);if(z-a<.0001)continue;lo=Math.min(lo,a);hi=Math.max(hi,z);maxH=Math.max(maxH,w.height);b.rect(a,-w.height,z-a,w.height,'FACHADA',black,w.color,.25);if(Math.abs(projectX(w.end)-projectX(w.start))<length(w)*.05)continue;for(const o of p.openings.filter(o=>o.wallId===w.id&&validOpening(o))){const [t,u]=openingInterval(w,o),x1=projectX(mix(w.start,w.end,t)),x2=projectX(mix(w.start,w.end,u)),top=Math.min(w.height,o.sillHeight+o.height);b.rect(Math.min(x1,x2),-top,Math.abs(x2-x1),Math.max(0,top-Math.max(0,o.sillHeight)),'VAOS','#365b70',o.kind==='window'?'#dce9ef':'#fafafa')}}
  if(Number.isFinite(lo)){b.line(P(lo,0),P(hi,0),'NIVEL',black,.3);if(s.showDimensions){b.dim(P(lo,0),P(hi,0),5*s.scale/1000,s.scale);b.dim(P(hi,0),P(hi,-maxH),5*s.scale/1000,s.scale)}}
  b.warnings.push('Projeção ortográfica esquemática das paredes com ordenação aproximada por profundidade; revise sobreposições, faces ocultas e elementos ausentes.')
}
function joinery(b:Builder,p:Project,s:DocumentationSettings){const items=p.furniture.filter(f=>f.customProperties?.planned===true||f.category==='Planejados'),f=items.find(f=>f.id===s.furnitureId)??items[0];if(!f){b.warnings.push('Nenhum móvel planejado cadastrado.');return}const w=f.width,h=f.height,d=f.depth,spacing=10*s.scale/1000,doors=Math.max(0,Math.min(30,Math.floor(finite(Number(f.customProperties?.doors))))),shelves=Math.max(0,Math.min(20,Math.floor(finite(Number(f.customProperties?.shelves))))),dividers=Math.max(0,Math.min(20,Math.floor(finite(Number(f.customProperties?.dividers)))));const parts=readParts(f.customProperties?.freeParts);
if(parts!==undefined){
 const x=w+spacing,y=h+spacing,inside=x+d+spacing;
 b.rect(0,0,w,h,'MARCENARIA',gray);b.rect(x,0,d,h,'MARCENARIA',gray);b.rect(0,y,w,d,'MARCENARIA',gray);b.rect(inside,0,w,h,'MARCENARIA',gray);
 const sorted=[...parts].sort((a,c)=>a.z-c.z);
 for(const part of sorted){const xx=w/2+part.x-part.width/2, yy=h-part.y-part.height/2, zz=d/2+part.z-part.depth/2, front=part.kind==='door'||part.kind==='drawer';b.rect(xx,yy,part.width,part.height,front?'FRENTES':'PECAS',black,front?'#d9cec0':undefined,.18);b.rect(x+zz,yy,part.depth,part.height,'PECAS',gray,undefined,.18);b.rect(xx,y+zz,part.width,part.depth,'PECAS',gray,undefined,.18);if(!front)b.rect(inside+xx,yy,part.width,part.height,'PECAS',black,undefined,.18);}
 b.text(P(w/2,-4*s.scale/1000),'Frontal');b.text(P(x+d/2,-4*s.scale/1000),'Lateral');b.text(P(w/2,y-3*s.scale/1000),'Superior');b.text(P(inside+w/2,-4*s.scale/1000),'Interna');
 b.dim(P(0,h),P(w,h),4*s.scale/1000,s.scale);b.dim(P(w,0),P(w,h),-4*s.scale/1000,s.scale);
 b.text(P(0,y+d+7*s.scale/1000),f.name+' · '+parts.length+' peças livres','TEXTOS',2.5,black,'start');
 b.warnings.push('Projeções das peças cadastradas, sem remoção exata de linhas ocultas, usinagem ou verificação de fabricação.');return;
}
b.rect(0,0,w,h,'MARCENARIA',black,'#f2f0eb');for(let i=1;i<doors;i++)b.line(P(i*w/doors,0),P(i*w/doors,h),'PORTAS',black,.2);b.text(P(w/2,-4*s.scale/1000),'Frontal esquemática');const x=w+spacing;b.rect(x,0,d,h,'MARCENARIA',black,'#f2f0eb');b.text(P(x+d/2,-4*s.scale/1000),'Lateral');const y=h+spacing;b.rect(0,y,w,d,'MARCENARIA',black,'#f2f0eb');b.text(P(w/2,y-3*s.scale/1000),'Superior');b.rect(x+d+spacing,0,w,h,'MARCENARIA',black);for(let i=1;i<=shelves;i++)b.line(P(x+d+spacing,i*h/(shelves+1)),P(x+d+spacing+w,i*h/(shelves+1)),'PRATELEIRAS',gray,.18);for(let i=1;i<=dividers;i++)b.line(P(x+d+spacing+i*w/(dividers+1),0),P(x+d+spacing+i*w/(dividers+1),h),'DIVISORES',gray,.18);b.text(P(x+d+spacing+w/2,-4*s.scale/1000),'Interna esquemática');b.dim(P(0,h),P(w,h),4*s.scale/1000,s.scale);b.dim(P(w,0),P(w,h),-4*s.scale/1000,s.scale);b.dim(P(x,h),P(x+d,h),4*s.scale/1000,s.scale);b.text(P(0,y+d+7*s.scale/1000),`${f.name} · ${f.material} · ${doors} porta(s) · ${finite(Number(f.customProperties?.drawers))} gaveta(s)`,'TEXTOS',2.5,black,'start');b.warnings.push('Detalhamento dimensional conceitual, sem ferragens, folgas de montagem, plano de corte, encaixes ou geometria especial em L/U. Não utilizar diretamente para fabricação.')}
export function buildDrawing(p:Project,s:DocumentationSettings,kind:DocumentKind):Drawing {const b=new Builder();if(kind==='site'){
 const id=groundFloorId(p),ground=filterProject({...p,...floorContent(p,id)},s);const gap=s.scale/1000;
 for(const a of p.areas??[]){for(const e of shapeEdges(a))b.line(e.a,e.b,'TERRENO','#527653',.3,true);if(s.showDimensions&&a.showDimensions){for(const e of shapeEdges(a))b.dim(e.a,e.b,-5*gap,s.scale);}const m=areaMetrics(p,a);b.text(P(a.x+a.width/2,a.y-9*gap),`${a.name} · ${format(m.total)} m²`,'TERRENO',2.8,'#365d43');}
 for(const r of ground.rooms)for(const q of shapePieces(r))b.rect(q.x,q.y,q.width,q.length,'OCUPACAO','#849288','#e1e7de',.1);
 for(const w of ground.walls.filter(validWall))b.path(wallPolygon(w),'PAREDES',black,.25,true,'#becac2');
 b.warnings.push('Implantação esquemática do térreo: limites cadastrados pelo usuário; não inclui levantamento topográfico, norte geográfico ou validação urbanística.');if(!(p.areas??[]).length)b.warnings.push('Cadastre uma Área / Terreno no editor.');return {shapes:b.shapes,warnings:b.warnings};
 }if(kind==='section-x' ||kind==='section-y')section(b,p,s,kind==='section-x'?'x':'y');else if(kind==='facade'||kind==='interior')elevation(b,p,s,kind==='interior');else if(kind==='joinery')joinery(b,p,s);else plan(b,p,s,kind);const v=vertical(p);if(p.vertical){if(kind==='section-x'||kind==='section-y'){const axis=kind==='section-x'?'x':'y',ext=buildingExtent(p),cut=axis==='x'?s.sectionY??(ext.minY+ext.maxY)/2:s.sectionX??(ext.minX+ext.maxX)/2;b.shapes=[];b.warnings=[];for(const l of v.levels){const c=filterProject({...p,...floorContent(p,l.id)},s);for(const w of c.walls.filter(validWall))for(const part of solidWallParts(w,c.openings)){const i=sectionInterval(wallPolygon(w,part.a,part.b),axis,cut);if(i)b.rect(i[0],-l.elevation-part.top,i[1]-i[0],part.top-part.bottom,'CORTE',black,'#bac5bf',.35);}for(const slab of v.slabs.filter(t=>t.floorId===l.id))for(const r of shapePieces(slab,openingsFor(v,l.id))){const i=sectionInterval(rectPoints(r.x,r.y,r.width,r.length),axis,cut);if(i)b.rect(i[0],-l.elevation,i[1]-i[0],slab.thickness,'LAJES',black,'#aab7b0',.35);}for(const stair of v.stairs.filter(t=>t.from===l.id))for(const step of stairSteps(v,stair)){const i=sectionInterval(stepOutline(stair,step),axis,cut);if(i)b.rect(i[0],-l.elevation-step.top,i[1]-i[0],stair.kind==='floating'||stair.kind==='spiral'?.08:step.top,'ESCADAS',black,'#c9c0af',.2);}const e=projectExtent({...p,...c,vertical:{...v,activeId:l.id}});const lo=axis==='x'?e.minX:e.minY,hi=axis==='x'?e.maxX:e.maxY;b.line(P(lo,-l.elevation),P(hi,-l.elevation),'NIVEL',gray,.2,true);b.text(P(hi+5*s.scale/1000,-l.elevation),`${l.name} ${format(l.elevation)} m`,'NIVEL',2.5,black,'start');}b.warnings.push('Corte geométrico de todos os pavimentos, com lajes e escadas esquemáticas; não inclui fundações, cobertura nem verificação estrutural.');}else if(kind==='facade'){
 b.shapes=[];b.warnings=[];const axis=s.direction==='north'||s.direction==='south'?'x':'y',reverse=s.direction==='north'||s.direction==='east';for(const l of v.levels){const c=filterProject({...p,...floorContent(p,l.id)},s),tmp=new Builder();elevation(tmp,c,{...s,showDimensions:false},false);for(const shape of tmp.shapes){b.shapes.push(shape.type==='path'?{...shape,points:shape.points.map(q=>P(q.x,q.y-l.elevation))}:{...shape,at:P(shape.at.x,shape.at.y-l.elevation)});}for(const slab of v.slabs.filter(t=>t.floorId===l.id)){const a=(axis==='x'?slab.x:slab.y),w=axis==='x'?slab.width:slab.length;b.rect(reverse?-a-w:a,-l.elevation,w,slab.thickness,'LAJES',gray,'#b8c0ba',.2);}const e=projectExtent({...c,vertical:{...v,activeId:l.id}}),edge=reverse?-(axis==='x'?e.minX:e.minY):(axis==='x'?e.maxX:e.maxY);b.text(P(edge+5*s.scale/1000,-l.elevation),`${l.name} ${format(l.elevation)} m`,'NIVEL',2.5,black,'start');}b.warnings.push('Fachadas esquemáticas de todos os pavimentos; sem remoção exata de linhas ocultas nem cobertura. Escadas internas não são exibidas.');
 }else if(!['interior','joinery'].includes(kind)){for(const slab of v.slabs.filter(t=>t.floorId===v.activeId))for(const e of shapeEdges(slab))b.path([e.a,e.b],'LAJES',gray,.2,false,undefined,true);for(const r of openingsFor(v,v.activeId)){b.path(rectPoints(r.x,r.y,r.width,r.length),'VAZIOS',gray,.2,true,undefined,true);b.text(shapeLabel(r),'VAZIO','VAZIOS');}for(const stair of v.stairs.filter(t=>t.from===v.activeId)){for(const step of stairSteps(v,stair))b.path(stepOutline(stair,step),'ESCADAS',black,.18,true,'#e4e8df');b.text(P(stair.x,stair.y-4*s.scale/1000),'ESCADA · SOBE','ESCADAS');}b.warnings.push('Vista do pavimento ativo; escadas e vãos esquemáticos.');}}if(!b.shapes.length)b.warnings.push('Nenhuma geometria disponível para esta vista.');return {shapes:b.shapes,warnings:[...new Set(b.warnings)]}}
