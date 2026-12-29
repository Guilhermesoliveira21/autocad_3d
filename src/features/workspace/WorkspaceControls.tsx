import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
type Item = { label: string; shortcut?: string; action: () => void; disabled?: boolean; active?: boolean }
export function WorkspaceMenu({ label, icon: Icon, items, active = false }: { label: string; icon: LucideIcon; items: Item[]; active?: boolean }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null)
  const id = useId(), initial = useRef<'first' | 'last'>('first')
  const close = (restore = true) => { setOpen(false); if (restore) trigger.current?.focus() }
  useEffect(() => {
    if (!open) return
    const buttons = menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
    if (buttons?.length) buttons[initial.current === 'last' ? buttons.length - 1 : 0].focus()
    const outside = (e: PointerEvent) => { if (e.target instanceof Node && !root.current?.contains(e.target)) setOpen(false) }
    window.addEventListener('pointerdown', outside)
    return () => window.removeEventListener('pointerdown', outside)
  }, [open])
  return <div className="pro-menu" ref={root} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <button ref={trigger} type="button" className={active || open ? 'active' : ''} aria-haspopup="menu" aria-controls={open ? id : undefined} aria-expanded={open}
      onClick={() => { initial.current = 'first'; setOpen(v => !v) }}
      onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); initial.current = e.key === 'ArrowUp' ? 'last' : 'first'; setOpen(true) } }} title={label}>
      <Icon size={16}/><span>{label}</span><ChevronDown size={12}/>
    </button>
    {open && <div id={id} ref={menu} className="pro-dropdown" role="menu" aria-label={label} onKeyDown={e => {
      e.stopPropagation()
      if (e.key === 'Escape') { e.preventDefault(); close(); return }
      if (e.key === 'Tab') {
        e.preventDefault()
        const focusable = Array.from(document.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')).filter(el => el.getClientRects().length > 0 && !el.closest('[inert]'))
        const position = trigger.current ? focusable.indexOf(trigger.current) : -1
        const next = e.shiftKey ? trigger.current : focusable.slice(position + 1).find(el => !root.current?.contains(el))
        close(false); next?.focus(); return
      }
      const buttons = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
      const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : e.key === 'ArrowDown' ? (current + 1) % buttons.length : e.key === 'ArrowUp' ? (current - 1 + buttons.length) % buttons.length : -1
      if (next >= 0) { e.preventDefault(); buttons[next]?.focus() }
    }}>{items.map((item, i) => <button key={i} type="button" role={item.active === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={item.active} tabIndex={-1} disabled={item.disabled} className={item.active ? 'active' : ''} onClick={() => { close(); item.action() }}><span>{item.label}</span>{item.shortcut && <kbd>{item.shortcut}</kbd>}</button>)}</div>}
  </div>
}


export function WorkspaceContextMenu({position,items,onClose}:{position:{x:number;y:number};items:Item[];onClose:()=>void}) {
  const ref=useRef<HTMLDivElement>(null),opener=useRef<HTMLElement|null>(null)
  useEffect(()=>{const root=ref.current;if(document.activeElement instanceof HTMLElement&&!root?.contains(document.activeElement))opener.current=document.activeElement;const previous=opener.current;root?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();return()=>{queueMicrotask(()=>{if(!root?.isConnected&&previous?.isConnected)previous.focus();});};},[])
  return <div ref={ref} className="pro-context" role="menu" aria-label="Ações do editor" style={{left:position.x,top:position.y}} onPointerDown={e=>e.stopPropagation()} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))onClose();}} onKeyDown={e=>{
    e.stopPropagation();
    if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();onClose();return;}
    const buttons=Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]),index=buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:e.key==='ArrowDown'?(index+1)%buttons.length:e.key==='ArrowUp'?(index-1+buttons.length)%buttons.length:-1;
    if(next>=0){e.preventDefault();buttons[next]?.focus();}
  }}>{items.map(item=><button key={item.label} role="menuitem" tabIndex={-1} type="button" disabled={item.disabled} onClick={()=>{onClose();item.action();}}>{item.label}</button>)}</div>
}
