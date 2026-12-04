import { useRef, useState } from 'react'
import type Konva from 'konva'
import { Line, Text } from 'react-konva'
import { usePlanStore } from '../../store'
import type { Point, Wall } from '../../types'
import { calculateWallLength, snapValue } from '../walls/wallGeometry'
import { WallEndpointHandle } from '../walls/WallEndpointHandle'
import { WallAngleIndicator } from '../walls/WallAngleIndicator'

const PPM = 80

const worldPointer = (stage: Konva.Stage): Point | null => {
  const pointer = stage.getPointerPosition()
  if (!pointer) return null
  return {
    x: (pointer.x - stage.x()) / stage.scaleX() / PPM,
    y: (pointer.y - stage.y()) / stage.scaleY() / PPM,
  }
}

export function WallElement({ wall, scale, onMetricEdit }: { wall: Wall; scale: number; onMetricEdit: (wall: Wall, metric: 'length'|'angle', position: Point) => void }) {
  const [hovered, setHovered] = useState(false)
  const selected = usePlanStore((state) => state.selected?.type === 'wall' && state.selected.id === wall.id)
  const tool = usePlanStore((state) => state.tool)
  const setSelected = usePlanStore((state) => state.setSelected)
  const beginInteraction = usePlanStore((state) => state.beginInteraction)
  const previewWallTranslate = usePlanStore((state) => state.previewWallTranslate)
  const commitInteraction = usePlanStore((state) => state.commitInteraction)
  const settings = usePlanStore((state) => state.wallSettings)
  const startPointer = useRef<Point | null>(null)
  const appliedOffset = useRef<Point>({x:0,y:0})
  const length = calculateWallLength(wall)

  const setCursor = (cursor: string) => {
    const stage = document.querySelector('.konvajs-content') as HTMLElement | null
    if (stage) stage.style.cursor = cursor
  }

  return (
    <>
      <Line
        points={[wall.start.x * PPM, wall.start.y * PPM, wall.end.x * PPM, wall.end.y * PPM]}
        stroke={hovered || selected ? '#2979ff' : '#303b38'}
        strokeWidth={Math.max(8, wall.thickness * PPM)}
        lineCap="round"
        lineJoin="round"
        hitStrokeWidth={26 / scale}
        draggable={tool === 'select'}
        onMouseEnter={() => { setHovered(true); setCursor('move') }}
        onMouseLeave={() => { setHovered(false); setCursor('default') }}
        onClick={(event) => { event.cancelBubble = true; setSelected({ type: 'wall', id: wall.id }) }}
        onTap={() => setSelected({ type: 'wall', id: wall.id })}
        onDragStart={(event) => {
          event.cancelBubble = true
          setSelected({ type: 'wall', id: wall.id })
          beginInteraction()
          startPointer.current = worldPointer(event.target.getStage()!)
          appliedOffset.current = {x:0,y:0}
        }}
        onDragMove={(event) => {
          const stage = event.target.getStage()
          const start = startPointer.current
          const current = stage ? worldPointer(stage) : null
          event.target.position({ x: 0, y: 0 })
          if (!start || !current) return
          const free=!settings.snapEnabled||event.evt.altKey
          const target={x:free?current.x-start.x:snapValue(current.x-start.x,settings.lengthIncrement),y:free?current.y-start.y:snapValue(current.y-start.y,settings.lengthIncrement)}
          const increment={x:target.x-appliedOffset.current.x,y:target.y-appliedOffset.current.y}
          if(Math.abs(increment.x)<1e-6&&Math.abs(increment.y)<1e-6)return
          previewWallTranslate(wall.id,increment.x,increment.y,settings.connectedMode)
          appliedOffset.current=target
        }}
        onDragEnd={(event) => {
          event.target.position({ x: 0, y: 0 })
          startPointer.current = null
          appliedOffset.current = {x:0,y:0}
          commitInteraction()
        }}
      />
      {selected && (
        <>
          <WallEndpointHandle wall={wall} endpoint="start" scale={scale}/>
          <WallEndpointHandle wall={wall} endpoint="end" scale={scale}/>
          <Text
            x={(wall.start.x + wall.end.x) / 2 * PPM - 40 / scale}
            y={(wall.start.y + wall.end.y) / 2 * PPM - 25 / scale}
            width={80 / scale}
            align="center"
            text={`${length.toFixed(2)} m`}
            fontSize={11 / scale}
            fill="#234b8f"
            onDblClick={event=>{event.cancelBubble=true;const p=event.target.getStage()?.getPointerPosition();if(p)onMetricEdit(wall,'length',p)}}
          />
          <WallAngleIndicator wall={wall} scale={scale} onEdit={position=>onMetricEdit(wall,'angle',position)}/>
        </>
      )}
    </>
  )
}
