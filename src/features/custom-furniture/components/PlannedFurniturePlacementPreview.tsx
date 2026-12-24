import { layoutModules } from '../utils/layoutEngine'
import { useEffect, useState } from 'react'
import { Edges } from '@react-three/drei'
import type { PlannedFurnitureConfig } from '@/types'
import { PlannedFurnitureGeometry } from '../models/PlannedFurnitureModel'

export function PlannedFurniturePlacementPreview({ config, onPlace, onCancel }: { config: PlannedFurnitureConfig; onPlace: (x: number, z: number) => void; onCancel: () => void }) {
  const [position, setPosition] = useState({ x: 0, z: 0 })
  useEffect(() => {
    const cancel = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [onCancel])
  return <group>
    <mesh position={[0, -.025, 0]} rotation={[-Math.PI / 2, 0, 0]} onPointerMove={event => { event.stopPropagation(); setPosition({ x: event.point.x, z: event.point.z }) }} onClick={event => { event.stopPropagation(); onPlace(event.point.x, event.point.z) }}>
      <planeGeometry args={[200, 200]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/>
    </mesh>
    <group position={[position.x, config.elevation, position.z]}>
      {layoutModules(config).map(part=><group key={part.key} position={[part.x,0,part.y]} rotation={[0,-part.rotation*Math.PI/180,0]}>
        <PlannedFurnitureGeometry config={part.config}/>
        <mesh position={[0,part.config.height/2,0]}><boxGeometry args={[part.config.width+.04,part.config.height+.04,part.config.depth+.04]}/><meshBasicMaterial color="#19a875" transparent opacity={.08} depthWrite={false}/><Edges color="#19a875" lineWidth={2}/></mesh>
      </group>)}
    </group>
  </group>
}
