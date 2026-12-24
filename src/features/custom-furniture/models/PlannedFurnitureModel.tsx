import { defaultShelves, cabinetInterior } from '../utils/interiorLayout'
import { createContext, useContext, useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace, DoubleSide, type Group } from 'three'
import type { PlannedFurnitureConfig } from '../../../types'
import { plannedHandleVariant, plannedMaterialAppearance } from '../utils/plannedVisuals'

type Vec3=[number,number,number]
const StructureMaterial=createContext('MDF branco')

function Panel({position,scale,color,material}:{position:Vec3;scale:Vec3;color:string;material?:string}) {
  const inherited=useContext(StructureMaterial),finish=plannedMaterialAppearance(material??inherited,color),transparent=finish.opacity<1
  const radius=Math.min(.0008,Math.min(...scale)*.1)
  const name=material??inherited
  const texture=useMemo(()=>{
    const stone=/mármore|granito/i.test(name),wood=/freij|carvalho|nogueira|madeira|amadeirado/i.test(name)
    if(!stone&&!wood)return null
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512
    const ctx=canvas.getContext('2d');if(!ctx)return null
    const img=ctx.createImageData(256,512)
    for(let y=0;y<512;y++)for(let x=0;x<256;x++){
      const wave=Math.sin(x*.055+Math.sin(y*.023)*1.8+Math.sin(y*.009)*3)
      const fine=Math.sin(x*.55+Math.sin(y*.04)*2)
      const vein=Math.pow(Math.abs(Math.sin(x*.035+y*.019+Math.sin(y*.025)*1.3)),28)
      const v=stone?248-vein*85-(name.toLowerCase().includes('granito')?Math.abs(fine)*30:0):225+wave*17+fine*8
      const i=(y*256+x)*4;img.data[i]=v;img.data[i+1]=v;img.data[i+2]=v;img.data[i+3]=255
    }
    ctx.putImageData(img,0,0);const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;return map
  },[name])
  useEffect(()=>()=>texture?.dispose(),[texture])
  return <RoundedBox castShadow receiveShadow position={position} args={scale} radius={radius} smoothness={3}><meshPhysicalMaterial color={finish.color} map={texture} roughness={finish.roughness} metalness={finish.metalness} transmission={finish.transmission} transparent={transparent} opacity={finish.opacity} thickness={Math.max(.01,scale[2])} clearcoat={/laca|vidro|espelho/i.test(material??inherited)?.55:.08} clearcoatRoughness={.18} side={DoubleSide}/></RoundedBox>
}

function Handle({config,position,vertical=true,length=.24}:{config:PlannedFurnitureConfig;position:Vec3;vertical?:boolean;length?:number}) {
  const variant=plannedHandleVariant(config.handleType),material=config.handleMaterial??'Metal preto',finish=plannedMaterialAppearance(material,material.toLowerCase().includes('preto')?'#262b29':'#a9afac')
  if(variant==='none')return null
  if(variant==='knob')return <mesh castShadow position={position}><sphereGeometry args={[.025,16,12]}/><meshStandardMaterial color={finish.color} roughness={finish.roughness} metalness={finish.metalness}/></mesh>
  if(variant==='shell')return <mesh castShadow position={position} rotation={[Math.PI/2,0,vertical?Math.PI/2:0]}><torusGeometry args={[.055,.014,10,20,Math.PI]}/><meshStandardMaterial color={finish.color} roughness={finish.roughness} metalness={finish.metalness}/></mesh>
  if(variant==='recessed')return <mesh position={position}><boxGeometry args={vertical?[.022,length*.55,.009]:[length*.55,.022,.009]}/><meshStandardMaterial color="#303634" roughness={.5} metalness={.25}/></mesh>
  if(variant==='profile')return <mesh castShadow position={position}><boxGeometry args={vertical?[.018,length,.025]:[length,.018,.025]}/><meshStandardMaterial color={finish.color} roughness={finish.roughness} metalness={finish.metalness}/></mesh>
  if(variant==='loop')return <group position={position} rotation={vertical?[0,0,Math.PI/2]:[0,0,0]}><mesh castShadow rotation={[0,Math.PI/2,0]}><torusGeometry args={[length*.32,.012,10,24,Math.PI]}/><meshStandardMaterial color={finish.color} roughness={finish.roughness} metalness={finish.metalness}/></mesh></group>
  return <group position={position} rotation={vertical?[0,0,0]:[0,0,Math.PI/2]}><mesh castShadow rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.011,.011,length,12]}/><meshStandardMaterial color={finish.color} roughness={finish.roughness} metalness={finish.metalness}/></mesh>{[-1,1].map(side=><mesh key={side} position={[0,side*length*.42,-.018]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.008,.008,.038,10]}/><meshStandardMaterial color={finish.color} roughness={finish.roughness} metalness={finish.metalness}/></mesh>)}</group>
}

