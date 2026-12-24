import type { Project } from '@/types'

export type ImportFormat =
  | 'arqplan' | 'json' | 'dxf' | 'ifc' | 'svg' | 'pdf' | 'image'
  | 'gltf' | 'obj' | 'stl' | 'ply' | 'fbx' | 'dae' | 'proprietary'

export type ImportProgress = {
  percent: number
  stage: string
}

export type ImportIssue = {
  level: 'info' | 'warning' | 'error'
  message: string
}

export type ImportReport = {
  format: ImportFormat
  fileName: string
  fileSize: number
  durationMs: number
  counts: Record<string, number>
  issues: ImportIssue[]
  schemaVersion?: number
}

export type ProjectImportResult = {
  project: Project
  report: ImportReport
}

export type ImportContext = {
  signal?: AbortSignal
  onProgress?: (progress: ImportProgress) => void
}

export interface ProjectImporter {
  readonly format: ImportFormat
  canImport(file: File): boolean
  import(file: File, context?: ImportContext): Promise<ProjectImportResult>
}

export type ArqPlanManifest = {
  format: 'arqplan'
  formatVersion: 1
  schemaVersion: 1
  createdAt: string
  generator: { name: 'ArqPlan Studio'; version: string }
  project: { id: string; name: string }
  files: Record<string, { sha256: string; size: number; mediaType: string }>
}
