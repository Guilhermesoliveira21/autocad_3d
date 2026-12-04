import type { Point } from '../../types'
import { WallAngleEditor } from './WallAngleEditor'
import { WallLengthEditor } from './WallLengthEditor'

export function WallDrawingTool({position,length,angle,onLength,onAngle,onConfirm,onCancel}:{position:Point;length:number;angle:number;onLength:(value:number)=>void;onAngle:(value:number)=>void;onConfirm:()=>void;onCancel:()=>void}){
  return <div className="wall-drawing-tool" style={{left:position.x+18,top:position.y+18}} onMouseDown={event=>event.stopPropagation()}>
    <header><div><small>NOVA PAREDE</small><b>Comprimento e direção</b></div><button onClick={onCancel}>×</button></header>
    <div className="wall-drawing-fields"><WallLengthEditor value={Math.max(.1,length)} onChange={onLength}/><WallAngleEditor value={angle} onChange={onAngle} showQuick={false}/></div>
    <div className="wall-drawing-actions"><button onClick={onCancel}>Cancelar</button><button className="primary" onClick={onConfirm}>Confirmar · Enter</button></div>
    <small>Shift: 45° · Alt: livre · Esc: finalizar</small>
  </div>
}
