import { createContext, useContext, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { DoubleSide, type Group } from 'three'
import type { PlannedFurnitureConfig } from '../../../types'
import { plannedHandleVariant, plannedMaterialAppearance } from '../utils/plannedVisuals'

type Vec3=[number,number,number]
const StructureMaterial=createContext('MDF branco')

function Panel({position,scale,color,material}:{position:Vec3;scale:Vec3;color:string;material?:string}) {
  const inherited=useContext(StructureMaterial),finish=plannedMaterialAppearance(material??inherited,color),transparent=finish.opacity<1
  const radius=Math.min(.008,Math.min(...scale)*.24)
  return <RoundedBox castShadow receiveShadow position={position} args={scale} radius={Math.max(.001,radius)} smoothness={3}><meshPhysicalMaterial color={finish.color} roughness={finish.roughness} metalness={finish.metalness} transmission={finish.transmission} transparent={transparent} opacity={finish.opacity} thickness={Math.max(.01,scale[2])} clearcoat={/laca|vidro|espelho/i.test(material??inherited)?.55:.08} clearcoatRoughness={.18} side={DoubleSide}/></RoundedBox>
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
  const group=useRef<Group>(null),left=index%2===0,target=(left?1:-1)*config.doorOpen*Math.PI/180
  useFrame((_,delta)=>{if(group.current)group.current.rotation.y+=(target-group.current.rotation.y)*Math.min(1,delta*8)})
  const hinge=x+(left?-width/2:width/2),height=Math.max(.08,config.height-config.panelThickness*3),localX=left?width/2:-width/2
  return <group ref={group} position={[hinge,config.height/2,config.depth/2+.012]} onClick={event=>{event.stopPropagation();onToggle?.()}}>
    <Panel position={[localX,0,0]} scale={[Math.max(.03,width-.008),height,config.panelThickness]} color={config.doorColor} material={config.doorMaterial??config.material}/>
    <mesh position={[localX,0,config.panelThickness*.58]}><boxGeometry args={[Math.max(.025,width-.045),Math.max(.025,height-.045),.004]}/><meshStandardMaterial color={config.doorColor} roughness={.72}/></mesh>
    {[-.32,.32].map(y=><mesh key={y} castShadow position={[left?.018:-.018,y*height,-config.panelThickness*.35]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.009,.009,.045,10]}/><meshStandardMaterial color="#7c817e" metalness={.8} roughness={.24}/></mesh>)}
    <Handle config={config} position={[left?width*.82:-width*.82,0,config.panelThickness]} length={Math.min(.32,config.height*.28)}/>
  </group>
}

function Drawer({config,index,count,onToggle}:{config:PlannedFurnitureConfig;index:number;count:number;onToggle?:()=>void}) {
  const group=useRef<Group>(null),target=config.drawerOpen*config.depth*.72,available=config.height-config.panelThickness*3,height=Math.max(.06,Math.min(.28,available/count)),y=config.panelThickness+height*(index+.5),innerWidth=Math.max(.04,config.width-config.panelThickness*2)
  useFrame((_,delta)=>{if(group.current)group.current.position.z+=(target-group.current.position.z)*Math.min(1,delta*8)})
  return <group ref={group} onClick={event=>{event.stopPropagation();onToggle?.()}}>
    <Panel position={[0,y,config.depth/2+.018]} scale={[innerWidth,height-.008,config.panelThickness]} color={config.doorColor} material={config.doorMaterial??config.material}/>
    <mesh position={[0,y-height*.49,config.depth/2+.034]}><boxGeometry args={[innerWidth*.94,.006,.008]}/><meshStandardMaterial color="#242b29" roughness={.8}/></mesh>
    <Panel position={[-innerWidth/2+config.panelThickness/2,y,config.depth*.1]} scale={[config.panelThickness,height*.75,config.depth*.72]} color={config.color}/>
    <Panel position={[innerWidth/2-config.panelThickness/2,y,config.depth*.1]} scale={[config.panelThickness,height*.75,config.depth*.72]} color={config.color}/>
    <Panel position={[0,y-height*.32,config.depth*.1]} scale={[innerWidth,config.panelThickness,config.depth*.72]} color={config.color}/>
    <Handle config={config} position={[0,y,config.depth/2+.04]} vertical={false} length={Math.min(.28,config.width*.35)}/>
  </group>
}

