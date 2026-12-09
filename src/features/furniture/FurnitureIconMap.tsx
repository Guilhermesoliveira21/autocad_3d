import { Armchair, Bath, BedDouble, Box, Lamp, Leaf, Monitor, Refrigerator, Sofa, Table2, Tv, WashingMachine, type LucideIcon } from 'lucide-react'
import type { FurnitureKind } from '@/types'

const iconByKind: Partial<Record<FurnitureKind, LucideIcon>> = {
  sofa: Sofa,
  bed: BedDouble,
  table: Table2,
  desk: Table2,
  chair: Armchair,
  storage: Box,
  cabinet: Box,
  wardrobe: Box,
  shelf: Box,
  tv: Tv,
  electronics: Monitor,
  refrigerator: Refrigerator,
  stove: Refrigerator,
  appliance: Refrigerator,
  washer: WashingMachine,
  sanitary: Bath,
  sink: Bath,
  plant: Leaf,
  light: Lamp,
  decor: Lamp,
}

export function FurnitureIcon({ kind }: { kind: FurnitureKind }) {
  const Icon = iconByKind[kind] ?? Box
  return <Icon aria-hidden="true"/>
}
