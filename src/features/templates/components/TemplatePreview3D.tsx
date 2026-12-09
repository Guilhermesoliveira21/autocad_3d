import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Bounds, ContactShadows, OrbitControls } from '@react-three/drei'
import { getDefinition } from '@/features/furniture/catalog'
import { FurnitureGLTF } from '@/features/furniture/components/FurnitureGLTF'
import { FurnitureProcedural3D } from '@/features/furniture/components/FurnitureProcedural3D'
import type { Project } from '@/types'

function PreviewFurniture({ item }: { item: Project['furniture'][number] }) {
  const definition = getDefinition(item.definitionId)
  if (!definition) return null
  const procedural = <FurnitureProcedural3D item={item} definition={definition} />
  const content = definition.modelFormat === 'gltf' && !definition.model3D.startsWith('procedural:')
    ? <Suspense fallback={procedural}><FurnitureGLTF item={item} url={definition.model3D} /></Suspense>
    : procedural
  return <group position={[item.x, item.elevation, item.y]} rotation={[0, -item.rotation * Math.PI / 180, 0]} scale={[item.flipX ? -1 : 1, 1, item.flipY ? -1 : 1]}>{content}</group>
}

export default function TemplatePreview3D({ project }: { project: Project }) {
  return <div className="template-preview-3d" aria-label={`Visualização tridimensional de ${project.name}`}><Canvas shadows dpr={[1, 1.75]} camera={{ position: [8, 9, 8], fov: 42 }}><color attach="background" args={['#eef2ef']} /><ambientLight intensity={1.15} /><hemisphereLight args={['#dcecff', '#806f5c', .65]} /><directionalLight position={[8, 12, 5]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} /><Bounds fit clip observe margin={1.25}><group>{project.rooms.map(room => <mesh key={room.id} position={[room.x + room.width / 2, .025, room.y + room.length / 2]} receiveShadow><boxGeometry args={[room.width, .05, room.length]} /><meshStandardMaterial color={room.floorFinish?.color ?? room.color} roughness={room.floorFinish?.roughness ?? .8} /></mesh>)}{project.walls.map(wall => { const dx = wall.end.x - wall.start.x, dz = wall.end.y - wall.start.y, length = Math.hypot(dx, dz); return <mesh key={wall.id} position={[(wall.start.x + wall.end.x) / 2, wall.height / 2, (wall.start.y + wall.end.y) / 2]} rotation={[0, -Math.atan2(dz, dx), 0]} castShadow receiveShadow><boxGeometry args={[length, wall.height, wall.thickness]} /><meshStandardMaterial color={wall.color} roughness={.9} /></mesh> })}{project.furniture.map(item => <PreviewFurniture key={item.id} item={item} />)}</group></Bounds><ContactShadows position={[0, -.02, 0]} opacity={.3} scale={30} blur={2.5} /><OrbitControls makeDefault minPolarAngle={.2} maxPolarAngle={Math.PI / 2.05} /></Canvas><div className="template-3d-help">Arraste para orbitar · role para aproximar</div></div>
}
