import { Circle, Group, Line, Text } from 'react-konva'
import type { Point } from '../../types'
import { calculateWallAngle, calculateWallLength } from './wallGeometry'

const PPM=80
export function WallPreview({start,end,scale,orthoActive}:{start:Point;end:Point;scale:number;orthoActive?:boolean}){
  const length=calculateWallLength({start,end}),angle=calculateWallAngle({start,end}),mx=(start.x+end.x)/2*PPM,my=(start.y+end.y)/2*PPM
  return <Group listening={false}>
    {orthoActive&&<Line points={start.y===end.y?[start.x*PPM-2000/scale,start.y*PPM,start.x*PPM+2000/scale,start.y*PPM]:[start.x*PPM,start.y*PPM-2000/scale,start.x*PPM,start.y*PPM+2000/scale]} stroke="#168969" strokeWidth={1.5/scale} dash={[12/scale,5/scale]} opacity={.65}/>}
    <Line points={[start.x*PPM,start.y*PPM,end.x*PPM,end.y*PPM]} stroke="#2979ff" strokeWidth={10/scale} lineCap="round" opacity={.72}/>
    <Line points={[end.x*PPM-1000/scale,end.y*PPM,end.x*PPM+1000/scale,end.y*PPM]} stroke="#2979ff" strokeWidth={1/scale} dash={[5/scale,5/scale]} opacity={.25}/>
    <Line points={[end.x*PPM,end.y*PPM-1000/scale,end.x*PPM,end.y*PPM+1000/scale]} stroke="#2979ff" strokeWidth={1/scale} dash={[5/scale,5/scale]} opacity={.25}/>
    <Circle x={start.x*PPM} y={start.y*PPM} radius={5/scale} fill="#fff" stroke="#2979ff" strokeWidth={2/scale}/>
    <Circle x={end.x*PPM} y={end.y*PPM} radius={6/scale} fill="#2979ff" stroke="#fff" strokeWidth={2/scale}/>
    <Text x={mx-85/scale} y={my-28/scale} width={170/scale} align="center" text={`${length.toFixed(2)} m · ${angle.toFixed(1)}°${orthoActive?" · ORTHO":""}`} fontSize={11/scale} fill={orthoActive?"#16624d":"#174b91"} padding={3/scale}/>
  </Group>
}
