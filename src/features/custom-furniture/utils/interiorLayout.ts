import type { PlannedFurnitureConfig, PlannedShelf } from '../../../types'
export function cabinetInterior(c: PlannedFurnitureConfig) {
 const t=Math.max(.006,Math.min(c.panelThickness,Math.min(c.width,c.depth,c.height)/5))
 const plinth=/base-cabinet|base-drawers|base-pantry|base-sink|corner-cabinet|island|tall-unit|wardrobe/.test(c.definitionId)?Math.min(.1,c.height*.15):0
 const h=c.height-plinth, innerW=c.width-2*t
 const doors=Math.min(Math.max(0,Math.round(c.doors)),Math.max(1,Math.floor(innerW/.12)))
 const drawers=Math.min(Math.max(0,Math.round(c.drawers)),Math.max(1,Math.floor(c.height/.12)))
 const drawerH=drawers?(doors?h*.35:h):0, upperH=h-drawerH
 const dividers=Math.min(Math.max(Math.round(c.dividers),Math.round(c.modules)-1,0),20,Math.max(0,Math.floor(innerW/.08)-1))
 const bays=dividers+1, width=(innerW-dividers*t)/bays, bottom=drawerH+t, top=h-t
 return {t,plinth,h,innerW,doors,drawers,drawerH,upperH,dividers,bays,width,bottom,top}
}
export function defaultShelves(c: PlannedFurnitureConfig): PlannedShelf[] {
 const g=cabinetInterior(c), count=Math.max(0,Math.min(20,Math.round(c.shelves),Math.floor((g.top-g.bottom)/g.t/2)))
 return Array.from({length:g.bays},(_,bay)=>Array.from({length:count},(_,i)=>({id:`s-${bay}-${i}`,bay,height:(g.top-g.bottom)*(i+1)/(count+1)}))).flat()
}
export function readShelves(raw: unknown): PlannedShelf[] | undefined {
 if(typeof raw!=='string')return undefined
 try {const a:unknown=JSON.parse(raw); if(!Array.isArray(a))return undefined; const ids=new Set<string>(); return a.slice(0,420).filter((p):p is PlannedShelf=>{if(!p||typeof p.id!=='string'||ids.has(p.id)||!Number.isInteger(p.bay)||p.bay<0||!Number.isFinite(p.height)||p.height<0)return false;ids.add(p.id);return true})}catch{return undefined}
}
export function shelfIssues(c: PlannedFurnitureConfig): string[] {
 if(!c.interiorShelves)return []
 const g=cabinetInterior(c), errors:string[]=[]
 for(const p of c.interiorShelves){if(p.bay<0||p.bay>=g.bays||p.height<g.t/2||p.height>g.top-g.bottom-g.t/2)errors.push(`Prateleira ${p.id}: fora do vão interno.`)}
 for(let i=0;i<c.interiorShelves.length;i++)for(let j=0;j<i;j++){const a=c.interiorShelves[i],b=c.interiorShelves[j];if(a.bay===b.bay&&Math.abs(a.height-b.height)<g.t-1e-8)errors.push(`Prateleiras ${a.id} e ${b.id}: sobreposição.`)}
 return errors
}
