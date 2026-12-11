import type { Project } from '../../types';
import { shapePieces } from '../geometry/roomShape';
import { groundFloorId } from './model';
export function AreaGround3D({project,floorId}:{project:Project;floorId:string}){
 if(floorId!==groundFloorId(project))return null;
 return <>{(project.areas??[]).filter(a=>a.kind!=="reference"&&a.kind!=="construction").flatMap((a,j)=>shapePieces(a).map((r,i)=><mesh key={`${a.id}-${i}`} position={[r.x+r.width/2,-.035+j*.00001,r.y+r.length/2]} rotation={[-Math.PI/2,0,0]} receiveShadow raycast={()=>null}><planeGeometry args={[r.width,r.length]}/><meshStandardMaterial color={a.kind==="external"?"#b8b9ac":"#93b78a"} roughness={1}/></mesh>))}</>;
}
