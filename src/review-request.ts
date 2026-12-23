import { Octokit } from "@octokit/rest";
import type { Envio } from "./envio.ts";

const REVIEWER = "JJ";

/** Error al consultar GitHub; value contiene el error original de Octokit. */
export class GitHubReviewRequestError extends Error {
  constructor(readonly envio: Envio, readonly value: unknown) {
    super("No se pudo consultar la solicitud de revisión en GitHub");
    this.name = "GitHubReviewRequestError";
  }
}

/** Respuesta inesperada de GitHub; value contiene los datos recibidos. */
export class GitHubReviewResponseError extends Error {
  constructor(readonly envio: Envio, readonly value: unknown) {
    super("La respuesta de GitHub no contiene revisores válidos");
    this.name = "GitHubReviewResponseError";
  }
}

/** Comprueba si hay una revisión pendiente solicitada a JJ para el envío. */
export async function isReviewRequested(
  envio: Envio,
  github: Octokit = new Octokit(),
): Promise<boolean> {
  let data: unknown;
  try {
    const response = await github.rest.pulls.listRequestedReviewers({
      owner: envio.usuario,
      repo: envio.repositorio,
      pull_number: envio.numeroPullRequest,
    });
    data = response.data;
  } catch (error) {
    throw new GitHubReviewRequestError(envio, error);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("users" in data) ||
    !Array.isArray(data.users)
  ) {
    throw new GitHubReviewResponseError(envio, data);
  }

  let requested = false;
  for (const user of data.users as unknown[]) {
    if (
      typeof user !== "object" ||
      user === null ||
      !("login" in user) ||
      typeof user.login !== "string"
    ) {
      throw new GitHubReviewResponseError(envio, data);
    }
    if (user.login.toLowerCase() === REVIEWER.toLowerCase()) {
      requested = true;
    }
  }
  return requested;
}
