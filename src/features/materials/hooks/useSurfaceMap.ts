import { useEffect, useMemo, useState } from 'react';
import { RepeatWrapping, SRGBColorSpace, NoColorSpace, Texture } from 'three';
import { getMaterialAsset } from '../services/materialAssets';
const images = new Map<string, Promise<HTMLImageElement | null>>();
function loadImage(id: string) {
  const cached = images.get(id); if(cached) return cached;
  const promise = getMaterialAsset(id).then(blob => {
    if(!blob) return null;
    return new Promise<HTMLImageElement|null>(resolve=>{const url=URL.createObjectURL(blob), img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};img.onerror=()=>{URL.revokeObjectURL(url);resolve(null);};img.src=url;});
  }).catch(()=>null);
  images.set(id,promise); if(images.size>40){const oldest=images.keys().next().value;if(oldest)images.delete(oldest);}
  return promise;
}
export function useSurfaceMap(id: string | null | undefined, template: Texture | null, color = false) {
  const [loaded,setLoaded]=useState<{id:string;image:HTMLImageElement|null}|null>(null);
  useEffect(()=>{if(!id)return;let active=true;loadImage(id).then(image=>{if(active)setLoaded({id,image});});return()=>{active=false;};},[id]);
  const image=loaded?.id===id?loaded?.image:null;
  const map=useMemo(()=>{if(!image)return null;const texture=new Texture(image);texture.colorSpace=color?SRGBColorSpace:NoColorSpace;texture.wrapS=texture.wrapT=RepeatWrapping;texture.anisotropy=8;if(template){texture.repeat.copy(template.repeat);texture.offset.copy(template.offset);texture.center.copy(template.center);texture.rotation=template.rotation;texture.matrixAutoUpdate=template.matrixAutoUpdate;texture.matrix.copy(template.matrix);}texture.needsUpdate=true;return texture;},[image,template,color]);
  useEffect(()=>()=>map?.dispose(),[map]);return map;
}
