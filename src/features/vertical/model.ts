import type { Project, Point } from '../../types';

export type FloorContent = Pick<Project, 'walls'|'rooms'|'furniture'|'openings'|'measurements'|'electricalPoints'|'electricalCircuits'|'electricalPaths'|'layers'|'activeLayerId'|'documentation'>;
export type FloorLevel = { id:string; name:string; elevation:number; height:number; content?:FloorContent };
export type Rectangle = {x:number;y:number;width:number;length:number};
export type Slab = Rectangle & {cutouts?: import("../geometry/roomShape").Cutout[];id:string; floorId:string; thickness:number; color:string};
export type StairKind = 'straight'|'landing'|'l'|'u'|'spiral'|'floating';
export type Stair = {id:string;from:string;to:string;x:number;y:number;rotation:0|90|180|270;kind:StairKind;width:number;tread:number;risers:number;color:string;opening:boolean};
export type VerticalPlacement = {kind:'slab';value:Slab}|{kind:'stair';value:Stair};
export type VerticalModel = {activeId:string;levels:FloorLevel[];slabs:Slab[];stairs:Stair[]};
export const baseId='ground';
export function vertical(p:Project):VerticalModel {return p.vertical??{activeId:baseId,levels:[{id:baseId,name:'Térreo',elevation:0,height:2.8}],slabs:[],stairs:[]};}
export function capture(p:Project):FloorContent {return {walls:p.walls,rooms:p.rooms,furniture:p.furniture??[],openings:p.openings??[],measurements:p.measurements??[],electricalPoints:p.electricalPoints??[],electricalCircuits:p.electricalCircuits??[],electricalPaths:p.electricalPaths??[],layers:p.layers,activeLayerId:p.activeLayerId,documentation:p.documentation};}
export function emptyContent(p:Project):FloorContent {return {...capture(p),walls:[],rooms:[],furniture:[],openings:[],measurements:[],electricalPoints:[],electricalCircuits:[],electricalPaths:[],documentation:undefined};}
export function duplicateContent(p:Project,id:string):FloorContent {
 const c=structuredClone(capture(p));const ids=new Map<string,string>();const remap=(old:string)=>{if(!ids.has(old))ids.set(old,`${id}-${ids.size+1}`);return ids.get(old)!;};const link=(old:string|null|undefined)=>old==null?old:remap(old);
 for(const w of c.walls)w.id=remap(w.id);for(const r of c.rooms)r.id=remap(r.id);
 for(const f of c.furniture){f.id=remap(f.id);f.roomId=link(f.roomId)??null;f.parentId=link(f.parentId);}
 for(const o of c.openings){o.id=remap(o.id);o.wallId=remap(o.wallId);}
 for(const m of c.measurements)m.id=remap(m.id);
 for(const e of c.electricalPoints){e.id=remap(e.id);e.wallId=remap(e.wallId);e.roomId=link(e.roomId)??null;e.circuitId=link(e.circuitId)??null;e.linkedLightIds=(e.linkedLightIds??[]).map(remap);}
 for(const circuit of c.electricalCircuits){circuit.id=remap(circuit.id);circuit.panelId=link(circuit.panelId)??null;}
 for(const path of c.electricalPaths){path.id=remap(path.id);path.circuitId=link(path.circuitId)??null;}
 if(c.documentation){c.documentation.phases=Object.fromEntries(Object.entries(c.documentation.phases??{}).map(([key,val])=>[remap(key),val]));if(c.documentation.wallId)c.documentation.wallId=remap(c.documentation.wallId);if(c.documentation.furnitureId)c.documentation.furnitureId=remap(c.documentation.furnitureId);c.documentation.hydraulic=(c.documentation.hydraulic??[]).map(m=>({...m,id:remap(m.id)}));}
 return c;
}
export function floorContent(p:Project,id:string):FloorContent {const v=vertical(p);return id===v.activeId?capture(p):v.levels.find(l=>l.id===id)?.content??emptyContent(p);}
export function switchFloor(p:Project,id:string):Project {const v=vertical(p);if(id===v.activeId||!v.levels.some(l=>l.id===id))return p;const content=floorContent(p,id);return {...p,...content,vertical:{...v,activeId:id,levels:v.levels.map(l=>l.id===v.activeId?{...l,content:capture(p)}:l.id===id?{...l,content:undefined}:l)}};}
export function addFloor(p:Project,id:string,name:string,elevation:number,height:number,duplicate=false):Project {const v=vertical(p);if(!name.trim()||!Number.isFinite(elevation)||!Number.isFinite(height)||height<.5||v.levels.some(l=>l.id===id||Math.abs(l.elevation-elevation)<.01))throw Error('Nome, altura ou elevação inválidos / nível duplicado.');return switchFloor({...p,vertical:{...v,levels:[...v.levels,{id,name:name.trim(),elevation,height,content:duplicate?duplicateContent(p,id):emptyContent(p)}].sort((a,b)=>a.elevation-b.elevation)}},id);}
export function removeFloor(p:Project,id:string):Project {const v=vertical(p);if(v.levels.length<=1||!v.levels.some(l=>l.id===id))return p;const next=id===v.activeId?switchFloor(p,v.levels.find(l=>l.id!==id)!.id):p;const n=vertical(next);return {...next,vertical:{...n,levels:n.levels.filter(l=>l.id!==id),slabs:n.slabs.filter(s=>s.floorId!==id),stairs:n.stairs.filter(s=>s.from!==id&&s.to!==id)}};}
export function updateFloor(p:Project,id:string,patch:Pick<FloorLevel,'name'|'elevation'|'height'>):Project {const v=vertical(p);if(!v.levels.some(l=>l.id===id)||!patch.name.trim()||!Number.isFinite(patch.elevation)||!Number.isFinite(patch.height)||patch.height<.5||v.levels.some(l=>l.id!==id&&Math.abs(l.elevation-patch.elevation)<.01))throw Error('Dados de pavimento inválidos.');const levels=v.levels.map(l=>l.id===id?{...l,...patch}:l).sort((a,b)=>a.elevation-b.elevation);if(v.stairs.some(s=>levels.find(l=>l.id===s.to)!.elevation<=levels.find(l=>l.id===s.from)!.elevation))throw Error('A alteração inverteria uma escada existente.');return {...p,vertical:{...v,levels}};}
export function stairRise(v:VerticalModel,s:Stair){const from=v.levels.find(l=>l.id===s.from),to=v.levels.find(l=>l.id===s.to);return from&&to?to.elevation-from.elevation:0;}
export type Step = Rectangle & {top:number; angle?:number; radius?:number};
// Rectangular step geometry in stair-local metres; spiral steps are schematic rectangular treads.
export function stairSteps(v:VerticalModel,s:Stair):Step[]{const rise=stairRise(v,s);const n=s.risers-1;if(![rise,n,s.width,s.tread,s.x,s.y].every(Number.isFinite)||rise<=0||n<1||n>100||!Number.isInteger(n)||s.width<=0||s.tread<=0)return [];const h=rise/s.risers,w=s.width,d=s.tread,steps:Step[]=[];const a=Math.floor(n/2);for(let i=0;i<n;i++){const top=(i+1)*h;if(s.kind==='spiral'){const angle=i*Math.PI/6;steps.push({x:0,y:0,width:w,length:d,top,angle,radius:w/2+.12});}else if((s.kind==='l'||s.kind==='u'||s.kind==='landing')&&i>=a){const j=i-a; if(s.kind==='l')steps.push({x:w+j*d,y:a*d,width:d,length:w,top});else if(s.kind==='u')steps.push({x:w+.12,y:(a-1-j)*d,width:w,length:d,top});else steps.push({x:0,y:a*d+w+j*d,width:w,length:d,top});}else steps.push({x:0,y:i*d,width:w,length:d,top});}if(s.kind==='l'||s.kind==='u'||s.kind==='landing'){steps.push({x:0,y:a*d,width:s.kind==='u'?2*w+.12:w,length:w,top:a*h});}return steps;}
export function localPoint(s:Stair,x:number,y:number):Point {const a=s.rotation*Math.PI/180;return {x:s.x+x*Math.cos(a)-y*Math.sin(a),y:s.y+x*Math.sin(a)+y*Math.cos(a)};}
export function stepOutline(s:Stair,t:Step):Point[]{if(t.angle!==undefined){const a=t.angle,r=t.radius??0;return [[-t.width/2,-t.length/2],[t.width/2,-t.length/2],[t.width/2,t.length/2],[-t.width/2,t.length/2]].map(([x,y])=>localPoint(s,(r+x)*Math.cos(a)-y*Math.sin(a),(r+x)*Math.sin(a)+y*Math.cos(a)));}return [[t.x,t.y],[t.x+t.width,t.y],[t.x+t.width,t.y+t.length],[t.x,t.y+t.length]].map(([x,y])=>localPoint(s,x,y));}
export function stairOpening(v:VerticalModel,s:Stair):Rectangle|null {const points=stairSteps(v,s).flatMap(t=>stepOutline(s,t));if(!points.length)return null;const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y));return {x:x-.05,y:y-.05,width:Math.max(...points.map(p=>p.x))-x+.1,length:Math.max(...points.map(p=>p.y))-y+.1};}
const NO_HOLES:Rectangle[]=[];
export function openingsFor(v:VerticalModel,id:string):Rectangle[]{if(!v.stairs.some(s=>s.to===id&&s.opening))return NO_HOLES;return v.stairs.filter(s=>s.to===id&&s.opening).flatMap(s=>{const r=stairOpening(v,s);return r?[r]:[];});}
// Subtract axis-aligned holes; disjoint pieces, works with overlapping and partial holes.
export function subtractHoles(rect:Rectangle,holes:Rectangle[]):Rectangle[]{let pieces=[rect];for(const h of holes){pieces=pieces.flatMap(r=>{const x=Math.max(r.x,h.x),y=Math.max(r.y,h.y),z=Math.min(r.x+r.width,h.x+h.width),w=Math.min(r.y+r.length,h.y+h.length);if(z-x<1e-8||w-y<1e-8)return [r];return [{x:r.x,y:r.y,width:r.width,length:y-r.y},{x:r.x,y:w,width:r.width,length:r.y+r.length-w},{x:r.x,y,width:x-r.x,length:w-y},{x:z,y,width:r.x+r.width-z,length:w-y}].filter(a=>a.width>1e-8&&a.length>1e-8);});}return pieces;}
export function putSlab(p:Project,s:Slab):Project {const v=vertical(p);if(!v.levels.some(l=>l.id===s.floorId)||![s.x,s.y,s.width,s.length,s.thickness].every(Number.isFinite)||s.width<=0||s.length<=0||s.thickness<=0)throw Error('Laje inválida.');return {...p,vertical:{...v,slabs:[...v.slabs.filter(t=>t.id!==s.id),s]}};}
export function putStair(p:Project,s:Stair):Project {const v=vertical(p);if(!['straight','landing','l','u','spiral','floating'].includes(s.kind)||![0,90,180,270].includes(s.rotation)||!v.levels.some(l=>l.id===s.from)||!v.levels.some(l=>l.id===s.to)||stairRise(v,s)<=0||![s.x,s.y,s.width,s.tread,s.risers].every(Number.isFinite)||s.width<=0||s.tread<=0||!Number.isInteger(s.risers)||s.risers<3||s.risers>100)throw Error('Escada inválida: confira níveis e dimensões.');return {...p,vertical:{...v,stairs:[...v.stairs.filter(t=>t.id!==s.id),s]}};}

