import type { FurnitureDefinition } from "../../../types";
import { getGrassSpecies } from "../catalog/grassCatalog";

export function GrassThumbnail({ item }: { item: FurnitureDefinition }) {
  const species = getGrassSpecies(item.id);
  return <svg viewBox="0 0 96 84" width="100%" height="100%" role="img" aria-label={item.name}>
    <defs><linearGradient id={`grass-${item.id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={species.color}/><stop offset="1" stopColor={species.secondaryColor}/></linearGradient><pattern id={`blade-${item.id}`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><path d="M1 9 3 2M5 9 7 1M8 9 9 5" stroke="#dce9b8" strokeOpacity=".3" strokeWidth="1"/></pattern></defs>
    <rect x="7" y="6" width="82" height="72" rx="6" fill={`url(#grass-${item.id})`}/><rect x="7" y="6" width="82" height="72" rx="6" fill={`url(#blade-${item.id})`}/>
    {item.id === "grass-small-flowers" && <g fill="#f6dce9"><circle cx="26" cy="24" r="2"/><circle cx="63" cy="32" r="1.8"/><circle cx="43" cy="59" r="2"/><circle cx="77" cy="65" r="1.6"/></g>}
    {species.dryPercentage > 20 && <path d="M8 60Q32 48 51 64T89 54V78H8Z" fill="#c1aa66" opacity=".55"/>}
  </svg>;
}
