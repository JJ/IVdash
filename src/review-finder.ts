import { Envio } from "./envio.ts";
import { readGithubPullRequestUrls } from "./github-pull-requests.ts";
import { ReviewRequest } from "./review-request.ts";

export interface PendingReview {
  envio: Envio;
  reviewCount: number;
  lastReviewAt: Date | null;
}

/** Busca las revisiones solicitadas e incluye la última revisión previa de JJ. */
export async function findReviewRequests(
  objetivo: number,
  filePath: string,
  reviewRequest: ReviewRequest = new ReviewRequest(),
): Promise<{
  solicitadas: PendingReview[];
  errores: { envio: Envio; error: unknown }[];
}> {
  const urls = await readGithubPullRequestUrls(filePath);
  const solicitadas: PendingReview[] = [];
  const errores: { envio: Envio; error: unknown }[] = [];

  for (const url of urls) {
    const envio = new Envio(url, objetivo);
    try {
      if (await reviewRequest.isRequested(envio)) {
        const history = await reviewRequest.getReviewHistory(envio);
        solicitadas.push({ envio, ...history });
      }
    } catch (error) {
      errores.push({ envio, error });
    }
  }
  return { solicitadas, errores };
}
