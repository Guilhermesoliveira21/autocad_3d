import { useRef } from 'react'
import type Konva from 'konva'
import { Circle } from 'react-konva'
import { activeProject, usePlanStore } from '../../store'
import type { Point, Wall } from '../../types'
import { nearestConnection, snapWallEndpoint, type WallEndpoint } from './wallGeometry'

const PPM = 80

const worldPointer = (stage: Konva.Stage): Point | null => {
  const pointer = stage.getPointerPosition()
  if (!pointer) return null
  return { x: (pointer.x-stage.x())/stage.scaleX()/PPM, y: (pointer.y-stage.y())/stage.scaleY()/PPM }
}

export function WallEndpointHandle({ wall, endpoint, scale }: { wall: Wall; endpoint: WallEndpoint; scale: number }) {
  const project = usePlanStore(activeProject)
  const settings = usePlanStore(state => state.wallSettings)
  const beginInteraction = usePlanStore(state => state.beginInteraction)
  const preview = usePlanStore(state => state.previewWallEndpoint)
  const commit = usePlanStore(state => state.commitInteraction)
  const fixed = endpoint === 'start' ? wall.end : wall.start
  const point = wall[endpoint]
  const dragging = useRef(false)
  const connectedWallIds=useRef<string[]>([])

  const applyPointer=(event:Konva.KonvaEventObject<DragEvent>)=>{
    const stage=event.target.getStage(),raw=stage&&worldPointer(stage)
    if(!raw)return
    const connection=settings.connectedMode&&!event.evt.altKey?nearestConnection(raw,project.walls,[wall.id,...connectedWallIds.current]):undefined
    const target=connection??snapWallEndpoint(fixed,raw,settings.angleIncrement,settings.lengthIncrement,!settings.snapEnabled||event.evt.altKey,event.evt.shiftKey)
    event.target.position({x:target.x*PPM,y:target.y*PPM})
    preview(wall.id,endpoint,target,settings.connectedMode)
  }

  return <Circle
    x={point.x*PPM}
    y={point.y*PPM}
    radius={7/scale}
    fill="#fff"
    stroke="#2979ff"
    strokeWidth={2/scale}
    hitStrokeWidth={16/scale}
    draggable
    onMouseEnter={event => { event.target.getStage()!.container().style.cursor = 'crosshair' }}
    onMouseLeave={event => { if (!dragging.current) event.target.getStage()!.container().style.cursor = 'default' }}
    onDragStart={event => { event.cancelBubble=true; dragging.current=true;connectedWallIds.current=project.walls.filter(candidate=>candidate.id!==wall.id&&[candidate.start,candidate.end].some(candidatePoint=>Math.hypot(candidatePoint.x-point.x,candidatePoint.y-point.y)<.02)).map(candidate=>candidate.id);beginInteraction() }}
    onDragMove={applyPointer}
    onDragEnd={event => { applyPointer(event);dragging.current=false;connectedWallIds.current=[];event.target.getStage()!.container().style.cursor='crosshair';commit() }}
  />
}
