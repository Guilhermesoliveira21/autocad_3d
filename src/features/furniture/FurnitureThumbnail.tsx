import { memo } from 'react'
import type { ReactNode } from 'react'
import type { FurnitureDefinition } from '../../types'
import { FurnitureIcon } from './FurnitureIconMap'

const Stroke = ({ children }: { children: ReactNode }) => <g fill="none" stroke="#40504b" strokeWidth="2" strokeLinejoin="round">{children}</g>

export const FurnitureThumbnail = memo(function FurnitureThumbnail({ item }: { item: FurnitureDefinition }) {
  if(item.modelFormat==='gltf'&&item.thumbnail.startsWith('/'))return <><img src={item.thumbnail} alt={`Miniatura real de ${item.name}`} loading="lazy"/><span className="furniture-kind-icon" title="Modelo 3D CC0"><FurnitureIcon kind={item.kind}/></span></>
  const fill = item.color, secondary = item.secondaryColor
  const common = { vectorEffect: 'non-scaling-stroke' as const }
  const drawing = (() => {
    if (item.kind === 'sofa') return <Stroke><rect x="12" y="23" width="72" height="35" rx="7" fill={fill}/><rect x="18" y="16" width="60" height="16" rx="5" fill={secondary}/><rect x="8" y="20" width="12" height="42" rx="4" fill={secondary}/><rect x="76" y="20" width="12" height="42" rx="4" fill={secondary}/><path d="M48 27v28"/></Stroke>
    if (item.kind === 'bed') return <Stroke><rect x="20" y="8" width="56" height="70" rx="4" fill={fill}/><rect x="16" y="6" width="64" height="8" rx="2" fill={secondary}/><rect x="25" y="17" width="21" height="15" rx="4" fill="#f7f3eb"/><rect x="50" y="17" width="21" height="15" rx="4" fill="#f7f3eb"/><path d="M20 38h56"/></Stroke>
    if (item.kind === 'tv') return <Stroke><rect x="10" y="13" width="76" height="51" rx="3" fill="#1f2928"/><rect x="15" y="18" width="66" height="41" rx="1" fill="#6e8e91"/><path d="M48 64v9M35 75h26"/></Stroke>
    if (item.kind === 'wardrobe' || item.kind === 'cabinet' || item.kind === 'storage') return <Stroke><rect x="15" y="9" width="66" height="65" rx="2" fill={fill}/><path d="M37 10v64M59 10v64M15 52h66"/><circle cx="33" cy="35" r="1.5" fill="#40504b"/><circle cx="55" cy="35" r="1.5" fill="#40504b"/><path d="M19 74v5M77 74v5"/></Stroke>
    if (item.kind === 'refrigerator') return <Stroke><rect x="24" y="5" width="48" height="75" rx="4" fill={fill}/><path d="M24 34h48M48 5v29M31 17v11M64 17v11M64 42v19"/></Stroke>
    if (item.kind === 'stove') return <Stroke><rect x="20" y="8" width="56" height="68" rx="3" fill={fill}/>{[[33,21],[63,21],[33,40],[63,40]].map(([x,y])=><circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill="#27312f"/>)}<rect x="27" y="53" width="42" height="18" rx="2" fill="#667674"/></Stroke>
    if (item.kind === 'sink') return <Stroke><rect x="8" y="17" width="80" height="50" rx="3" fill={fill}/><ellipse cx="48" cy="42" rx="22" ry="16" fill="#b9cccd"/><path d="M48 26V14c0-8 15-8 15 1v8"/><circle cx="48" cy="42" r="2" fill="#40504b"/></Stroke>
    if (item.kind === 'table' || item.kind === 'desk') return <Stroke>{item.name.toLowerCase().includes('redond')?<circle cx="48" cy="41" r="30" fill={fill}/>:<rect x="10" y="17" width="76" height="48" rx={item.name.toLowerCase().includes('oval')?20:4} fill={fill}/>}<circle cx="20" cy="26" r="3" fill={secondary}/><circle cx="76" cy="26" r="3" fill={secondary}/><circle cx="20" cy="57" r="3" fill={secondary}/><circle cx="76" cy="57" r="3" fill={secondary}/></Stroke>
    if (item.kind === 'chair') return <Stroke><rect x="25" y="25" width="46" height="38" rx="7" fill={fill}/><rect x="25" y="11" width="46" height="18" rx="5" fill={secondary}/><path d="M29 63v14M67 63v14"/></Stroke>
    if (item.kind === 'plant') return <Stroke><path d="M34 51h28l-4 28H38z" fill="#a36d4c"/>{[-24,-12,0,12,24].map((angle)=><ellipse key={angle} cx={48+angle*.55} cy={32-Math.abs(angle)*.25} rx="10" ry="20" transform={`rotate(${angle} ${48+angle*.55} ${32-Math.abs(angle)*.25})`} fill={fill}/>)}</Stroke>
    if (item.kind === 'rug' || item.kind === 'curtain') return <Stroke><rect x="15" y="8" width="66" height="70" rx="5" fill={fill}/><path d="M26 8v70M48 8v70M70 8v70" strokeDasharray="4 4"/></Stroke>
    if (item.kind === 'light') return <Stroke><path d="M31 33h34l-9-21H40z" fill={secondary}/><path d="M48 33v35M35 75h26"/><circle cx="48" cy="27" r="5" fill="#fff4b8"/></Stroke>
    if (item.kind === 'sanitary') return <Stroke><rect x="28" y="7" width="40" height="24" rx="4" fill={fill}/><ellipse cx="48" cy="51" rx="24" ry="27" fill={fill}/><ellipse cx="48" cy="49" rx="15" ry="18" fill="#b8d1d2"/></Stroke>
    if (item.kind === 'mirror') return <Stroke><rect x="25" y="5" width="46" height="74" rx="20" fill="#b8d4d7"/><path d="M34 19l23 45" stroke="#fff" opacity=".8"/></Stroke>
    if (item.kind === 'shelf') return <Stroke><path d="M17 12v63M79 12v63M17 28h62M17 50h62M17 72h62"/><rect x="21" y="15" width="14" height="12" fill={fill}/><rect x="42" y="31" width="18" height="18" fill={secondary}/><rect x="62" y="53" width="13" height="18" fill={fill}/></Stroke>
    if (item.kind === 'washer' || item.kind === 'appliance') return <Stroke><rect x="19" y="8" width="58" height="70" rx="5" fill={fill}/><circle cx="48" cy="49" r="20" fill="#91a9aa"/><circle cx="48" cy="49" r="13" fill="#d8e5e5"/><path d="M26 18h20M65 18h4"/></Stroke>
    return <Stroke><rect x="16" y="13" width="64" height="62" rx="5" fill={fill}/><path d="M24 25h48M24 38h48M24 51h48"/></Stroke>
  })()
  return <><svg viewBox="0 0 96 86" role="img" aria-label={`Miniatura de ${item.name}`}><g {...common}>{drawing}</g></svg><span className="furniture-kind-icon" title={item.kind}><FurnitureIcon kind={item.kind}/></span></>
})
