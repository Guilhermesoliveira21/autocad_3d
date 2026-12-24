import type { ImportFormat } from '../domain/types'

const extensionMap: Record<string, ImportFormat> = {
  arqplan: 'arqplan', json: 'json', dxf: 'dxf', ifc: 'ifc', svg: 'svg', pdf: 'pdf',
  png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', glb: 'gltf', gltf: 'gltf',
  obj: 'obj', stl: 'stl', ply: 'ply', fbx: 'fbx', dae: 'dae', dwg: 'proprietary',
  skp: 'proprietary', rvt: 'proprietary', rfa: 'proprietary',
}

export function extensionOf(name: string) {
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/)
  return match?.[1] ?? ''
}

export function detectImportFormat(file: Pick<File, 'name' | 'type'>): ImportFormat | null {
  const byExtension = extensionMap[extensionOf(file.name)]
  if (byExtension) return byExtension
  if (file.type === 'application/json') return 'json'
  if (file.type.startsWith('image/')) return 'image'
  return null
}

export const formatGuidance: Record<ImportFormat, { label: string; available: boolean; guidance: string }> = {
  arqplan: { label: 'Projeto ArqPlan', available: true, guidance: 'Pacote nativo, compactado e versionado.' },
  json: { label: 'Backup JSON', available: true, guidance: 'Compatível com backups existentes do ArqPlan.' },
  dxf: { label: 'CAD · DXF', available: false, guidance: 'Parser e mapeamento de camadas previstos para a Fase 2.' },
  ifc: { label: 'BIM · IFC', available: false, guidance: 'Leitura BIM prevista para a Fase 5, após homologação de entidades.' },
  svg: { label: 'Desenho · SVG', available: false, guidance: 'Importação vetorial e sanitização previstas para a Fase 3.' },
  pdf: { label: 'Referência · PDF', available: false, guidance: 'Importação como referência prevista para a Fase 3.' },
  image: { label: 'Referência · imagem', available: false, guidance: 'Calibração de imagens prevista para a Fase 3.' },
  gltf: { label: 'Modelo · GLB/glTF', available: false, guidance: 'O editor 3D possui importação local isolada; integração ao Exchange está prevista para a Fase 4.' },
  obj: { label: 'Modelo · OBJ', available: false, guidance: 'Conversão para GLB é recomendada até a Fase 4.' },
  stl: { label: 'Modelo · STL', available: false, guidance: 'Conversão para GLB é recomendada até a Fase 4.' },
  ply: { label: 'Modelo · PLY', available: false, guidance: 'Conversão para GLB é recomendada até a Fase 4.' },
  fbx: { label: 'Modelo · FBX', available: false, guidance: 'Converta para GLB; suporte direto depende de homologação técnica.' },
  dae: { label: 'Modelo · DAE', available: false, guidance: 'Converta para GLB; suporte direto depende de homologação técnica.' },
  proprietary: { label: 'Formato proprietário', available: false, guidance: 'DWG, SKP, RVT e RFA não possuem importação direta validada. Exporte como DXF, IFC ou GLB no software de origem.' },
}
