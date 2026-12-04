import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei'
import { Shape, type Group } from 'three'
import { activeProject, usePlanStore } from '../../store'
import type { FurnitureInstance, Point, Wall, WallOpening } from '../../types'
import { getDefinition } from './catalog'
import { Dimensions3D } from '../dimensions/Dimensions3D'
import { findClosedWallPolygons } from '../walls/wallGeometry'
import { isRenderableOpening } from '../construction/openingGeometry'

function BoxPart({ position, scale, color }: { position: [number,number,number]; scale: [number,number,number]; color: string }) { return <mesh castShadow receiveShadow position={position} scale={scale}><boxGeometry/><meshStandardMaterial color={color} roughness={.68}/></mesh> }
function PolygonFloor({points}:{points:Point[]}){const shape=useMemo(()=>{const value=new Shape();points.forEach((point,index)=>index?value.lineTo(point.x,-point.y):value.moveTo(point.x,-point.y));value.closePath();return value},[points]);return <mesh receiveShadow position={[0,-.02,0]} rotation={[-Math.PI/2,0,0]}><shapeGeometry args={[shape]}/><meshStandardMaterial color="#dce8e5" roughness={.88}/></mesh>}
function FurnitureModel({ item }: { item: FurnitureInstance }) {
  const kind = getDefinition(item.definitionId)?.kind, w = item.width, d = item.depth, h = item.height
  const doors = Math.max(1, Number(item.customProperties?.doors ?? (kind === 'wardrobe' ? 4 : 2)))
  const content = (() => {
    if (kind === 'sofa') return <><BoxPart position={[0,h*.22,0]} scale={[w,h*.35,d*.82]} color={item.color}/><BoxPart position={[0,h*.6,d*.34]} scale={[w,h*.62,d*.14]} color={item.secondaryColor}/><BoxPart position={[-w*.45,h*.42,0]} scale={[w*.1,h*.55,d]} color={item.secondaryColor}/><BoxPart position={[w*.45,h*.42,0]} scale={[w*.1,h*.55,d]} color={item.secondaryColor}/></>
    if (kind === 'bed') return <><BoxPart position={[0,h*.22,0]} scale={[w,h*.28,d]} color={item.secondaryColor}/><BoxPart position={[0,h*.48,0]} scale={[w*.96,h*.25,d*.94]} color={item.color}/><BoxPart position={[0,h*.65,-d*.46]} scale={[w,h*.75,d*.08]} color={item.secondaryColor}/><BoxPart position={[-w*.23,h*.66,-d*.28]} scale={[w*.4,h*.12,d*.22]} color="#f4f0e8"/><BoxPart position={[w*.23,h*.66,-d*.28]} scale={[w*.4,h*.12,d*.22]} color="#f4f0e8"/></>
    if (kind === 'table') return <><BoxPart position={[0,h,0]} scale={[w,.08,d]} color={item.color}/>{[[-.42,-.4],[.42,-.4],[-.42,.4],[.42,.4]].map(([x,z],i)=><BoxPart key={i} position={[w*x,h*.48,d*z]} scale={[.07,h*.9,.07]} color={item.secondaryColor}/>)}</>
    if (kind === 'chair') return <><BoxPart position={[0,h*.48,0]} scale={[w,.1,d]} color={item.color}/><BoxPart position={[0,h*.76,-d*.43]} scale={[w,h*.52,.1]} color={item.secondaryColor}/><BoxPart position={[-w*.38,h*.22,-d*.36]} scale={[.05,h*.45,.05]} color="#57483b"/><BoxPart position={[w*.38,h*.22,-d*.36]} scale={[.05,h*.45,.05]} color="#57483b"/><BoxPart position={[-w*.38,h*.22,d*.36]} scale={[.05,h*.45,.05]} color="#57483b"/><BoxPart position={[w*.38,h*.22,d*.36]} scale={[.05,h*.45,.05]} color="#57483b"/></>
    if (kind === 'plant') return <><mesh castShadow position={[0,h*.18,0]}><cylinderGeometry args={[w*.24,w*.18,h*.36,16]}/><meshStandardMaterial color="#9b6847"/></mesh>{[0,1,2,3,4,5].map(i=><mesh key={i} castShadow position={[Math.cos(i)*w*.16,h*(.5+(i%2)*.12),Math.sin(i)*d*.16]} rotation={[0,i,.5]}><sphereGeometry args={[w*.2,12,8]}/><meshStandardMaterial color={item.color}/></mesh>)}</>
    if (kind === 'light') return <><mesh position={[0,h*.75,0]} castShadow><cylinderGeometry args={[.025,.025,h*.5,10]}/><meshStandardMaterial color={item.color}/></mesh><mesh position={[0,h,0]} castShadow><coneGeometry args={[w*.45,h*.35,20,1,true]}/><meshStandardMaterial color="#e7d49c" emissive="#6f5b22" emissiveIntensity={.2}/></mesh></>
    if (kind === 'rug') return <BoxPart position={[0,.015,0]} scale={[w,.03,d]} color={item.color}/>
    if (kind === 'sanitary') return <><BoxPart position={[0,h*.45,-d*.3]} scale={[w,h*.5,d*.32]} color={item.color}/><mesh position={[0,h*.35,d*.1]} castShadow><cylinderGeometry args={[w*.45,w*.34,h*.38,20]}/><meshStandardMaterial color={item.color}/></mesh></>
    if (kind === 'tv') return <><BoxPart position={[0,h*.58,0]} scale={[w*.98,h*.92,Math.max(.035,d*.55)]} color="#1f2524"/><BoxPart position={[0,h*.58,d*.3]} scale={[w*.91,h*.82,.018]} color="#55777b"/><BoxPart position={[0,h*.08,0]} scale={[w*.06,h*.18,d*.45]} color="#343b39"/><BoxPart position={[0,.015,d*.02]} scale={[w*.38,.03,d*.72]} color="#343b39"/></>
    if (kind === 'storage' || kind === 'cabinet' || kind === 'wardrobe') return <>
      <BoxPart position={[0,h/2,0]} scale={[w,h,d]} color={item.color}/>
      {Array.from({length:doors},(_,i)=>{const doorWidth=w/doors,x=-w/2+doorWidth*(i+.5);return <group key={i}><BoxPart position={[x,h*.56,d*.505]} scale={[doorWidth*.96,h*.82,.025]} color={i%2?item.secondaryColor:item.color}/><mesh position={[x+(i < doors/2 ? .06 : -.06),h*.55,d*.54]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.012,.012,h*.18,8]}/><meshStandardMaterial color="#303735" metalness={.7}/></mesh></group>})}
      <BoxPart position={[0,h*.13,d*.52]} scale={[w*.94,h*.2,.035]} color={item.secondaryColor}/>
      {[-.42,.42].map((x)=><BoxPart key={x} position={[x*w,.04,0]} scale={[.06,.08,d*.78]} color="#4b4239"/>)}
    </>
    if (kind === 'refrigerator') return <>
      <BoxPart position={[0,h/2,0]} scale={[w,h,d]} color={item.color}/>
      <BoxPart position={[-w*.25,h*.66,d*.505]} scale={[w*.49,h*.64,.025]} color={item.color}/>
      <BoxPart position={[w*.25,h*.66,d*.505]} scale={[w*.49,h*.64,.025]} color={item.secondaryColor}/>
      <BoxPart position={[0,h*.18,d*.505]} scale={[w*.98,h*.27,.025]} color={item.color}/>
      {[-.09,.09].map((x)=><BoxPart key={x} position={[x,h*.68,d*.55]} scale={[.025,h*.34,.025]} color="#626b69"/>)}
    </>
    if (kind === 'stove') return <><BoxPart position={[0,h*.45,0]} scale={[w,h*.9,d]} color={item.color}/><BoxPart position={[0,h*.92,0]} scale={[w,.05,d]} color="#252c2a"/>{[-.25,.25].flatMap((x)=>[-.25,.25].map(z=><mesh key={`${x}-${z}`} position={[x*w,h*.96,z*d]}><cylinderGeometry args={[Math.min(w,d)*.13,Math.min(w,d)*.13,.025,18]}/><meshStandardMaterial color="#151a19" metalness={.5}/></mesh>))}<BoxPart position={[0,h*.43,d*.505]} scale={[w*.74,h*.48,.03]} color="#374847"/></>
    if (kind === 'sink') return <><BoxPart position={[0,h*.42,0]} scale={[w,h*.84,d]} color={item.color}/><BoxPart position={[0,h*.88,0]} scale={[w,.08,d]} color={item.secondaryColor}/><mesh position={[0,h*.89,0]}><boxGeometry args={[w*.58,.08,d*.55]}/><meshStandardMaterial color="#819392"/></mesh><mesh position={[0,h*1.05,-d*.25]}><torusGeometry args={[Math.min(w,d)*.13,.018,8,18,Math.PI]}/><meshStandardMaterial color="#596462" metalness={.8}/></mesh></>
    if (kind === 'washer' || kind === 'appliance' || kind === 'electronics') return <><BoxPart position={[0,h/2,0]} scale={[w,h,d]} color={item.color}/><mesh position={[0,h*.48,d*.51]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[Math.min(w,h)*.28,Math.min(w,h)*.28,.035,24]}/><meshStandardMaterial color="#60787a" metalness={.25}/></mesh><mesh position={[0,h*.48,d*.54]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[Math.min(w,h)*.19,Math.min(w,h)*.19,.04,24]}/><meshPhysicalMaterial color="#a9cacc" transparent opacity={.55}/></mesh><BoxPart position={[-w*.2,h*.82,d*.53]} scale={[w*.32,.035,.025]} color="#35413e"/></>
    if (kind === 'shelf') return <>{[-.47,.47].map(x=><BoxPart key={x} position={[x*w,h/2,0]} scale={[w*.06,h,d]} color={item.color}/>)}{[.05,.36,.68,.97].map(y=><BoxPart key={y} position={[0,y*h,0]} scale={[w,.055,d]} color={item.color}/>)}<BoxPart position={[-w*.25,h*.19,0]} scale={[w*.22,h*.25,d*.75]} color={item.secondaryColor}/><BoxPart position={[w*.24,h*.52,0]} scale={[w*.3,h*.18,d*.78]} color={item.secondaryColor}/></>
    if (kind === 'mirror') return <><BoxPart position={[0,h/2,0]} scale={[w,h,.035]} color="#34403d"/><BoxPart position={[0,h/2,d*.15]} scale={[w*.91,h*.92,.018]} color="#9fc5c8"/></>
    if (kind === 'curtain') return <>{[-.42,-.28,-.14,0,.14,.28,.42].map(x=><mesh key={x} position={[x*w,h/2,0]}><cylinderGeometry args={[w*.075,w*.075,h,10]}/><meshStandardMaterial color={item.color} roughness={.9}/></mesh>)}<BoxPart position={[0,h+.03,0]} scale={[w,.035,.035]} color="#555f5c"/></>
    return <><BoxPart position={[0,h/2,0]} scale={[w,h,d]} color={item.color}/><BoxPart position={[0,h*.72,d*.505]} scale={[w*.75,.025,.02]} color={item.secondaryColor}/></>
  })()
  return <group position={[item.x,item.elevation,item.y]} rotation={[0,-item.rotation*Math.PI/180,0]} scale={[item.flipX?-1:1,1,item.flipY?-1:1]}>{content}</group>
}

