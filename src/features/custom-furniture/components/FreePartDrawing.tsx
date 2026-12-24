import { useRef, useState, type PointerEvent } from 'react'
import type { PlannedFurnitureConfig, PlannedPart } from '../../../types'

export function FreePartDrawing({config,selected,onSelect,onMove}:{config:PlannedFurnitureConfig;selected:string|null;onSelect:(id:string)=>void;onMove:(id:string,patch:Partial<PlannedPart>)=>void}) {
  const svg=useRef<SVGSVGElement>(null)
  const drag=useRef<{id:string;ox:number;oy:number;x:number;y:number;resize:boolean;width:number;height:number}|null>(null)
  const [hideFronts,setHideFronts]=useState(false)
  const [snap,setSnap]=useState(true)
  const w=config.width,h=config.height
  const pad=Math.max(w,h)*.08
  function coords(e:PointerEvent<SVGElement>) {
    const matrix=svg.current?.getScreenCTM()
    if(!matrix)return null
    return new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
  }
  function start(e:PointerEvent<SVGElement>,p:PlannedPart,resize=false){
    const point=coords(e);if(!point)return
    e.preventDefault();e.stopPropagation();onSelect(p.id)
    drag.current={id:p.id,ox:point.x,oy:point.y,x:p.x,y:p.y,resize,width:p.width,height:p.height}
    svg.current?.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const d=drag.current,p=coords(e);if(!d||!p)return
    const round=(v:number)=>Math.round(v*(snap?100:1000))/(snap?100:1000)
    const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
    if(d.resize)onMove(d.id,{width:clamp(round(d.width+2*(p.x-d.ox)),.001,2*(w/2-Math.abs(d.x))),height:clamp(round(d.height-2*(p.y-d.oy)),.001,2*Math.min(d.y,h-d.y))})
    else onMove(d.id,{x:clamp(round(d.x+p.x-d.ox),-w/2+d.width/2,w/2-d.width/2),y:clamp(round(d.y-p.y+d.oy),d.height/2,h-d.height/2)})
  }
  const visible=(config.freeParts??[]).filter(p=>!hideFronts||!['door','drawer'].includes(p.kind)).sort((a,b)=>a.z-b.z)
  return <div className="planned-drawing">
    <div className="planned-drawing-tools"><strong>Elevação frontal</strong><label><input type="checkbox" checked={hideFronts} onChange={e=>setHideFronts(e.target.checked)}/> Ocultar frentes</label><label><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Encaixe 10 mm</label></div>
    <svg ref={svg} viewBox={[-w/2-pad,-pad,w+2*pad,h+2*pad].join(' ')} onPointerMove={move} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} aria-label="Elevação frontal editável">
      <rect x={-w/2} y={0} width={w} height={h} fill="#f8faf9" stroke="#9eaca6" vectorEffect="non-scaling-stroke" strokeDasharray="4 3"/>
      {visible.map(p=><rect key={p.id} x={p.x-p.width/2} y={h-p.y-p.height/2} width={p.width} height={p.height} fill={p.id===selected?'#e9aa76':p.kind==='door'||p.kind==='drawer'?config.doorColor:config.color} fillOpacity={.82} stroke={p.id===selected?'#c55c25':'#65746c'} strokeWidth={p.id===selected?2:1} vectorEffect="non-scaling-stroke" onPointerDown={e=>start(e,p)}><title>{p.name}</title></rect>)}
      {visible.filter(p=>p.id===selected).map(p=><circle key={p.id} cx={p.x+p.width/2} cy={h-p.y-p.height/2} r={Math.max(w,h)*.018} stroke="#c55c25" vectorEffect="non-scaling-stroke" fill="#fff" onPointerDown={e=>start(e,p,true)}/>)}
    </svg>
    <small>Selecione e arraste a peça. Arraste o ponto branco para redimensionar pelo centro; use os campos para precisão e profundidade.</small>
  </div>
}
