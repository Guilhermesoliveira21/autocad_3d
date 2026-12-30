import { useEffect, useRef } from 'react'
/** Focus containment and restoration for a mounted modal; does not alter its data. */
export function useDialogFocus<T extends HTMLElement = HTMLDivElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null), close = useRef(onClose), opener = useRef<HTMLElement | null>(null), generation = useRef({ value: 0 })
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => {
    if (!open) return
    const lifecycle = generation.current
    const currentGeneration = ++lifecycle.value
    const dialog = ref.current
    if (!dialog) return
    if (document.activeElement instanceof HTMLElement && !dialog.contains(document.activeElement)) opener.current = document.activeElement
    const previous = opener.current
    const elements = () => Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')).filter(el => el.getClientRects().length > 0)
    ;(elements()[0] ?? dialog).focus()
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close.current(); return }
      if (event.key === 'Tab') {
        const list = elements(), first = list[0], last = list.at(-1)
        if (!first) { event.preventDefault(); dialog.focus(); return }
        if (!dialog.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', key, true)
    return () => { document.removeEventListener('keydown', key, true); if (previous?.isConnected) queueMicrotask(() => { if (lifecycle.value === currentGeneration && previous.isConnected) previous.focus() }) }
  }, [open])
  return ref
}
