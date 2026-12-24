import type { PlannedPart, PlannedFurnitureConfig } from '../../../types'
export function readParts(raw: unknown): PlannedPart[] | undefined {
 if(typeof raw!=='string')return undefined
 try {const a=JSON.parse(raw);if(!Array.isArray(a))return undefined;const ids=new Set<string>();return a.slice(0,500).filter((p):p is PlannedPart=>p&&typeof p.id==='string'&&typeof p.name==='string'&&['panel','shelf','divider','door','drawer'].includes(p.kind)&&[p.x,p.y,p.z,p.width,p.height,p.depth].every(Number.isFinite)&&p.width>0&&p.height>0&&p.depth>0&&!ids.has(p.id)&&!!ids.add(p.id))}catch{return undefined}
}
export function partIssues(c: PlannedFurnitureConfig): string[] {
 return (c.freeParts??[]).flatMap(p=>[p.x,p.y,p.z,p.width,p.height,p.depth].every(Number.isFinite)&&p.width>0&&p.height>0&&p.depth>0&&Math.abs(p.x)+p.width/2<=c.width/2+1e-6&&p.y-p.height/2>=-1e-6&&p.y+p.height/2<=c.height+1e-6&&Math.abs(p.z)+p.depth/2<=c.depth/2+1e-6?[]:[`${p.name}: peça fora dos limites do móvel ou medida inválida.`])
}
export function newPart(c: PlannedFurnitureConfig,kind: PlannedPart['kind']): PlannedPart {
 const t=Math.min(c.panelThickness,c.width/4,c.height/4,c.depth/4),front=kind==='door'||kind==='drawer',vertical=kind==='divider';
 return {id:crypto.randomUUID(),name:({panel:'Chapa',shelf:'Prateleira',divider:'Divisória',door:'Porta',drawer:'Frente de gaveta'})[kind],kind,x:0,y:c.height/2,z:front?(c.depth-t)/2:0,width:vertical?t:c.width-2*t,height:vertical?c.height-2*t:front?Math.min(c.height-.004,kind==='drawer'?.2:c.height-.004):t,depth:front?t:c.depth-2*t}
}

/** Solid overlap ignores touching surfaces. Designed joints still need human review. */
export function overlappingParts(parts: PlannedPart[]): [PlannedPart,PlannedPart][] {
 const pairs:[PlannedPart,PlannedPart][]=[]
 for(let i=0;i<parts.length;i++)for(let j=0;j<i;j++){
  const a=parts[i],b=parts[j]
  if((a.width+b.width)/2-Math.abs(a.x-b.x)>.0005&&(a.height+b.height)/2-Math.abs(a.y-b.y)>.0005&&(a.depth+b.depth)/2-Math.abs(a.z-b.z)>.0005)pairs.push([a,b])
 }
 return pairs
}
