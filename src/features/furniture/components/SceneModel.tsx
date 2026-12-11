import { DetailedCarModel } from "./DetailedCarModel";
import { isDetailedCar } from "../catalog/vehicleArt";
import type { FurnitureInstance } from '../../../types';
import { sceneParts } from '../catalog/sceneGeometry';
export function SceneModel({item}:{item:FurnitureInstance}){
 if(isDetailedCar(item.definitionId)) return <DetailedCarModel item={item}/>;
 return <>{sceneParts(item.definitionId,item.color,item.secondaryColor).map((p,i)=><mesh key={i} position={[p.x*item.width,p.y*item.height,p.z*item.depth]} scale={[p.w*item.width,p.h*item.height,p.d*item.depth]} castShadow receiveShadow>{p.round?<sphereGeometry args={[.5,12,8]}/>:<boxGeometry args={[1,1,1]}/>}<meshStandardMaterial color={p.color} roughness={.8}/></mesh>)}</>;
}
