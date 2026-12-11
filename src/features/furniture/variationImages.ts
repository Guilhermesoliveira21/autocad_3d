import type { FurnitureInstance, Project } from "../../types";
import { getDefinition } from "./catalog";
export function variationImage(item: FurnitureInstance): string | undefined {
  const def = getDefinition(item.definitionId);
  if (!def || !item.definitionId.startsWith("arq-") || item.color.toLowerCase() !== def.defaultColor.toLowerCase() || item.secondaryColor.toLowerCase() !== def.secondaryColor.toLowerCase() || item.material !== def.material) return undefined;
  return def.image2D;
}
const cache = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<void>>();
export function cachedVariationImage(item: FurnitureInstance) { const src=variationImage(item); return src ? cache.get(src) : undefined; }
export async function preloadVariationImages(project: Project) {
  const sources = new Set(project.furniture.map(variationImage).filter((v): v is string => !!v));
  await Promise.all([...sources].map(src => {
    if (cache.has(src)) return Promise.resolve();
    const existing=pending.get(src); if(existing) return existing;
    const task=new Promise<void>(resolve => {const img=new Image();img.onload=()=>{cache.set(src,img);resolve();};img.onerror=()=>resolve();img.src=src;});
    pending.set(src,task);void task.then(()=>pending.delete(src));return task;
  }));
}
