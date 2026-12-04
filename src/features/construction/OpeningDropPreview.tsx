import { Group, Line, Rect, Text } from 'react-konva'
import type { OpeningDefinition, Wall } from '../../types'

const PPM=80
export function OpeningDropPreview({definition,wall,offset,valid,scale}:{definition:OpeningDefinition;wall:Wall;offset:number;valid:boolean;scale:number}){
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,x=(wall.start.x+dx*offset)*PPM,y=(wall.start.y+dy*offset)*PPM,angle=Math.atan2(dy,dx)*180/Math.PI,width=definition.width*PPM,thickness=Math.max(12,wall.thickness*PPM+5),color=valid?'#2979ff':'#d63c3c'
  return <>
    <Line points={[wall.start.x*PPM,wall.start.y*PPM,wall.end.x*PPM,wall.end.y*PPM]} stroke={color} strokeWidth={Math.max(12,wall.thickness*PPM+4)/scale} opacity={.5} lineCap="round" listening={false}/>
    <Group x={x} y={y} rotation={angle} opacity={.78} listening={false}>
      <Rect x={-width/2} y={-thickness/2} width={width} height={thickness} fill="#fff" stroke={color} strokeWidth={2/scale} dash={[5/scale,3/scale]}/>
      {definition.kind==='door'?<Line points={[-width/2,0,-width/2,width*.72]} stroke={definition.color} strokeWidth={4/scale}/>:<><Rect x={-width/2} y={-thickness*.3} width={width} height={thickness*.6} fill="#b9dfe3"/><Line points={[0,-thickness/2,0,thickness/2]} stroke={definition.color} strokeWidth={2/scale}/></>}
      <Text x={-width/2} y={-thickness/2-20/scale} width={width} align="center" text={valid?`${definition.name} · ${definition.width.toFixed(2)} m`:'Sem espaço suficiente'} fontSize={10/scale} fill={color}/>
    </Group>
  </>
}
