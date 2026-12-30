import { useRef } from 'react'
import type Konva from 'konva'
import { Circle } from 'react-konva'
import { activeProject, usePlanStore } from '../../store'
import type { Point, Wall } from '../../types'
import { nearestConnection, snapWallEndpoint, orthoSnap, isOrthoActive, projectPointToSegment, type WallEndpoint } from './wallGeometry'

const PPM = 80

const worldPointer = (stage: Konva.Stage): Point | null => {
  const pointer = stage.getPointerPosition()
  if (!pointer) return null
  return { x: (pointer.x-stage.x())/stage.scaleX()/PPM, y: (pointer.y-stage.y())/stage.scaleY()/PPM }
}

export function WallEndpointHandle({ wall, endpoint, scale }: { wall: Wall; endpoint: WallEndpoint; scale: number }) {
  const project = usePlanStore(activeProject)
  const beginInteraction = usePlanStore(state => state.beginInteraction)
  const preview = usePlanStore(state => state.previewWallEndpoint)
  const commit = usePlanStore(state => state.commitInteraction)
  const point = wall[endpoint]
  const dragging = useRef(false)
  const connectedWallIds=useRef<string[]>([])
  const original=useRef<Wall|null>(null)

  const applyPointer=(event:Konva.KonvaEventObject<DragEvent>)=>{
    const stage=event.target.getStage(),raw=stage&&worldPointer(stage)
    if(!raw)return
    event.cancelBubble=true
    const settings=usePlanStore.getState().wallSettings
    const initial=original.current??wall
    const fixed=endpoint==='start'?initial.end:initial.start
    const others=(usePlanStore.getState().interactionSnapshot?.walls??project.walls).filter(w=>w.id!==wall.id&&!connectedWallIds.current.includes(w.id))
    const objectSnap=settings.connectedMode&&settings.osnap!==false&&!event.evt.altKey
    const constrained=isOrthoActive(settings.ortho,event.evt.shiftKey,event.evt.altKey)
    const connection=objectSnap&&!constrained?nearestConnection(raw,others):undefined
    const target=constrained?orthoSnap(initial[endpoint],raw,others,.12,objectSnap).point:connection??snapWallEndpoint(fixed,raw,settings.angleIncrement,settings.lengthIncrement,!settings.snapEnabled||event.evt.altKey||(!!settings.ortho&&event.evt.shiftKey),false)
    preview(wall.id,endpoint,target,settings.connectedMode,constrained)
    const applied=activeProject(usePlanStore.getState()).walls.find(w=>w.id===wall.id)?.[endpoint]??point
    event.target.position({x:applied.x*PPM,y:applied.y*PPM})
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
    onDragStart={event => { event.cancelBubble=true; dragging.current=true;original.current=wall;connectedWallIds.current=project.walls.filter(candidate=>candidate.id!==wall.id&&projectPointToSegment(point,candidate.start,candidate.end).distance<.02).map(candidate=>candidate.id);beginInteraction() }}
    onDragMove={applyPointer}
    onDragEnd={event => { applyPointer(event);dragging.current=false;original.current=null;connectedWallIds.current=[];event.target.getStage()!.container().style.cursor='crosshair';commit() }}
  />
}