function WallWithOpenings({ wall, openings }: { wall: Wall; openings: WallOpening[] }) {
  const dx=wall.end.x-wall.start.x,dz=wall.end.y-wall.start.y,length=Math.hypot(dx,dz),segments:Array<{x:number;y:number;w:number;h:number}>=[]
  const validOpenings=openings.filter(opening=>isRenderableOpening(opening,wall))
  let cursor=-length/2
  for(const opening of [...validOpenings].sort((a,b)=>a.offset-b.offset)){const center=(opening.offset-.5)*length,left=Math.max(-length/2,center-opening.width/2),right=Math.min(length/2,center+opening.width/2);if(left>cursor)segments.push({x:(cursor+left)/2,y:wall.height/2,w:left-cursor,h:wall.height});const sill=Math.max(0,opening.sillHeight),top=Math.min(wall.height,sill+opening.height);if(sill>0)segments.push({x:center,y:sill/2,w:right-left,h:sill});if(top<wall.height)segments.push({x:center,y:(top+wall.height)/2,w:right-left,h:wall.height-top});cursor=Math.max(cursor,right)}
  if(cursor<length/2)segments.push({x:(cursor+length/2)/2,y:wall.height/2,w:length/2-cursor,h:wall.height})
  return <group position={[(wall.start.x+wall.end.x)/2,0,(wall.start.y+wall.end.y)/2]} rotation={[0,-Math.atan2(dz,dx),0]}>{segments.map((s,i)=><mesh key={i} castShadow receiveShadow position={[s.x,s.y,0]}><boxGeometry args={[s.w,s.h,wall.thickness]}/><meshStandardMaterial color={wall.color} roughness={.82}/></mesh>)}{validOpenings.map(opening=><OpeningModel key={opening.id} opening={opening} length={length} thickness={wall.thickness}/>)}</group>
}
function OpeningModel({opening,length,thickness}:{opening:WallOpening;length:number;thickness:number}){
  const x=(opening.offset-.5)*length
  if(opening.kind==='window')return <group position={[x,opening.sillHeight+opening.height/2,0]}><BoxPart position={[0,opening.height/2-.035,0]} scale={[opening.width,.07,thickness+.04]} color={opening.color}/><BoxPart position={[0,-opening.height/2+.035,0]} scale={[opening.width,.07,thickness+.04]} color={opening.color}/><BoxPart position={[-opening.width/2+.035,0,0]} scale={[.07,opening.height,thickness+.04]} color={opening.color}/><BoxPart position={[opening.width/2-.035,0,0]} scale={[.07,opening.height,thickness+.04]} color={opening.color}/><mesh position={[0,0,0]}><boxGeometry args={[opening.width-.09,opening.height-.09,.018]}/><meshPhysicalMaterial color="#a9dbe1" transparent opacity={Math.max(.12,1-opening.transparency)} roughness={.08} metalness={.08}/></mesh>{Array.from({length:opening.leaves-1},(_,i)=><BoxPart key={i} position={[-opening.width/2+opening.width/opening.leaves*(i+1),0,0]} scale={[.035,opening.height-.08,.04]} color={opening.color}/>)}</group>
  return <DoorLeaf opening={opening} x={x}/>
}
function DoorLeaf({opening,x}:{opening:Extract<WallOpening,{kind:'door'}>;x:number}){const leaf=useRef<Group>(null),direction=opening.openingSide==='left'?1:-1,hinge=opening.openingSide==='left'?-opening.width/2:opening.width/2,target=direction*opening.openAngle*Math.PI/180;useFrame((_,delta)=>{if(leaf.current)leaf.current.rotation.y+=(target-leaf.current.rotation.y)*Math.min(1,delta*8)});return <group position={[x,0,0]}><group ref={leaf} position={[hinge,0,0]}><mesh castShadow position={[direction*opening.width/2,opening.height/2,0]}><boxGeometry args={[opening.width,opening.height,.045]}/><meshStandardMaterial color={opening.color} roughness={opening.material.includes('Vidro') ? .1 : .72} transparent={opening.material.includes('Vidro')} opacity={opening.material.includes('Vidro') ? .45 : 1}/></mesh></group></group>}