export function PlannedFurnitureGeometry({config,onToggleDoors,onToggleDrawers}:{config:PlannedFurnitureConfig;onToggleDoors?:()=>void;onToggleDrawers?:()=>void}) {
  const t=Math.max(.006,Math.min(config.panelThickness,Math.min(config.width,config.depth,config.height)/5)),innerW=Math.max(.04,config.width-t*2)
  const doorCount=Math.min(Math.max(0,Math.round(config.doors)),Math.max(1,Math.floor(innerW/.12))),drawerCount=Math.min(Math.max(0,Math.round(config.drawers)),Math.max(1,Math.floor(config.height/.08))),shelfCount=Math.min(Math.max(0,Math.round(config.shelves)),20),dividerCount=Math.min(Math.max(Math.round(config.dividers),Math.round(config.modules)-1,0),20),doorWidth=innerW/Math.max(1,doorCount),feetHeight=.06
  const carcass=<>
    <Panel position={[-config.width/2+t/2,config.height/2,0]} scale={[t,config.height,config.depth]} color={config.color}/><Panel position={[config.width/2-t/2,config.height/2,0]} scale={[t,config.height,config.depth]} color={config.color}/>
    <Panel position={[0,t/2,0]} scale={[innerW,t,config.depth]} color={config.color}/><Panel position={[0,config.height-t/2,0]} scale={[innerW,t,config.depth]} color={config.color}/><Panel position={[0,config.height/2,-config.depth/2+t/2]} scale={[innerW,config.height-t*2,t]} color={config.color}/>
    {Array.from({length:shelfCount},(_,index)=><Panel key={`s-${index}`} position={[0,t+(config.height-t*2)/(shelfCount+1)*(index+1),0]} scale={[innerW,t,config.depth-t*1.5]} color={config.color}/>) }
    {Array.from({length:dividerCount},(_,index)=><Panel key={`d-${index}`} position={[-innerW/2+innerW/(dividerCount+1)*(index+1),config.height/2,0]} scale={[t,config.height-t*2,config.depth-t*1.5]} color={config.color}/>)}
    {doorCount>0&&Array.from({length:doorCount},(_,index)=><DoorPanel key={`door-${index}`} x={-innerW/2+doorWidth*(index+.5)} width={doorWidth} config={config} index={index} onToggle={onToggleDoors}/>)}
    {drawerCount>0&&Array.from({length:drawerCount},(_,index)=><Drawer key={`drawer-${index}`} config={config} index={index} count={drawerCount} onToggle={onToggleDrawers}/>)}
    {[-.4,.4].flatMap(x=>[-.36,.36].map(z=><Panel key={`${x}-${z}`} position={[x*config.width,feetHeight/2,z*config.depth]} scale={[.045,feetHeight,.045]} color="#4b4a45" material={config.handleMaterial}/>))}
  </>
  let content=carcass
  if(config.definitionId==='planned-countertop')content=<><Panel position={[0,config.height,0]} scale={[config.width,Math.max(.035,t*2),config.depth]} color={config.color}/>{[-.46,.46].flatMap(x=>[-.42,.42].map(z=><Panel key={`${x}-${z}`} position={[x*config.width,config.height/2,z*config.depth]} scale={[t*2,config.height,t*2]} color={config.doorColor}/>))}</>
  if(config.definitionId==='planned-countertop-l')content=<>{carcass}<group position={[config.width/2-config.depth/2,0,config.depth/2]} rotation={[0,Math.PI/2,0]}><Panel position={[0,config.height,0]} scale={[config.depth,Math.max(.035,t*2),config.width*.55]} color={config.color}/></group></>
  if(config.definitionId==='planned-countertop-u')content=<>{carcass}{[-1,1].map(side=><group key={side} position={[side*(config.width/2-config.depth/2),0,config.depth/2]} rotation={[0,Math.PI/2,0]}><Panel position={[0,config.height,0]} scale={[config.depth,Math.max(.035,t*2),config.width*.55]} color={config.color}/></group>)}</>
  return <StructureMaterial.Provider value={config.material}>{content}</StructureMaterial.Provider>
}
