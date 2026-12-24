import { PoolModel } from "./PoolModel";
import { DetailedCarModel } from "./DetailedCarModel";
import { isDetailedCar } from "../catalog/vehicleArt";
import type { FurnitureInstance } from '../../../types';
import { sceneParts } from '../catalog/sceneGeometry';
import { isGrassItem } from '../../landscaping/utils/grassProperties';
import { GrassModel } from '../../landscaping/components/GrassModel';
export function SceneModel({item}:{item:FurnitureInstance}){
 if(isGrassItem(item)) return <GrassModel item={item}/>;
 if(/pool|spa/.test(item.definitionId)) return <PoolModel item={item}/>;
 if(isDetailedCar(item.definitionId)) return <DetailedCarModel item={item}/>;
 return <>{sceneParts(item.definitionId,item.color,item.secondaryColor).map((p,i)=><mesh key={i} position={[p.x*item.width,p.y*item.height,p.z*item.depth]} scale={[p.w*item.width,p.h*item.height,p.d*item.depth]} castShadow receiveShadow>{p.round?<sphereGeometry args={[.5,20,14]}/>:<boxGeometry args={[1,1,1]}/>}<meshPhysicalMaterial color={p.color} roughness={p.round ? .82 : .72} clearcoat={p.round?0:.06}/></mesh>)}</>;
}
