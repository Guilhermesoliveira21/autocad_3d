export class ImportExchangeError extends Error {
  constructor(message: string, readonly code: string) {
    super(message)
    this.name = 'ImportExchangeError'
  }
}

export function abortIfRequested(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Importação cancelada.', 'AbortError')
}
