import { useEffect, useState } from 'react'
import { Edges } from '@react-three/drei'
import { getDefinition } from '@/features/furniture/catalog'

export function ObjectPlacementPreview({definitionId,onPlace,onCancel}:{definitionId:string;onPlace:(x:number,z:number)=>void;onCancel:()=>void}){
  const definition=getDefinition(definitionId),[position,setPosition]=useState({x:0,z:0})
  useEffect(()=>{const cancel=(event:KeyboardEvent)=>{if(event.key==='Escape')onCancel()};window.addEventListener('keydown',cancel);return()=>window.removeEventListener('keydown',cancel)},[onCancel])
  if(!definition)return null
  return <group><mesh position={[0,-.025,0]} rotation={[-Math.PI/2,0,0]} onPointerMove={event=>{event.stopPropagation();setPosition({x:event.point.x,z:event.point.z})}} onClick={event=>{event.stopPropagation();onPlace(event.point.x,event.point.z)}}><planeGeometry args={[200,200]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh><group position={[position.x,definition.defaultElevation,position.z]}><mesh position={[0,definition.defaultHeight/2,0]}><boxGeometry args={[definition.defaultWidth,definition.defaultHeight,definition.defaultDepth]}/><meshPhysicalMaterial color={definition.defaultColor} transparent opacity={.42} roughness={.65}/><Edges color="#15a875" lineWidth={2}/></mesh><mesh position={[0,.004,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.12,.16,24]}/><meshBasicMaterial color="#15a875"/></mesh></group></group>
}
