import { usePlanStore } from '@/store'

export function GraphicsQualitySelector(){const quality=usePlanStore(state=>state.graphicsQuality),setQuality=usePlanStore(state=>state.setGraphicsQuality);return <div className="quality-switch">{(['performance','balanced','high'] as const).map(mode=><button key={mode} className={quality===mode?'active':''} onClick={()=>setQuality(mode)}>{mode==='performance'?'Desempenho':mode==='balanced'?'Equilibrado':'Alta qualidade'}</button>)}</div>}
