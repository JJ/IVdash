import { Octokit } from "@octokit/rest";
import { fileURLToPath } from "node:url";
import { Envio } from "../src/envio.ts";
import { readGithubPullRequestUrls } from "../src/github-pull-requests.ts";
import {
  GitHubReviewRequestError,
  isReviewRequested,
} from "../src/review-request.ts";

/** Interpreta el único argumento de la línea de comandos como número de objetivo. */
export function parseObjetivo(args: string[]): number {
  if (args.length !== 1 || !/^[0-9]+$/.test(args[0])) {
    throw new TypeError("Indica un único número de objetivo entero no negativo");
  }
  const objetivo = Number(args[0]);
  if (!Number.isSafeInteger(objetivo)) {
    throw new RangeError("El número de objetivo debe ser un entero seguro");
  }
  return objetivo;
}

/** Busca las revisiones solicitadas y conserva los errores de cada envío. */
export async function buscarRevisiones(
  objetivo: number,
  filePath: string,
  github: Octokit,
): Promise<{
  solicitadas: Envio[];
  errores: { envio: Envio; error: unknown }[];
}> {
  const urls = await readGithubPullRequestUrls(filePath);
  const solicitadas: Envio[] = [];
  const errores: { envio: Envio; error: unknown }[] = [];

  for (const url of urls) {
    const envio = new Envio(url, objetivo);
    try {
      if (await isReviewRequested(envio, github)) {
        solicitadas.push(envio);
      }
    } catch (error) {
      errores.push({ envio, error });
    }
  }
  return { solicitadas, errores };
}

/** Lee el objetivo indicado y muestra los envíos pendientes de revisión. */
export async function main(args: string[]): Promise<void> {
  const objetivo = parseObjetivo(args);
  const filePath = fileURLToPath(
    new URL(`../../IV-/proyectos/objetivo-${objetivo}.md`, import.meta.url),
  );
  const github = new Octokit({ auth: process.env.GITHUB_TOKEN });
  const { solicitadas, errores } = await buscarRevisiones(objetivo, filePath, github);

  for (const envio of solicitadas) {
    console.log(`${envio.usuario} → ${envio.url.href}`);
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