function DoorPanel({x,width,config,index,onToggle}:{x:number;width:number;config:PlannedFurnitureConfig;index:number;onToggle?:()=>void}) {
  const group=useRef<Group>(null),left=index%2===0,target=(left?-1:1)*config.doorOpen*Math.PI/180
  useFrame((_,delta)=>{if(group.current)group.current.rotation.y+=(target-group.current.rotation.y)*Math.min(1,delta*8)})
  const hinge=x+(left?-width/2:width/2),height=Math.max(.08,config.height-.004),localX=left?width/2:-width/2
  return <group ref={group} position={[hinge,config.height/2,config.depth/2-config.panelThickness/2]} onClick={event=>{event.stopPropagation();onToggle?.()}}>
    <Panel position={[localX,0,0]} scale={[Math.max(.03,width-.002),height,config.panelThickness]} color={config.doorColor} material={config.doorMaterial??config.material}/>
    <Handle config={config} position={[left?width*.88:-width*.88,0,config.panelThickness]} length={Math.min(.32,config.height*.28)}/>
  </group>
}

function Drawer({config,index,count,onToggle}:{config:PlannedFurnitureConfig;index:number;count:number;onToggle?:()=>void}) {
  const group=useRef<Group>(null),target=config.drawerOpen*config.depth*.72,available=config.height-config.panelThickness*3,height=Math.max(.001,available/count),y=config.panelThickness+height*(index+.5),innerWidth=Math.max(.04,config.width-config.panelThickness*2)
  useFrame((_,delta)=>{if(group.current)group.current.position.z+=(target-group.current.position.z)*Math.min(1,delta*8)})
  return <group ref={group} onClick={event=>{event.stopPropagation();onToggle?.()}}>
    <Panel position={[0,y,config.depth/2-config.panelThickness/2]} scale={[innerWidth,height-.008,config.panelThickness]} color={config.doorColor} material={config.doorMaterial??config.material}/>
    <mesh position={[0,y-height*.49,config.depth/2-.003]}><boxGeometry args={[innerWidth*.94,.006,.008]}/><meshStandardMaterial color="#242b29" roughness={.8}/></mesh>
    <Panel position={[-innerWidth/2+config.panelThickness/2,y,config.depth*.1]} scale={[config.panelThickness,height*.75,config.depth*.72]} color={config.color}/>
    <Panel position={[innerWidth/2-config.panelThickness/2,y,config.depth*.1]} scale={[config.panelThickness,height*.75,config.depth*.72]} color={config.color}/>
    <Panel position={[0,y-height*.32,config.depth*.1]} scale={[innerWidth,config.panelThickness,config.depth*.72]} color={config.color}/>
    <Handle config={config} position={[0,y,config.depth/2+.012]} vertical={false} length={Math.min(.28,config.width*.35)}/>
  </group>
}

