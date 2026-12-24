import { useEffect, useMemo } from 'react';
import { CanvasTexture, RepeatWrapping, NoColorSpace } from 'three';
import type { FurnitureInstance } from '../../../types';
export function PoolModel({item}:{item:FurnitureInstance}){
  const w=item.width,d=item.depth,h=item.height,round=item.definitionId.includes('round');
  const edge=Math.min(.2,w*.12,d*.12),iw=Math.max(.01,w-2*edge),id=Math.max(.01,d-2*edge);
  const normal=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');if(!ctx)return null;const pixels=ctx.createImageData(128,128);const height=(x:number,y:number)=>Math.sin((x*3+y*2)*Math.PI/64)*.45+Math.sin((x*2-y*5)*Math.PI/64)*.3+Math.sin((x*7+y)*Math.PI/64)*.25;for(let y=0;y<128;y++)for(let x=0;x<128;x++){const dx=(height(x+1,y)-height(x-1,y))*2,dy=(height(x,y+1)-height(x,y-1))*2,n=Math.hypot(dx,dy,1),i=(y*128+x)*4;pixels.data[i]=128-127*dx/n;pixels.data[i+1]=128-127*dy/n;pixels.data[i+2]=128+127/n;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);const t=new CanvasTexture(c);t.colorSpace=NoColorSpace;t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(Math.max(1,w/1.4),Math.max(1,d/1.4));return t;},[w,d]);
  useEffect(()=>()=>normal?.dispose(),[normal]);
  return <group>
    {round?<mesh castShadow receiveShadow position={[0,h*.45,0]} scale={[w,h*.9,d]}><cylinderGeometry args={[.5,.5,1,64]}/><meshPhysicalMaterial color="#dedbd0" roughness={.78}/></mesh>:<mesh castShadow receiveShadow position={[0,h*.45,0]}><boxGeometry args={[w,h*.9,d]}/><meshPhysicalMaterial color="#dedbd0" roughness={.78}/></mesh>}
    <mesh receiveShadow position={[0,h*.91,0]} rotation={[-Math.PI/2,0,0]} scale={round?[iw,id,1]:[1,1,1]}>{round?<circleGeometry args={[.5,64]}/>:<planeGeometry args={[iw,id]}/>}<meshPhysicalMaterial color={item.color} roughness={.12} metalness={.05} clearcoat={1} clearcoatRoughness={.12} normalMap={normal} envMapIntensity={1.2}/></mesh>
  </group>;
}
