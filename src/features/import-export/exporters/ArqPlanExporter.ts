import JSZip from 'jszip'
import type { Project } from '@/types'
import type { ArqPlanManifest, ImportProgress } from '../domain/types'
import { abortIfRequested } from '../domain/errors'
import { sha256 } from '../services/crypto'
import { projectCounts, validateProject } from '../validators/projectValidator'

const APP_VERSION = '0.0.0'

export async function createArqPlanPackage(projectInput: Project, options: { signal?: AbortSignal; onProgress?: (progress: ImportProgress) => void } = {}) {
  const project = validateProject(projectInput)
  const projectJson = JSON.stringify(project, null, 2)
  const metadataJson = JSON.stringify({ name: project.name, exportedAt: new Date().toISOString(), counts: projectCounts(project), compatibility: { minimumFormatVersion: 1 } }, null, 2)
  options.onProgress?.({ percent: 10, stage: 'Validando projeto' })
  abortIfRequested(options.signal)
  const [projectHash, metadataHash] = await Promise.all([sha256(projectJson), sha256(metadataJson)])
  const manifest: ArqPlanManifest = {
    format: 'arqplan', formatVersion: 1, schemaVersion: 1, createdAt: new Date().toISOString(),
    generator: { name: 'ArqPlan Studio', version: APP_VERSION },
    project: { id: project.id, name: project.name },
    files: {
      'project.json': { sha256: projectHash, size: new Blob([projectJson]).size, mediaType: 'application/json' },
      'metadata.json': { sha256: metadataHash, size: new Blob([metadataJson]).size, mediaType: 'application/json' },
    },
  }
  const zip = new JSZip()
  zip.file('manifest.json', JSON.stringify(manifest, null, 2))
  zip.file('project.json', projectJson)
  zip.file('metadata.json', metadataJson)
  ;['assets/models/', 'assets/textures/', 'assets/materials/', 'assets/references/', 'renders/'].forEach(path => zip.folder(path))
  options.onProgress?.({ percent: 25, stage: 'Montando pacote versionado' })
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/vnd.arqplan+zip' }, metadata => {
    abortIfRequested(options.signal)
    options.onProgress?.({ percent: 25 + Math.round(metadata.percent * .75), stage: 'Compactando projeto' })
  })
  return { blob, manifest }
}

export function safeProjectFileName(name: string) {
  const safe = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100)
  return `${safe || 'projeto'}.arqplan`
}
