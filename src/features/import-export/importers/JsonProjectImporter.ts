import type { ImportContext, ProjectImporter, ProjectImportResult } from '../domain/types'
import { ImportExchangeError, abortIfRequested } from '../domain/errors'
import { extensionOf } from '../services/fileFormat'
import { projectCounts, validateProject } from '../validators/projectValidator'

const MAX_JSON_BYTES = 25 * 1024 * 1024

export class JsonProjectImporter implements ProjectImporter {
  readonly format = 'json' as const
  canImport(file: File) { return extensionOf(file.name) === 'json' || file.type === 'application/json' }

  async import(file: File, context: ImportContext = {}): Promise<ProjectImportResult> {
    const started = performance.now()
    if (file.size > MAX_JSON_BYTES) throw new ImportExchangeError('O backup JSON excede o limite de 25 MB.', 'FILE_TOO_LARGE')
    abortIfRequested(context.signal)
    context.onProgress?.({ percent: 15, stage: 'Lendo o backup JSON' })
    const text = await file.text()
    abortIfRequested(context.signal)
    context.onProgress?.({ percent: 55, stage: 'Validando conteúdo e limites' })
    let parsed: unknown
    try { parsed = JSON.parse(text) } catch { throw new ImportExchangeError('O arquivo não contém JSON válido.', 'INVALID_JSON') }
    const project = validateProject(parsed)
    abortIfRequested(context.signal)
    context.onProgress?.({ percent: 100, stage: 'Backup validado' })
    return {
      project,
      report: { format: 'json', fileName: file.name, fileSize: file.size, durationMs: performance.now() - started, counts: projectCounts(project), issues: [{ level: 'info', message: 'Backup JSON compatível; será criado um novo projeto.' }] },
    }
  }
}
