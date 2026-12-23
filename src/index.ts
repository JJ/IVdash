export { Envio } from "./envio.ts";
export { readGithubPullRequestUrls } from "./github-pull-requests.ts";
export {
  GitHubReviewRequestError,
  GitHubReviewResponseError,
  isReviewRequested,
} from "./review-request.ts";

const applicationName = "IVdash";

export function run(): string {
  return `${applicationName}: panel de control para revisiones de proyectos de IV`;
}

if (import.meta.main) {
  console.log(run());
}
