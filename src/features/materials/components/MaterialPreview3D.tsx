import { useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three'
import type { CustomMaterial } from '../../../types'

type Shape='sphere'|'cube'|'plane'|'wall'|'floor'|'countertop'|'door'
function PreviewMesh({material,url,shape}:{material:CustomMaterial;url:string|null;shape:Shape}){
  const[state,setState]=useState<{url:string;texture:Texture}|null>(null)
  useEffect(()=>{if(!url)return;let active=true;new TextureLoader().load(url,value=>{if(!active){value.dispose();return}value.colorSpace=SRGBColorSpace;value.wrapS=value.wrapT=RepeatWrapping;value.repeat.set(material.transform.repeatX,material.transform.repeatY);value.rotation=material.transform.rotation*Math.PI/180;value.center.set(.5,.5);setState({url,texture:value})});return()=>{active=false}},[url,material.transform.repeatX,material.transform.repeatY,material.transform.rotation])
  useEffect(()=>()=>state?.texture.dispose(),[state])
  const texture=state?.url===url?state.texture:null
  const geometry=shape==='sphere'?<sphereGeometry args={[1,64,64]}/>:shape==='cube'?<boxGeometry args={[1.65,1.65,1.65]}/>:shape==='countertop'?<boxGeometry args={[2.4,.18,1.05]}/>:shape==='door'?<boxGeometry args={[1.25,2.25,.1]}/>:shape==='wall'?<boxGeometry args={[2.6,1.8,.12]}/>:<planeGeometry args={[2.8,2.3,32,32]}/>
  const rotation: [number,number,number]=shape==='plane'||shape==='floor'?[-Math.PI/2,0,0]:[0,0,0]
  const position: [number,number,number]=shape==='plane'||shape==='floor'?[0,.02,0]:shape==='countertop'?[0,.8,0]:[0,1,0]
  return <mesh castShadow receiveShadow rotation={rotation} position={position}>{geometry}<meshPhysicalMaterial map={texture} color={material.color} roughness={material.pbr.roughness} metalness={material.pbr.metalness} opacity={material.pbr.opacity} transparent={material.pbr.opacity<1||material.pbr.transmission>0} transmission={material.pbr.transmission} clearcoat={material.pbr.clearcoat} clearcoatRoughness={material.pbr.clearcoatRoughness} ior={material.pbr.ior} emissive={material.pbr.emissiveColor} emissiveIntensity={material.pbr.emissiveIntensity}/></mesh>
}
export function MaterialPreview3D({material,url}:{material:CustomMaterial;url:string|null}){
  const[shape,setShape]=useState<Shape>('sphere'),[intensity,setIntensity]=useState(1.4),[warm,setWarm]=useState(false)
  const background=useMemo(()=>warm?'#332d27':'#e8ecea',[warm])
  return <div className="material-preview"><div className="preview-toolbar"><select value={shape} onChange={event=>setShape(event.target.value as Shape)}><option value="sphere">Esfera</option><option value="cube">Cubo</option><option value="plane">Plano</option><option value="wall">Parede</option><option value="floor">Piso</option><option value="countertop">Bancada</option><option value="door">Porta de armário</option></select><label>Luz <input type="range" min=".2" max="3" step=".1" value={intensity} onChange={event=>setIntensity(+event.target.value)}/></label><button onClick={()=>setWarm(!warm)}>{warm?'Luz quente':'Luz fria'}</button></div><Canvas shadows camera={{position:[3.1,2.5,3.6],fov:42}} gl={{antialias:true}}><color attach="background" args={[background]}/><ambientLight intensity={.45*intensity}/><directionalLight castShadow position={[3,5,4]} intensity={intensity} color={warm?'#ffd7a3':'#eef7ff'} shadow-mapSize={[1024,1024]}/><PreviewMesh material={material} url={url} shape={shape}/><ContactShadows position={[0,0,0]} opacity={.35} scale={7} blur={2.5}/><OrbitControls makeDefault minDistance={2.2} maxDistance={8}/></Canvas></div>
}
