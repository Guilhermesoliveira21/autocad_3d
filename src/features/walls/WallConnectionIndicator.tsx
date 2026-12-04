import { Circle } from 'react-konva'
import type { Point } from '../../types'
const PPM=80
export function WallConnectionIndicator({point,scale}:{point:Point;scale:number}){return <Circle x={point.x*PPM} y={point.y*PPM} radius={10/scale} stroke="#22a06b" strokeWidth={2/scale} dash={[3/scale,2/scale]} listening={false}/>} 