export function PlannedFurnitureGeometry({config,onToggleDoors,onToggleDrawers}:{config:PlannedFurnitureConfig;onToggleDoors?:()=>void;onToggleDrawers?:()=>void}) {
  const layout=cabinetInterior(config), {t,innerW,plinth,h,drawerH,upperH}=layout
  const {doors:doorCount,drawers:drawerCount,dividers:dividerCount,width:compW}=layout
  const bodyD=config.depth-(doorCount||drawerCount?t:0),z=(bodyD-config.depth)/2,back=Math.min(.006,t),insideD=bodyD-back
  const doorWidth=(config.width-.002)/Math.max(1,doorCount)
  const local={...config,height:upperH,panelThickness:t}
  const carcass=<>
    {plinth>0&&<Panel position={[0,plinth/2,0]} scale={[config.width-.04,plinth,Math.max(.02,bodyD-.1)]} color="#49443e" material="MDF grafite"/>}
    <group position={[0,plinth,0]}>
    {[-1,1].map(side=><Panel key={side} position={[side*(config.width-t)/2,h/2,z]} scale={[t,h,bodyD]} color={config.color}/>)}
    {[t/2,h-t/2].map(y=><Panel key={y} position={[0,y,z]} scale={[innerW,t,bodyD]} color={config.color}/>)}
    <Panel position={[0,h/2,-config.depth/2+back/2]} scale={[innerW,h-2*t,back]} color={config.color}/>
    {drawerCount>0&&doorCount>0&&<Panel position={[0,drawerH+t/2,z+back/2]} scale={[innerW,t,insideD]} color={config.color}/>}
    {upperH>2*t&&compW>0&&Array.from({length:dividerCount},(_,i)=><Panel key={`d-${i}`} position={[-innerW/2+compW*(i+1)+t*(i+.5),drawerH+upperH/2,z+back/2]} scale={[t,upperH-2*t,insideD]} color={config.color}/>)}
    {upperH>2*t&&compW>0&&(config.interiorShelves??defaultShelves(config)).filter(p=>p.bay>=0&&p.bay<layout.bays&&p.height>=t/2&&p.height<=layout.top-layout.bottom-t/2).map(p=><Panel key={p.id} position={[-innerW/2+compW/2+p.bay*(compW+t),layout.bottom+p.height,z+back/2-.0025]} scale={[compW,t,Math.max(.001,insideD-.005)]} color={config.color}/>)}
    <group position={[0,drawerH,0]}>{Array.from({length:doorCount},(_,index)=><DoorPanel key={index} x={-config.width/2+.001+doorWidth*(index+.5)} width={doorWidth} config={local} index={index} onToggle={onToggleDoors}/>)}</group>
    {Array.from({length:drawerCount},(_,index)=><Drawer key={index} config={{...config,height:drawerH,panelThickness:t}} index={index} count={drawerCount} onToggle={onToggleDrawers}/>)}
    </group>
  </>
  if(config.freeParts!==undefined)return <StructureMaterial.Provider value={config.material}><group>{config.freeParts.filter(p=>[p.width,p.height,p.depth].every(v=>Number.isFinite(v)&&v>0)).map(p=><Panel key={p.id} position={[p.x,p.y,p.z]} scale={[p.width,p.height,p.depth]} color={p.kind==='door'||p.kind==='drawer'?config.doorColor:config.color} material={p.kind==='door'||p.kind==='drawer'?config.doorMaterial:config.material}/>)}</group></StructureMaterial.Provider>
  let content=carcass
  if(config.definitionId==='planned-countertop')content=<><Panel position={[0,config.height,0]} scale={[config.width,Math.max(.035,t*2),config.depth]} color={config.color}/>{[-.46,.46].flatMap(x=>[-.42,.42].map(z=><Panel key={`${x}-${z}`} position={[x*config.width,config.height/2,z*config.depth]} scale={[t*2,config.height,t*2]} color={config.doorColor}/>))}</>
  if(config.definitionId==='planned-countertop-l')content=<>{carcass}<group position={[config.width/2-config.depth/2,0,config.depth/2]} rotation={[0,Math.PI/2,0]}><Panel position={[0,config.height,0]} scale={[config.depth,Math.max(.035,t*2),config.width*.55]} color={config.color}/></group></>
  if(config.definitionId==='planned-countertop-u')content=<>{carcass}{[-1,1].map(side=><group key={side} position={[side*(config.width/2-config.depth/2),0,config.depth/2]} rotation={[0,Math.PI/2,0]}><Panel position={[0,config.height,0]} scale={[config.depth,Math.max(.035,t*2),config.width*.55]} color={config.color}/></group>)}</>
  return <StructureMaterial.Provider value={config.material}>{content}</StructureMaterial.Provider>
}
