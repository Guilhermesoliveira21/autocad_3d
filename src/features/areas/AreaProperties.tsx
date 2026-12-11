import { useState } from 'react';
import type { Area, Project } from '../../types';
import { usePlanStore } from '../../store';
import { shapePerimeter } from '../geometry/roomShape';
import { areaKinds, areaMetrics, outsideRooms } from './model';
function MetricInput({label,value,onCommit,disabled}:{label:string;value:number;onCommit:(v:number)=>void;disabled:boolean}){
 const [draft,setDraft]=useState<string|null>(null);return <label className="field"><span>{label} (m)</span><input disabled={disabled} inputMode="decimal" value={draft??value.toFixed(2).replace('.',',')} onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft!==null&&draft.trim()){const n=Number(draft.replace(',','.'));if(Number.isFinite(n))onCommit(n);}setDraft(null);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape'){e.stopPropagation();setDraft(null);}}}/></label>;
}
export function AreaProperties({project,area:a,canEdit}:{project:Project;area:Area;canEdit:boolean}){
 const s=usePlanStore();const m=areaMetrics(project,a);const outside=a.warnOutside&&(a.kind==='terrain'||a.kind==='construction')?outsideRooms(project,a):[];const disabled=a.locked||!canEdit;const update=(patch:Partial<Area>)=>s.updateArea(a.id,patch);return <div className="property-form area-properties" key={a.id}>
 <h3 className="pro-property-heading">Identificação e dimensões</h3><label className="field"><span>Nome</span><input value={a.name} disabled={disabled} onChange={e=>update({name:e.target.value})}/></label>
 <label className="select-field"><span>Tipo de área</span><select value={a.kind} disabled={disabled} onChange={e=>update({kind:e.target.value as Area['kind']})}>{Object.entries(areaKinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <div className="field-row">{(['width','length','x','y'] as const).map((k,i)=><MetricInput key={a.id+k} label={['Largura','Comprimento','Posição X','Posição Y'][i]} value={a[k]} disabled={disabled} onCommit={v=>update({[k]:v})}/>)}</div>
 <div className="area-card"><span>Área total</span><b>{m.total.toFixed(2)} m²</b></div><div className="area-card"><span>Perímetro</span><b>{shapePerimeter(a).toFixed(2)} m</b></div>
 <h3 className="pro-property-heading">Ocupação geométrica no térreo</h3><div className="area-card"><span>Cômodos dentro da área</span><b>{m.occupied.toFixed(2)} m²</b></div><div className="area-card"><span>Área livre</span><b>{m.free.toFixed(2)} m²</b></div><div className="area-card"><span>Ocupação</span><b>{m.rate.toFixed(1)}%</b></div><small>Estimativa pela união dos pisos de cômodos no térreo, sem duplicar sobreposições. Não representa área construída legal.</small>
 <div className="area-options">{(['showBoundary','showDimensions','warnOutside','locked'] as const).map((k,i)=><label key={k}><input type="checkbox" disabled={!canEdit} checked={a[k]} onChange={e=>update({[k]:e.target.checked})}/>{['Exibir limites','Exibir cotas','Avisar sobre cômodos fora desta área','Bloquear edição'][i]}</label>)}</div>
 {!!outside.length&&<p className="area-warning">Fora dos limites desta área no pavimento ativo: {outside.join(', ')}.</p>}
 <div className="room-cut-actions"><button disabled={disabled} onClick={()=>s.setTool('area-cut')}>Recortar área</button>{!!a.cutouts?.length&&<button disabled={disabled} onClick={()=>update({cutouts:a.cutouts?.slice(0,-1)})}>Remover último recorte</button>}<button disabled={disabled} onClick={()=>s.duplicateSelected()}>Duplicar área</button><button disabled={disabled} onClick={()=>s.removeArea(a.id)}>Excluir área</button></div>
 </div>;
}
