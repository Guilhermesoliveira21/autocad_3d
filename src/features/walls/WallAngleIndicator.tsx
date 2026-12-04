import { Arc, Group, Line, Text } from 'react-konva'
import type { Wall } from '../../types'
import { calculateWallAngle } from './wallGeometry'

const PPM=80
export function WallAngleIndicator({wall,scale,onEdit}:{wall:Wall;scale:number;onEdit:(position:{x:number;y:number})=>void}){
  const angle=calculateWallAngle(wall),radius=28/scale,x=wall.start.x*PPM,y=wall.start.y*PPM
  return <Group onDblClick={event=>{event.cancelBubble=true;const p=event.target.getStage()?.getPointerPosition();if(p)onEdit(p)}}>
    <Line points={[x,y,x+radius,y]} stroke="#2979ff" strokeWidth={1/scale} dash={[4/scale,3/scale]}/>
    <Arc x={x} y={y} innerRadius={radius-1/scale} outerRadius={radius} angle={angle<=180?angle:360-angle} rotation={angle<=180?-angle:0} fill="#2979ff"/>
    <Text x={x+radius+4/scale} y={y-8/scale} text={`${angle.toFixed(1)}°`} fontSize={10/scale} fill="#215aa8"/>
  </Group>
}
