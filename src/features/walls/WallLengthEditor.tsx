import { useLayoutEffect, useRef, useState, type RefObject } from 'react'

type Props={value:number;onChange:(value:number)=>void;label?:string;autoFocus?:boolean;startBlank?:boolean;onSubmit?:(value:number)=>void;inputRef?:RefObject<HTMLInputElement|null>}

export function WallLengthEditor({value,onChange,label='Comprimento',autoFocus=false,startBlank=false,onSubmit,inputRef:externalInputRef}:Props){
  const localInputRef=useRef<HTMLInputElement>(null),inputRef=externalInputRef??localInputRef,[unit,setUnit]=useState<'m'|'cm'>('m'),[draft,setDraft]=useState(''),[editing,setEditing]=useState(startBlank)
  const formatted=String((unit==='m'?value:value*100).toFixed(unit==='m'?2:0))
  const parsedValue=()=>{const parsed=Number((editing?draft:formatted).trim().replace(',','.'));return Number.isFinite(parsed)&&parsed>0?(unit==='m'?parsed:parsed/100):null}
  const commit=()=>{const parsed=parsedValue();setEditing(false);if(parsed!==null)onChange(parsed);return parsed}
  useLayoutEffect(()=>{if(!autoFocus)return;inputRef.current?.focus();inputRef.current?.select()},[autoFocus,inputRef])
  return <label className="wall-number-field"><span>{label}</span><div><input ref={inputRef} autoFocus={autoFocus} type="text" inputMode="decimal" value={editing?draft:formatted} onFocus={()=>{if(!editing){setDraft(formatted);setEditing(true)}}} onChange={event=>{if(/^\d*(?:[.,]\d*)?$/.test(event.target.value)){setDraft(event.target.value);setEditing(true)}}} onBlur={commit} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();const parsed=parsedValue();if(parsed!==null){onChange(parsed);onSubmit?.(parsed)}}}}/><select aria-label="Unidade do comprimento" value={unit} onChange={event=>{setUnit(event.target.value as 'm'|'cm');setEditing(false)}}><option value="m">m</option><option value="cm">cm</option></select></div></label>
}
