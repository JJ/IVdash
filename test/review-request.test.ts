import { Octokit } from "@octokit/rest";
import { describe, expect, mock, test } from "bun:test";
import {
  Envio,
  GitHubReviewRequestError,
  GitHubReviewResponseError,
  ReviewRequest,
  daysSinceReview,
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

describe("ReviewRequest", () => {
  const envio = new Envio(new URL("https://github.com/student/project/pull/42"), 0);

  test("gets the latest review submitted by JJ", async () => {
    const fetchMock = mock(async () =>
      Response.json([
        {
          user: { login: "other" },
          submitted_at: "2026-12-20T10:00:00Z",
        },
        { user: { login: "JJ" }, submitted_at: "2026-12-21T10:00:00Z" },
        { user: { login: "jj" }, submitted_at: "2026-12-23T10:00:00Z" },
      ]),
    );
    const request = new ReviewRequest(
      new Octokit({ request: { fetch: fetchMock } }),
    );

    expect(await request.getLastReviewAt(envio)).toEqual(
      new Date("2026-12-23T10:00:00Z"),
    );
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/repos/student/project/pulls/42/reviews",
    );
  });

  test("counts all reviews submitted by JJ", async () => {
    const fetchMock = mock(async () =>
      Response.json([
        { user: { login: "JJ" }, submitted_at: "2026-12-21T10:00:00Z" },
        { user: { login: "other" }, submitted_at: "2026-12-22T10:00:00Z" },
        { user: { login: "jj" }, submitted_at: "2026-12-23T10:00:00Z" },
      ]),
    );
    const request = new ReviewRequest(
      new Octokit({ request: { fetch: fetchMock } }),
    );

    expect(await request.getReviewHistory(envio)).toEqual({
      reviewCount: 2,
      lastReviewAt: new Date("2026-12-23T10:00:00Z"),
    });
  });

  test("returns null when JJ has not reviewed the pull request", async () => {
    const fetchMock = mock(async () =>
      Response.json([
        {
          user: { login: "other" },
          submitted_at: "2026-12-20T10:00:00Z",
        },
      ]),
    );
    const request = new ReviewRequest(
      new Octokit({ request: { fetch: fetchMock } }),
    );

    expect(await request.getLastReviewAt(envio)).toBeNull();
  });

  test("preserves malformed review data", async () => {
    const data = [{ user: { login: "JJ" }, submitted_at: null }];
    const fetchMock = mock(async () => Response.json(data));
    const request = new ReviewRequest(
      new Octokit({ request: { fetch: fetchMock } }),
    );

    await expect(request.getLastReviewAt(envio)).rejects.toMatchObject({
      name: "GitHubReviewResponseError",
      envio,
      value: data,
    });
  });
});

describe("daysSinceReview", () => {
  test("counts complete elapsed days without allowing negative ages", () => {
    const now = new Date("2026-12-24T12:00:00Z");

    expect(
      daysSinceReview(new Date("2026-12-21T12:00:00Z"), now),
    ).toBe(3);
    expect(
      daysSinceReview(new Date("2026-12-21T13:00:00Z"), now),
    ).toBe(2);
    expect(
      daysSinceReview(new Date("2026-12-25T12:00:00Z"), now),
    ).toBe(0);
  });
});
