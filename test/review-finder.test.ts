import { Octokit } from "@octokit/rest";
import { describe, expect, mock, test } from "bun:test";
import { ReviewRequest, findReviewRequests } from "../src/index.ts";

describe("findReviewRequests", () => {
  test("returns requested reviews with the last review by JJ", async () => {
    const fetchMock = mock(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/requested_reviewers")) {
        return Response.json({
          users: url.includes("ivdash-alpha")
            ? [{ login: "JJ" }]
            : [],
          teams: [],
        });
      }
      if (url.includes("/pulls/101/reviews")) {
        return Response.json([
          { user: { login: "JJ" }, submitted_at: "2026-12-24T10:00:00Z" },
        ]);
      }
      throw new Error(`Petición inesperada: ${url}`);
    });
    const reviewRequest = new ReviewRequest(
      new Octokit({ request: { fetch: fetchMock } }),
    );

    const result = await findReviewRequests(
      4,
      "test/fixtures/objetivo-4.md",
      reviewRequest,
    );

    expect(result.errores).toEqual([]);
    expect(result.solicitadas).toHaveLength(1);
    expect(result.solicitadas[0].envio.numeroPullRequest).toBe(101);
    expect(result.solicitadas[0].lastReviewAt).toEqual(
      new Date("2026-12-24T10:00:00Z"),
    );
    expect(result.solicitadas[0].reviewCount).toBe(1);
  });
});
