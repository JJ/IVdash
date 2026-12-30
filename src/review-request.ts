import { Octokit } from "@octokit/rest";
import type { Envio } from "./envio.ts";

const REVIEWER = "JJ";
const ONE_DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

/** Resumen de las revisiones enviadas por JJ para un pull request. */
export interface ReviewHistory {
  readonly reviewCount: number;
  readonly lastReviewAt: Date | null;
}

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

/** Consulta el estado de las revisiones de GitHub usando un cliente inyectado. */
export class ReviewRequest {
  constructor(private readonly github: Octokit = new Octokit()) {}

  /** Comprueba si hay una revisión pendiente solicitada a JJ para el envío. */
  async isRequested(envio: Envio): Promise<boolean> {
    let data: unknown;
    try {
      const response = await this.github.rest.pulls.listRequestedReviewers({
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
        return true;
      }
    }
    return false;
  }

  /** Devuelve el número de revisiones de JJ y su fecha más reciente. */
  async getReviewHistory(envio: Envio): Promise<ReviewHistory> {
    let data: unknown;
    try {
      data = await this.github.paginate(this.github.rest.pulls.listReviews, {
        owner: envio.usuario,
        repo: envio.repositorio,
        pull_number: envio.numeroPullRequest,
        per_page: 100,
      });
    } catch (error) {
      throw new GitHubReviewRequestError(envio, error);
    }

    if (!Array.isArray(data)) {
      throw new GitHubReviewResponseError(envio, data);
    }

    let reviewCount = 0;
    let lastReviewAt: Date | null = null;
    for (const review of data as unknown[]) {
      if (typeof review !== "object" || review === null) {
        throw new GitHubReviewResponseError(envio, data);
      }
      if (
        !("user" in review) ||
        typeof review.user !== "object" ||
        review.user === null ||
        !("login" in review.user) ||
        typeof review.user.login !== "string" ||
        review.user.login.toLowerCase() !== REVIEWER.toLowerCase()
      ) {
        continue;
      }
      if (
        !("submitted_at" in review) ||
        typeof review.submitted_at !== "string"
      ) {
        throw new GitHubReviewResponseError(envio, data);
      }

      const submittedAt = new Date(review.submitted_at);
      if (Number.isNaN(submittedAt.getTime())) {
        throw new GitHubReviewResponseError(envio, data);
      }
      reviewCount += 1;
      if (lastReviewAt === null || submittedAt > lastReviewAt) {
        lastReviewAt = submittedAt;
      }
    }
    return { reviewCount, lastReviewAt };
  }

  /** Devuelve la fecha de la última revisión enviada por JJ, si existe. */
  async getLastReviewAt(envio: Envio): Promise<Date | null> {
    return (await this.getReviewHistory(envio)).lastReviewAt;
  }
}

/** Conserva la API funcional anterior usando un servicio con cliente inyectado. */
export async function isReviewRequested(
  envio: Envio,
  github: Octokit = new Octokit(),
): Promise<boolean> {
  return new ReviewRequest(github).isRequested(envio);
}

/** Calcula los días completos transcurridos desde una revisión. */
export function daysSinceReview(reviewedAt: Date, now = new Date()): number {
  const elapsed = Math.max(0, now.getTime() - reviewedAt.getTime());
  return Math.floor(elapsed / ONE_DAY_IN_MILLISECONDS);
}
