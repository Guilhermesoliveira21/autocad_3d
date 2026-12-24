import { Suspense } from 'react';
import type { FurnitureInstance } from '../../../types';
import { useMaterialAssetUrl } from '../../materials/hooks/useMaterialAssetUrl';
import { ModelFallback } from './ModelFallback';
import { FurnitureGLTF } from './FurnitureGLTF';
export function ImportedFurnitureModel({item}:{item:FurnitureInstance}){
  const id=typeof item.customProperties?.localModelAssetId==='string'?item.customProperties.localModelAssetId:null;
  const url=useMaterialAssetUrl(id);
  const fallback=<mesh castShadow receiveShadow position={[0,item.height/2,0]}><boxGeometry args={[item.width,item.height,item.depth]}/><meshStandardMaterial color={item.color} roughness={.7}/></mesh>;
  return url?<ModelFallback key={url} fallback={fallback}><Suspense fallback={fallback}><FurnitureGLTF item={item} url={url}/></Suspense></ModelFallback>:fallback;
}
