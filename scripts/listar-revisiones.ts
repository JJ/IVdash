import { Octokit } from "@octokit/rest";
import { fileURLToPath } from "node:url";
import type { Envio } from "../src/envio.ts";
import { findReviewRequests } from "../src/review-finder.ts";
import {
  GitHubReviewRequestError,
  ReviewRequest,
  daysSinceReview,
} from "../src/review-request.ts";

const DEFAULT_MATURITY_DAYS = 4;

/** Interpreta el objetivo y el número opcional de días de maduración. */
export function parseArguments(args: string[]): {
  objective: number;
  maturityDays: number;
} {
  if (
    args.length < 1 ||
    args.length > 2 ||
    args.some((argument) => !/^[0-9]+$/.test(argument))
  ) {
    throw new TypeError(
      "Indica un objetivo y, opcionalmente, los días de maduración",
    );
  }

  const objective = Number(args[0]);
  const maturityDays = Number(args[1] ?? DEFAULT_MATURITY_DAYS);
  if (!Number.isSafeInteger(objective)) {
    throw new RangeError("El número de objetivo debe ser un entero seguro");
  }
  if (!Number.isSafeInteger(maturityDays) || maturityDays < 0) {
    throw new RangeError(
      "Los días de maduración deben ser un entero no negativo",
    );
  }
  return { objective, maturityDays };
}

/** Da formato a una solicitud según los días restantes hasta su maduración. */
export function formatReviewRequest(
  envio: Envio,
  lastReviewAt: Date | null,
  maturityDays: number = DEFAULT_MATURITY_DAYS,
  now = new Date(),
): string {
  const label = `${envio.usuario} → ${envio.url.href}`;
  if (lastReviewAt === null) {
    return label;
  }

  const age = daysSinceReview(lastReviewAt, now);
  const daysRemaining = maturityDays - age;
  if (daysRemaining <= 0) {
    return label;
  }

  const gray = daysRemaining >= 3 ? 238 : daysRemaining === 2 ? 244 : 250;
  return `\x1b[38;5;${gray}m${label}\x1b[0m`;
}

/** Lee el objetivo indicado y muestra los envíos pendientes de revisión. */
export async function main(args: string[]): Promise<void> {
  const { objective, maturityDays } = parseArguments(args);
  const filePath = fileURLToPath(
    new URL(`../../IV-/proyectos/objetivo-${objective}.md`, import.meta.url),
  );
  const github = new Octokit({ auth: process.env.GITHUB_TOKEN });
  const { solicitadas, errores } = await findReviewRequests(
    objective,
    filePath,
    new ReviewRequest(github),
  );

  for (const { envio, lastReviewAt } of solicitadas) {
    console.log(formatReviewRequest(envio, lastReviewAt, maturityDays));
  }
  for (const { envio, error } of errores) {
    const detalle =
      error instanceof GitHubReviewRequestError && error.value instanceof Error
        ? error.value.message
        : error instanceof Error
          ? error.message
          : String(error);
    console.error(`No se pudo consultar ${envio.url.href}: ${detalle}`);
  }
  if (errores.length > 0) {
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  try {
    await main(Bun.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
