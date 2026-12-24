import JSZip, { type JSZipObject } from 'jszip'
import { z } from 'zod'
import type { ArqPlanManifest, ImportContext, ProjectImporter, ProjectImportResult } from '../domain/types'
import { ImportExchangeError, abortIfRequested } from '../domain/errors'
import { extensionOf } from '../services/fileFormat'
import { sha256 } from '../services/crypto'
import { projectCounts, validateProject } from '../validators/projectValidator'

const MAX_PACKAGE_BYTES = 50 * 1024 * 1024
const MAX_PROJECT_BYTES = 25 * 1024 * 1024
const MAX_ENTRIES = 1_000
const manifestSchema = z.object({
  format: z.literal('arqplan'), formatVersion: z.literal(1), schemaVersion: z.literal(1),
  createdAt: z.string(), generator: z.object({ name: z.literal('ArqPlan Studio'), version: z.string() }),
  project: z.object({ id: z.string(), name: z.string() }),
  files: z.record(z.string(), z.object({ sha256: z.string().regex(/^[a-f0-9]{64}$/), size: z.number().int().nonnegative(), mediaType: z.string() })),
})

function unsafePath(entry: JSZipObject) {
  const original = (entry as JSZipObject & { unsafeOriginalName?: string }).unsafeOriginalName ?? entry.name
  return original.includes('..') || original.includes('\\') || original.startsWith('/') || /^[a-z]:/i.test(original)
}

async function readLimitedText(entry: JSZipObject | null, limit: number, label: string) {
  if (!entry || entry.dir) throw new ImportExchangeError(`${label} não encontrado no pacote.`, 'PACKAGE_ENTRY_MISSING')
  const text = await entry.async('string')
  if (new Blob([text]).size > limit) throw new ImportExchangeError(`${label} excede o limite permitido.`, 'PACKAGE_ENTRY_TOO_LARGE')
  return text
}

export class ArqPlanImporter implements ProjectImporter {
  readonly format = 'arqplan' as const
  canImport(file: File) { return extensionOf(file.name) === 'arqplan' || file.type === 'application/vnd.arqplan+zip' }

  async import(file: File, context: ImportContext = {}): Promise<ProjectImportResult> {
    const started = performance.now()
    if (file.size > MAX_PACKAGE_BYTES) throw new ImportExchangeError('O pacote .arqplan excede o limite de 50 MB.', 'FILE_TOO_LARGE')
    abortIfRequested(context.signal)
    context.onProgress?.({ percent: 10, stage: 'Lendo pacote compactado' })
    let zip: JSZip
    try { zip = await JSZip.loadAsync(await file.arrayBuffer(), { checkCRC32: true, createFolders: true }) }
    catch { throw new ImportExchangeError('O arquivo não é um pacote ZIP válido ou está corrompido.', 'INVALID_PACKAGE') }
    abortIfRequested(context.signal)
    const entries = Object.values(zip.files)
    if (entries.length > MAX_ENTRIES) throw new ImportExchangeError('O pacote excede o limite de 1.000 entradas.', 'ZIP_ENTRY_LIMIT')
    if (entries.some(unsafePath)) throw new ImportExchangeError('O pacote contém um caminho de arquivo inseguro.', 'ZIP_PATH_TRAVERSAL')
    context.onProgress?.({ percent: 35, stage: 'Validando manifesto e caminhos' })
    const manifestText = await readLimitedText(zip.file('manifest.json'), 64 * 1024, 'manifest.json')
    let manifestValue: unknown
    try { manifestValue = JSON.parse(manifestText) } catch { throw new ImportExchangeError('O manifesto não contém JSON válido.', 'INVALID_MANIFEST') }
    const manifestResult = manifestSchema.safeParse(manifestValue)
    if (!manifestResult.success) throw new ImportExchangeError('O manifesto é incompatível com a versão suportada.', 'UNSUPPORTED_MANIFEST')
    const manifest = manifestResult.data as ArqPlanManifest
    abortIfRequested(context.signal)
    context.onProgress?.({ percent: 55, stage: 'Verificando integridade do projeto' })
    const projectText = await readLimitedText(zip.file('project.json'), MAX_PROJECT_BYTES, 'project.json')
    const expected = manifest.files['project.json']
    if (!expected || expected.size !== new Blob([projectText]).size || expected.sha256 !== await sha256(projectText)) {
      throw new ImportExchangeError('A verificação de integridade de project.json falhou.', 'CHECKSUM_MISMATCH')
    }
    let projectValue: unknown
    try { projectValue = JSON.parse(projectText) } catch { throw new ImportExchangeError('project.json não contém JSON válido.', 'INVALID_PROJECT_JSON') }
    const project = validateProject(projectValue)
    abortIfRequested(context.signal)
    context.onProgress?.({ percent: 100, stage: 'Pacote validado' })
    return {
      project,
      report: {
        format: 'arqplan', fileName: file.name, fileSize: file.size, durationMs: performance.now() - started,
        counts: projectCounts(project), schemaVersion: manifest.schemaVersion,
        issues: [{ level: 'info', message: 'Manifesto, CRC e checksum SHA-256 validados.' }],
      },
    }
  }
}
