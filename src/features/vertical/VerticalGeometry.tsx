import { shapePieces } from "../geometry/roomShape";
import type { VerticalModel } from './model';
import { openingsFor, stairSteps, stepOutline } from './model';
export function VerticalGeometry({model,floorId}:{model:VerticalModel;floorId:string}) {
 const holes=openingsFor(model,floorId);
 return <>{model.slabs.filter(s=>s.floorId===floorId).flatMap(s=>shapePieces(s,holes).map((a,i)=><mesh key={`${s.id}-${i}`} position={[a.x+a.width/2,-s.thickness/2,a.y+a.length/2]} castShadow receiveShadow><boxGeometry args={[a.width,s.thickness,a.length]}/><meshStandardMaterial color={s.color} roughness={.85}/></mesh>))}{model.stairs.filter(s=>s.from===floorId).flatMap(s=>stairSteps(model,s).map((t,i)=>{const pts=stepOutline(s,t),cx=pts.reduce((a,p)=>a+p.x,0)/4,cz=pts.reduce((a,p)=>a+p.y,0)/4,angle=Math.atan2(pts[1].y-pts[0].y,pts[1].x-pts[0].x);const h=s.kind==='floating'||s.kind==='spiral'?Math.min(.08,t.top):t.top;return <mesh key={`${s.id}-${i}`} position={[cx,t.top-h/2,cz]} rotation={[0,-angle,0]} castShadow receiveShadow><boxGeometry args={[t.width,h,t.length]}/><meshStandardMaterial color={s.color} roughness={.7}/></mesh>;}))}</>;
}
