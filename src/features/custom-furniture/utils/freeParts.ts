import type { PlannedPart, PlannedFurnitureConfig } from '../../../types'
export function readParts(raw: unknown): PlannedPart[] | undefined {
 if(typeof raw!=='string')return undefined
 try {const a=JSON.parse(raw);if(!Array.isArray(a))return undefined;return a.slice(0,500).filter((p):p is PlannedPart=>p&&typeof p.id==='string'&&typeof p.name==='string'&&['panel','shelf','divider','door','drawer'].includes(p.kind)&&[p.x,p.y,p.z,p.width,p.height,p.depth].every(Number.isFinite)&&p.width>0&&p.height>0&&p.depth>0)}catch{return undefined}
}
export function partIssues(c: PlannedFurnitureConfig): string[] {
 return (c.freeParts??[]).flatMap(p=>[p.x,p.y,p.z,p.width,p.height,p.depth].every(Number.isFinite)&&p.width>0&&p.height>0&&p.depth>0&&Math.abs(p.x)+p.width/2<=c.width/2+1e-6&&p.y-p.height/2>=-1e-6&&p.y+p.height/2<=c.height+1e-6&&Math.abs(p.z)+p.depth/2<=c.depth/2+1e-6?[]:[`${p.name}: peça fora dos limites do móvel ou medida inválida.`])
}
export function newPart(c: PlannedFurnitureConfig,kind: PlannedPart['kind']): PlannedPart {
 const t=Math.min(c.panelThickness,c.width/4,c.height/4,c.depth/4),front=kind==='door'||kind==='drawer',vertical=kind==='divider';
 return {id:crypto.randomUUID(),name:({panel:'Chapa',shelf:'Prateleira',divider:'Divisória',door:'Porta',drawer:'Frente de gaveta'})[kind],kind,x:0,y:c.height/2,z:front?(c.depth-t)/2:0,width:vertical?t:c.width-2*t,height:vertical?c.height-2*t:front?Math.min(c.height-.004,kind==='drawer'?.2:c.height-.004):t,depth:front?t:c.depth-2*t}
}

export function layoutPositions(c: PlannedFurnitureConfig) {
 const l=c.placementLayout; if(!l)return [{x:0,y:0,rotation:0}];
 const count=(n:number)=>Math.max(0,Math.min(20,Math.round(n)||0)); const main=Math.max(1,count(l.main));
 const result=Array.from({length:main},(_,i)=>({x:i*c.width,y:0,rotation:0}));
 for(const side of [-1,1]) {if(l.shape==='I'||(l.shape==='L'&&side===1))continue; const n=count(side===-1?l.left:l.right);for(let i=0;i<n;i++)result.push({x:side===-1?(-c.width+c.depth)/2:(main-1)*c.width+(c.width-c.depth)/2,y:c.depth/2+c.width*(i+.5),rotation:side===-1?90:270});}
 return result;
}
