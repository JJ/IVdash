export { Envio } from "./envio.ts";

const applicationName = "IVdash";

export function run(): string {
  return `${applicationName}: panel de control para revisiones de proyectos de IV`;
}

if (import.meta.main) {
  console.log(run());
}
