export class ImportExchangeError extends Error {
  public readonly code: string;

  constructor(message: string, code: string) {
    super(message);

    this.name = "ImportExchangeError";
    this.code = code;
  }
}