/** Validate optional vertical payload before accepting a JSON backup. */
export function validateVerticalBackup(p:Project):void {
 const v=p.vertical;if(!v)return;
 if(!Array.isArray(v.levels)||!v.levels.length||!Array.isArray(v.slabs)||!Array.isArray(v.stairs))throw Error('Estrutura de pavimentos inválida.');
 const ids=new Set(v.levels.map(l=>l.id));if(ids.size!==v.levels.length||!ids.has(v.activeId))throw Error('Identificadores de pavimentos inválidos.');
 for(const l of v.levels){if(typeof l.id!=='string'||typeof l.name!=='string'||!l.name.trim()||!Number.isFinite(l.elevation)||!Number.isFinite(l.height)||l.height<.5||v.levels.some(t=>t.id!==l.id&&Math.abs(t.elevation-l.elevation)<.01))throw Error('Nível de pavimento inválido.');if(l.id!==v.activeId&&(!l.content||!['walls','rooms','furniture','openings','measurements','electricalPoints','electricalCircuits','electricalPaths'].every(k=>Array.isArray(l.content?.[k as keyof FloorContent]))))throw Error('Conteúdo de pavimento incompleto.');}
 for(const s of v.slabs)putSlab(p,s);for(const s of v.stairs)putStair(p,s);
}
