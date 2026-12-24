export class ImportExchangeError extends Error {
  readonly code: string
  constructor(message: string, code: string) {
    super(message)
    this.name = 'ImportExchangeError'
    this.code = code
  }
}

export function abortIfRequested(signal?: AbortSignal): void {
  if (signal?.aborted) throw new ImportExchangeError('Operação cancelada.', 'IMPORT_CANCELLED')
}
