import type { PlannedFurnitureConfig, PlannedPart } from '../../../types'
import { cabinetInterior, defaultShelves } from './interiorLayout'

/** Rectangular cabinet template; all part positions relative to the cabinet origin. */
export function cabinetParts(c: PlannedFurnitureConfig): PlannedPart[] {
  const g=cabinetInterior(c), {t,plinth,h,innerW,drawers,doors,drawerH,upperH,bays,width:bayW}=g
  const d=c.depth-(doors||drawers?t:0), back=Math.min(.006,t), z=(d-c.depth)/2, innerD=d-back
  const parts: PlannedPart[]=[]
  const add=(id:string,name:string,kind:PlannedPart['kind'],width:number,height:number,depth:number,x:number,y:number,z:number)=>{
    if([width,height,depth].every(n=>Number.isFinite(n)&&n>0))parts.push({id,name,kind,width,height,depth,x,y,z})
  }
  add('side-l','Lateral esquerda','panel',t,h,d,-(c.width-t)/2,plinth+h/2,z)
  add('side-r','Lateral direita','panel',t,h,d,(c.width-t)/2,plinth+h/2,z)
  add('base','Base','panel',innerW,t,d,0,plinth+t/2,z)
  add('top','Tampo','panel',innerW,t,d,0,plinth+h-t/2,z)
  add('back','Fundo','panel',innerW,h-2*t,back,0,plinth+h/2,-c.depth/2+back/2)
  if(plinth>0) add('plinth','Rodapé frontal','panel',c.width-.04,plinth,t,0,plinth/2,c.depth/2-.055)
  if(doors&&drawers) add('drawer-top','Separador horizontal','panel',innerW,t,innerD,0,plinth+drawerH+t/2,z+back/2)
  const lower=plinth+g.bottom, upper=plinth+g.top
  if(upper>lower&&upperH>2*t){
    for(let i=0;i<bays-1;i++) add('div-'+i,'Divisória '+(i+1),'divider',t,upper-lower,innerD,-innerW/2+bayW*(i+1)+t*(i+.5),(upper+lower)/2,z+back/2)
    for(const s of c.interiorShelves??defaultShelves(c))if(s.bay>=0&&s.bay<bays&&s.height>=t/2&&s.height<=upper-lower-t/2)
      add('shelf-'+s.id,'Prateleira '+(parts.length+1),'shelf',bayW,t,innerD-.005,-innerW/2+bayW/2+s.bay*(bayW+t),lower+s.height,z+back/2-.0025)
  }
  const gap=.002
  const doorW=(c.width-gap*(doors+1))/Math.max(1,doors)
  for(let i=0;i<doors;i++) add('door-'+i,'Porta '+(i+1),'door',doorW,upperH-2*gap,t,-c.width/2+gap+doorW/2+i*(doorW+gap),plinth+drawerH+upperH/2,c.depth/2-t/2)
  const drawH=(drawerH-gap*(drawers+1))/Math.max(1,drawers)
  for(let i=0;i<drawers;i++)add('draw-'+i,'Frente de gaveta '+(i+1),'drawer',c.width-2*gap,drawH,t,0,plinth+gap+drawH/2+i*(drawH+gap),c.depth/2-t/2)
  return parts
}
