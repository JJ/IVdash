import { Octokit } from "@octokit/rest";
import { describe, expect, mock, test } from "bun:test";
import {
  Envio,
  GitHubReviewRequestError,
  GitHubReviewResponseError,
  isReviewRequested,
} from "../src/index.ts";

describe("isReviewRequested", () => {
  const envio = new Envio(new URL("https://github.com/student/project/pull/42"), 0);

  test("finds JJ among the requested reviewers, regardless of case", async () => {
    const fetchMock = mock(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      Response.json({ users: [{ login: "other" }, { login: "jj" }], teams: [] }),
    );
    const github = new Octokit({ request: { fetch: fetchMock } });

    expect(await isReviewRequested(envio, github)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://api.github.com/repos/student/project/pulls/42/requested_reviewers",
    );
  });

  test("returns false when JJ has no outstanding request", async () => {
    const fetchMock = mock(async () =>
      Response.json({ users: [{ login: "other" }], teams: [] }),
    );
    const github = new Octokit({ request: { fetch: fetchMock } });

    expect(await isReviewRequested(envio, github)).toBe(false);
  });

  test("preserves the Octokit error when the request fails", async () => {
    const fetchMock = mock(async () =>
      Response.json({ message: "Not Found" }, { status: 404 }),
    );
    const github = new Octokit({ request: { fetch: fetchMock } });

    try {
      await isReviewRequested(envio, github);
      throw new Error("Se esperaba un error de GitHub");
    } catch (error) {
      expect(error).toBeInstanceOf(GitHubReviewRequestError);
      expect((error as GitHubReviewRequestError).envio).toBe(envio);
      expect((error as GitHubReviewRequestError).value).toMatchObject({ status: 404 });
    }
  });

  test("preserves unexpected response data", async () => {
    const data = { users: [{ login: null }], teams: [] };
    const fetchMock = mock(async () => Response.json(data));
    const github = new Octokit({ request: { fetch: fetchMock } });

    try {
      await isReviewRequested(envio, github);
      throw new Error("Se esperaba un error de respuesta");
    } catch (error) {
      expect(error).toBeInstanceOf(GitHubReviewResponseError);
      expect((error as GitHubReviewResponseError).envio).toBe(envio);
      expect((error as GitHubReviewResponseError).value).toEqual(data);
    }
  });
});
