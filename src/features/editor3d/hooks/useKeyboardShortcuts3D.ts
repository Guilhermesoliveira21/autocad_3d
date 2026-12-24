import { useEffect } from 'react'
import { usePlanStore } from '@/store'
import type { Editor3DTool } from '../components/Editor3DToolbar'

export function useKeyboardShortcuts3D(onToolChange:(tool:Editor3DTool)=>void,enabled=true){useEffect(()=>{if(!enabled)return;const handle=(event:KeyboardEvent)=>{const target=event.target as HTMLElement;if(target.matches('input,textarea,select')||target.isContentEditable||event.ctrlKey||event.metaKey)return;const map:Record<string,Editor3DTool>={v:'select',g:'translate',r:'rotate',s:'scale',p:'paint',f:'floor',n:'navigate'};const tool=map[event.key.toLowerCase()];if(tool){event.preventDefault();onToolChange(tool)}if(event.key==='Escape'){const state=usePlanStore.getState();if(state.interactionSnapshot)state.cancelInteraction();state.setSelected(null);onToolChange('select')}};window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle)},[onToolChange,enabled])}