export function Editor3D() {
  const project = usePlanStore(activeProject)
  const dimensionSettings = usePlanStore(s=>s.dimensionSettings)
  const inferredPolygons=findClosedWallPolygons(project.walls)
  return <div className="editor3d"><Canvas shadows camera={{ position: [7,8,9], fov: 46 }}><color attach="background" args={['#edf0ed']}/><ambientLight intensity={1.1}/><directionalLight castShadow position={[5,9,4]} intensity={1.8} shadow-mapSize={[2048,2048]}/><Grid args={[30,30]} cellSize={.5} cellColor="#c8d0cc" sectionSize={2.5} sectionColor="#a8b3ae" fadeDistance={28} infiniteGrid/>{inferredPolygons.map((points,index)=><PolygonFloor key={index} points={points}/>)}{project.rooms.map(room=><mesh key={room.id} receiveShadow position={[room.x+room.width/2,-.025,room.y+room.length/2]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[room.width,room.length]}/><meshStandardMaterial color={room.color}/></mesh>)}{project.walls.map(w=><WallWithOpenings key={w.id} wall={w} openings={(project.openings??[]).filter(o=>o.wallId===w.id)}/>)}{(project.furniture??[]).map(item=><FurnitureModel key={item.id} item={item}/>)}<Dimensions3D rooms={project.rooms} walls={project.walls} settings={dimensionSettings}/><ContactShadows position={[0,-.01,0]} opacity={.24} scale={24} blur={2.4}/><OrbitControls makeDefault target={[2,0,2]} minDistance={2} maxDistance={30} maxPolarAngle={Math.PI/2.02}/></Canvas><div className="view-help"><b>Visualização 3D sincronizada</b><span>Arraste para orbitar · Scroll para zoom</span></div></div>
}
