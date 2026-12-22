export class Envio {
  readonly objetivo: number;
  readonly usuario: string;
  readonly repositorio: string;
  readonly numeroPullRequest: number;
  readonly #url: string;

  constructor(url: URL, objetivo: number) {
    if (!Number.isSafeInteger(objetivo) || objetivo < 0) {
      throw new RangeError("El objetivo debe ser un entero no negativo seguro");
    }

    const urlString = url.href;
    const match =
      /^https:\/\/github\.com\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9._-]+)\/pull\/([1-9][0-9]*)$/.exec(
        urlString,
      );
    if (!match || !Number.isSafeInteger(Number(match[3]))) {
      throw new TypeError("La URL debe identificar un pull request de GitHub");
    }

    this.#url = urlString;
    this.objetivo = objetivo;
    this.usuario = match[1];
    this.repositorio = match[2];
    this.numeroPullRequest = Number(match[3]);
    Object.freeze(this);
  }

  get url(): URL {
    return new URL(this.#url);
  }

  esIgualA(otro: Envio): boolean {
    return this.#url === otro.#url;
  }
}
