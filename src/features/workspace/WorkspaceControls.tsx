import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
type Item={label:string;shortcut?:string;action:()=>void;disabled?:boolean;active?:boolean};
export function WorkspaceMenu({label,icon:Icon,items,active=false}:{label:string;icon:LucideIcon;items:Item[];active?:boolean}){
  const [open,setOpen]=useState(false);const root=useRef<HTMLDivElement>(null);const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!open)return;const close=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))setOpen(false);};const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();setOpen(false);trigger.current?.focus();}};window.addEventListener("pointerdown",close);window.addEventListener("keydown",key,true);return()=>{window.removeEventListener("pointerdown",close);window.removeEventListener("keydown",key,true);};},[open]);
  return <div className="pro-menu" ref={root}><button ref={trigger} type="button" className={active||open?"active":""} aria-expanded={open} onClick={()=>setOpen(v=>!v)} title={label}><Icon size={16}/><span>{label}</span><ChevronDown size={12}/></button>{open&&<div className="pro-dropdown" role="group" aria-label={label}>{items.map((item,i)=><button key={`${item.label}-${i}`} type="button" disabled={item.disabled} className={item.active?"active":""} onClick={()=>{setOpen(false);trigger.current?.focus();item.action();}}><span>{item.label}</span>{item.shortcut&&<kbd>{item.shortcut}</kbd>}</button>)}</div>}</div>;
}
type Preferences={left:number;right:number;dark:boolean;favorites:string[]};
const KEY="arqplan:workspace:v1";
const defaults:Preferences={left:248,right:294,dark:false,favorites:["wall","offset"]};
export function readWorkspacePreferences(raw:string|null):Preferences {try{const p=JSON.parse(raw??"null");if(!p||typeof p!=="object")return {...defaults};const limit=(v:unknown,min:number,max:number,fallback:number)=>typeof v==="number"&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;return {left:limit(p.left,200,420,248),right:limit(p.right,240,480,294),dark:p.dark===true,favorites:Array.isArray(p.favorites)?[...new Set<string>(p.favorites.filter((x:unknown):x is string=>typeof x==="string"&&["select","wall","room","measure","offset","cad","pan"].includes(x)))]:defaults.favorites};}catch{return {...defaults};}}
export function useWorkspacePreferences(){const [prefs,setPrefs]=useState<Preferences>(()=>{try{return readWorkspacePreferences(localStorage.getItem(KEY));}catch{return {...defaults};}});useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{/* storage unavailable */}},[prefs]);return [prefs,setPrefs] as const;}
