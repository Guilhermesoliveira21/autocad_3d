import type { PlannedFurnitureConfig } from '../../../types'

export type LayoutModule = { key: string; x: number; y: number; rotation: number; config: PlannedFurnitureConfig }
const count = (n: number) => Math.max(0, Math.min(20, Math.round(n) || 0))

/** Coordinates in metres; front faces point into the space enclosed by the runs. */
export function layoutModules(c: PlannedFurnitureConfig): LayoutModule[] {
  const l = c.placementLayout
  const base = { ...c, placementLayout: undefined }
  if (!l) return [{key:'main-0', x:0,y:0,rotation:0,config:base}]
  function module(key: string): PlannedFurnitureConfig {
    const patch = l?.overrides?.[key]
    if (!patch || base.freeParts !== undefined || base.interiorShelves !== undefined) return base
    const width = Math.max(.2, Math.min(5, Number.isFinite(patch.width) ? patch.width! : base.width))
    const height = Math.max(.2, Math.min(4, Number.isFinite(patch.height) ? patch.height! : base.height))
    return {...base, width, height, doors: patch.doors === undefined ? base.doors : count(patch.doors), drawers: patch.drawers === undefined ? base.drawers : count(patch.drawers), shelves: patch.shelves === undefined ? base.shelves : count(patch.shelves)}
  }
  const result: LayoutModule[] = []
  // Anchor is the centre of the first cabinet, independent of its width.
  const start = -module('main-0').width / 2
  let cursor = start
  for(let i=0;i<Math.max(1,count(l.main));i++) {
    const key = 'main-'+i, config=module(key)
    result.push({key,x:cursor+config.width/2,y:0,rotation:0,config})
    cursor += config.width
  }
  for(const side of ['left','right'] as const) {
    if(l.shape==='I'||(l.shape==='L'&&side==='right')) continue
    let depthCursor = c.depth/2
    for(let i=0;i<count(l[side]);i++) {
      const key=side+'-'+i, config=module(key)
      result.push({key,x:side==='left'?start+c.depth/2:cursor-c.depth/2,y:depthCursor+config.width/2,rotation:side==='left'?270:90,config})
      depthCursor+=config.width
    }
  }
  return result
}

export function layoutBounds(m: LayoutModule) {
  const turned=m.rotation%180!==0
  const w=turned?m.config.depth:m.config.width, d=turned?m.config.width:m.config.depth
  return {left:m.x-w/2,right:m.x+w/2,top:m.y-d/2,bottom:m.y+d/2}
}
export function layoutIssues(c: PlannedFurnitureConfig): string[] {
  const boxes=layoutModules(c).map(layoutBounds)
  for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++){
    const a=boxes[i],b=boxes[j]
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1e-6&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1e-6)
      return ['Os módulos se sobrepõem. Amplie o trecho principal ou reduza a profundidade.']
  }
  return []
}
