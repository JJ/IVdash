import { Octokit } from "@octokit/rest";
import { fileURLToPath } from "node:url";
import type { Envio } from "../src/envio.ts";
import {
  findReviewRequests,
  type PendingReview,
} from "../src/review-finder.ts";
import {
  GitHubReviewRequestError,
  ReviewRequest,
  daysSinceReview,
} from "../src/review-request.ts";

const DEFAULT_MATURITY_DAYS = 4;

/** Lee el token de GitHub usando el entorno y, en su defecto, el CLI `gh`. */
async function readGitHubCliToken(): Promise<string | undefined> {
  try {
    const child = Bun.spawn(["gh", "auth", "token"], {
      stdout: "pipe",
      stderr: "ignore",
    });
    const [exitCode, output] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
    ]);
    const token = output.trim();
    return exitCode === 0 && token.length > 0 ? token : undefined;
  } catch {
    return undefined;
  }
}

/** Obtiene un token de GitHub del entorno o de la sesión autenticada de `gh`. */
export async function resolveGitHubToken(
  environment: Record<string, string | undefined> = process.env,
  readCliToken: () => Promise<string | undefined> = readGitHubCliToken,
): Promise<string> {
  const environmentToken =
    environment.GITHUB_TOKEN?.trim() || environment.GH_TOKEN?.trim();
  const token = environmentToken || (await readCliToken())?.trim();
  if (!token) {
    throw new Error(
      "No se encontró un token de GitHub; define GITHUB_TOKEN o ejecuta `gh auth login`",
    );
  }
  return token;
}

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

/** Ordena las solicitudes desde la más madura hasta la más reciente. */
export function sortByMaturity(requests: PendingReview[]): PendingReview[] {
  return [...requests].sort((left, right) => {
    if (left.lastReviewAt === null) {
      return right.lastReviewAt === null ? 0 : -1;
    }
    if (right.lastReviewAt === null) {
      return 1;
    }
    return left.lastReviewAt.getTime() - right.lastReviewAt.getTime();
  });
}

/** Lee el objetivo indicado y muestra los envíos pendientes de revisión. */
export async function main(args: string[]): Promise<void> {
  const { objective, maturityDays } = parseArguments(args);
  const filePath = fileURLToPath(
    new URL(`../../IV-/proyectos/objetivo-${objective}.md`, import.meta.url),
  );
  const github = new Octokit({ auth: await resolveGitHubToken() });
  const { solicitadas, errores } = await findReviewRequests(
    objective,
    filePath,
    new ReviewRequest(github),
  );

  for (const { envio, lastReviewAt } of sortByMaturity(solicitadas)) {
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
