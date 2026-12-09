export type HumanizedStyle = 'technical' | 'realistic' | 'minimal'
export type HumanizedLighting = 'neutral' | 'natural' | 'warm' | 'soft' | 'studio' | 'commercial'
export type HumanizedFormat = 'png' | 'jpeg' | 'pdf' | 'svg'
export type HumanizedTemplate = 'none' | 'real-estate' | 'builder' | 'architecture' | 'minimal' | 'premium' | 'social'

export type HumanizedAnnotation = {
  id: string
  text: string
  x: number
  y: number
  color: string
  fontSize: number
  opacity: number
  showArrow: boolean
}

export type HumanizedSettings = {
  style: HumanizedStyle
  lighting: HumanizedLighting
  template: HumanizedTemplate
  width: number
  height: number
  margin: number
  rotation: number
  background: string
  transparentBackground: boolean
  shadowIntensity: number
  showFurniture: boolean
  showDecoration: boolean
  showVegetation: boolean
  showRoomNames: boolean
  showAreas: boolean
  showDimensions: boolean
  showDoorSwing: boolean
  showElectrical: boolean
  showShadows: boolean
  showSuspendedCabinets: boolean
  annotations: HumanizedAnnotation[]
  projectLabel: string
  officeLabel: string
}

export const DEFAULT_HUMANIZED_SETTINGS: HumanizedSettings = {
  style:'realistic',lighting:'natural',template:'architecture',width:1920,height:1080,margin:80,rotation:0,
  background:'#f4f1ea',transparentBackground:false,shadowIntensity:.28,showFurniture:true,showDecoration:true,
  showVegetation:true,showRoomNames:true,showAreas:true,showDimensions:false,showDoorSwing:true,showElectrical:false,
  showShadows:true,showSuspendedCabinets:false,annotations:[],projectLabel:'',officeLabel:'ArqPlan Studio',
}

export const HUMANIZED_RESOLUTIONS = [
  {id:'full-hd',label:'Full HD · 1920 × 1080',width:1920,height:1080},
  {id:'qhd',label:'QHD · 2560 × 1440',width:2560,height:1440},
  {id:'4k',label:'4K · 3840 × 2160',width:3840,height:2160},
  {id:'instagram',label:'Instagram · 1080 × 1080',width:1080,height:1080},
  {id:'instagram-portrait',label:'Instagram vertical · 1080 × 1350',width:1080,height:1350},
  {id:'stories',label:'Stories · 1080 × 1920',width:1080,height:1920},
] as const
