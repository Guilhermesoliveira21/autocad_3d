import { Circle, Group, Line, Text } from 'react-konva'
import type { ElectricalDefinition, Wall } from '../../../types'

const PPM=80
export function ElectricalDropPreview({definition,wall,offset,valid,scale}:{definition:ElectricalDefinition;wall:Wall;offset:number;valid:boolean;scale:number}){
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,x=(wall.start.x+dx*offset)*PPM,y=(wall.start.y+dy*offset)*PPM,color=valid?'#2979ff':'#d63c3c'
  return <><Line points={[wall.start.x*PPM,wall.start.y*PPM,wall.end.x*PPM,wall.end.y*PPM]} stroke={color} strokeWidth={14/scale} opacity={.35} listening={false}/><Group x={x} y={y} listening={false}><Circle radius={13/scale} fill="#fff" stroke={color} strokeWidth={2/scale} dash={[4/scale,2/scale]}/><Text x={-25/scale} y={-4/scale} width={50/scale} align="center" text={definition.symbol} fontSize={8/scale} fill={color}/><Text x={-65/scale} y={18/scale} width={130/scale} align="center" text={valid?definition.name:'Aproxime de uma parede'} fontSize={9/scale} fill={color}/></Group></>
}
