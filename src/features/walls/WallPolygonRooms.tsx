import { Group, Line, Text } from 'react-konva'
import type { Wall } from '../../types'
import { findClosedWallPolygons, polygonArea, polygonPerimeter } from './wallGeometry'
const PPM=80
export function WallPolygonRooms({walls,scale}:{walls:Wall[];scale:number}){return <>{findClosedWallPolygons(walls).map((points,index)=>{const area=polygonArea(points),perimeter=polygonPerimeter(points),cx=points.reduce((sum,p)=>sum+p.x,0)/points.length,cy=points.reduce((sum,p)=>sum+p.y,0)/points.length;return <Group key={points.map(p=>`${p.x}:${p.y}`).join('|')} listening={false}><Line points={points.flatMap(p=>[p.x*PPM,p.y*PPM])} closed fill="#dce8e588" stroke="#75a397" strokeWidth={1/scale}/><Text x={cx*PPM-60/scale} y={cy*PPM-13/scale} width={120/scale} align="center" text={`Ambiente ${index+1}\n${area.toFixed(2)} m² · P ${perimeter.toFixed(2)} m`} fontSize={10/scale} lineHeight={1.35} fill="#35554c"/></Group>})}</>}
