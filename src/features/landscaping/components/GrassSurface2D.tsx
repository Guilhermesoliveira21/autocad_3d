import { memo, useMemo } from "react";
import { Circle, Group, Line, Rect } from "react-konva";
import type { FurnitureInstance } from "../../../types";
import { getGrassSpecies } from "../catalog/grassCatalog";
import { grassProperties } from "../utils/grassProperties";
import { hashString, seeded } from "../utils/grassDistribution";

const PPM = 80;
export const GrassSurface2D = memo(function GrassSurface2D({ item, mode = "humanized" }: { item: FurnitureInstance; mode?: "technical" | "humanized" }) {
  const species = getGrassSpecies(item.definitionId), properties = grassProperties(item), w = item.width * PPM, h = item.depth * PPM;
  const marks = useMemo(() => {
    const random = seeded(hashString(item.definitionId));
    const count = Math.min(520, Math.max(55, Math.round(item.width * item.depth * 22 * properties.density / Math.max(.3, properties.textureScale))));
    return Array.from({ length: count }, (_, index) => ({ index, x: (random() - .5) * w, y: (random() - .5) * h, length: 2 + random() * 7 * (1 + properties.irregularity), angle: -32 + random() * 64, tone: random(), dry: random() * 100 < properties.dryPercentage, soil: random() * 100 < properties.soilPercentage }));
  }, [item.definitionId, item.width, item.depth, properties.density, properties.textureScale, properties.irregularity, properties.dryPercentage, properties.soilPercentage, w, h]);
  if (mode === "technical") return <Group><Rect x={-w/2} y={-h/2} width={w} height={h} fill="#eef4e9" stroke="#52734a" strokeWidth={1.2}/>{Array.from({length:Math.ceil((w+h)/18)},(_,index)=><Line key={index} points={[-w/2+index*18,-h/2,-w/2+index*18-h,h/2]} stroke="#7b9b70" strokeWidth={.8}/>)}</Group>;
  return <Group clipX={-w/2} clipY={-h/2} clipWidth={w} clipHeight={h} rotation={properties.textureRotation}>
    <Rect x={-w/2} y={-h/2} width={w} height={h} fill={item.color}/>
    {marks.map(mark => mark.soil ? <Circle key={mark.index} x={mark.x} y={mark.y} radius={1.2 + mark.tone * 2.6} fill="#756044" opacity={.42}/> : <Line key={mark.index} x={mark.x} y={mark.y} rotation={mark.angle} points={[0,mark.length/2,0,-mark.length/2]} stroke={mark.dry ? "#b6a263" : mark.tone > .55 ? item.secondaryColor : species.color} opacity={.28 + mark.tone * .48} strokeWidth={.55 + mark.tone * .9} lineCap="round"/>)}
    {item.definitionId === "grass-small-flowers" && marks.filter((_, index) => index % 29 === 0).map(mark => <Circle key={`flower-${mark.index}`} x={mark.x} y={mark.y} radius={1.3} fill={mark.index % 2 ? "#f4d7df" : "#f4e8c2"}/>)}
  </Group>;
});
