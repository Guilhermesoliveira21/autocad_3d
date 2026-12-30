import type { RefObject } from 'react'
import type { Point } from '../../types'
import { WallAngleEditor } from './WallAngleEditor'
import { WallLengthEditor } from './WallLengthEditor'

export function WallDrawingTool({position,length,angle,orthoActive,segmentId,lengthInputRef,onLength,onAngle,onConfirm,onCancel}:{position:Point;length:number;angle:number;orthoActive?:boolean;segmentId:number;lengthInputRef:RefObject<HTMLInputElement|null>;onLength:(value:number)=>void;onAngle:(value:number)=>void;onConfirm:(overrides?:{length?:number;angle?:number})=>void;onCancel:()=>void}){
  return <div className="wall-drawing-tool" style={{left:position.x+18,top:position.y+18}} onMouseDown={event=>event.stopPropagation()} onKeyDown={event=>{if(event.key==='Enter'&&event.target instanceof HTMLSelectElement){event.preventDefault();event.stopPropagation();onConfirm()}}}>
    <header><div><small>NOVA PAREDE</small><b>Comprimento e direção</b></div><button onClick={onCancel}>×</button></header>
    <div className="wall-drawing-fields"><WallLengthEditor key={segmentId} value={Math.max(.1,length)} onChange={onLength} autoFocus startBlank={segmentId>1} onSubmit={value=>onConfirm({length:value})} inputRef={lengthInputRef}/><WallAngleEditor value={angle} onChange={onAngle} showQuick={false} onSubmit={value=>onConfirm({angle:value})}/></div>
    <div className="wall-drawing-actions"><button onClick={onCancel}>Cancelar</button><button className="primary" onClick={()=>onConfirm()}>Confirmar · Enter</button></div>
    <small>{orthoActive?"ORTHO ativo · 0°, 90°, 180°, 270°":"Direção livre / snap angular"} · F8 alterna · Shift inverte · Alt livre</small>
  </div>
}
