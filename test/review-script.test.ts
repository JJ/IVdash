import { describe, expect, test } from "bun:test";
import {
  formatReviewRequest,
  parseArguments,
  resolveGitHubToken,
  sortByMaturity,
} from "../scripts/listar-revisiones.ts";
import { Envio } from "../src/index.ts";

describe("resolveGitHubToken", () => {
  test("prefers the GitHub environment tokens", async () => {
    const readCliToken = async () => {
      throw new Error("No debe ejecutarse gh");
    };

    expect(
      await resolveGitHubToken(
        { GITHUB_TOKEN: " github-token " },
        readCliToken,
      ),
    ).toBe("github-token");
    expect(
      await resolveGitHubToken({ GH_TOKEN: " gh-token " }, readCliToken),
    ).toBe("gh-token");
  });

  test("reads the token from gh when no environment token exists", async () => {
    expect(
      await resolveGitHubToken({}, async () => " cli-token\n"),
    ).toBe("cli-token");
  });

  test("reports missing authentication", async () => {
    await expect(
      resolveGitHubToken({}, async () => undefined),
    ).rejects.toThrow("gh auth login");
  });
});

describe("parseArguments", () => {
  test("uses four days of maturity by default and accepts an override", () => {
    expect(parseArguments(["3"])).toEqual({
      objective: 3,
      maturityDays: 4,
    });
    expect(parseArguments(["3", "7"])).toEqual({
      objective: 3,
      maturityDays: 7,
    });
  });

  test("allows zero days to disable maturation delay", () => {
    expect(parseArguments(["3", "0"]).maturityDays).toBe(0);
  });
});

describe("formatReviewRequest", () => {
  const envio = new Envio(
    new URL("https://github.com/student/project/pull/42"),
    3,
  );
  const now = new Date("2026-12-24T12:00:00Z");

  test.each([
    ["2026-12-21T12:00:00Z", 250],
    ["2026-12-22T12:00:00Z", 244],
    ["2026-12-23T12:00:00Z", 238],
  ])("uses the maturity shade for %s", (reviewedAt, color) => {
    const output = formatReviewRequest(
      envio,
      new Date(reviewedAt),
      0,
      4,
      now,
    );

    expect(output).toContain(`\x1b[38;5;${color}m`);
    expect(output.endsWith("\x1b[0m")).toBe(true);
  });

  test("does not dim mature or never-reviewed requests", () => {
    const mature = formatReviewRequest(
      envio,
      new Date("2026-12-20T12:00:00Z"),
      0,
      4,
      now,
    );
    const neverReviewed = formatReviewRequest(envio, null, 0, 4, now);

    expect(mature).not.toContain("\x1b[38;5;238m");
    expect(neverReviewed).not.toContain("\x1b[38;5;238m");
  });

  test.each([
    [0, "⓪", 32],
    [3, "③", 32],
    [4, "④", 208],
    [5, "⑤", 208],
    [6, "⑥", 31],
  ])("shows %s revisions with its traffic-light color", (count, circle, color) => {
    const output = formatReviewRequest(envio, null, count, 4, now);

    expect(output.startsWith(`\x1b[38;5;${color}m${circle}\x1b[0m `)).toBe(
      true,
    );
  });
});

describe("sortByMaturity", () => {
  test("puts mature reviews first and sorts them by revision count", () => {
    const recent = new Envio(
      new URL("https://github.com/student/recent/pull/1"),
      3,
    );
    const neverReviewed = new Envio(
      new URL("https://github.com/student/new/pull/2"),
      3,
    );
    const old = new Envio(
      new URL("https://github.com/student/old/pull/3"),
      3,
    );
    const requests = [
      {
        envio: recent,
        reviewCount: 0,
        lastReviewAt: new Date("2026-12-24T12:00:00Z"),
      },
      { envio: neverReviewed, reviewCount: 2, lastReviewAt: null },
      {
        envio: old,
        reviewCount: 5,
        lastReviewAt: new Date("2026-12-20T12:00:00Z"),
      },
    ];

    const sorted = sortByMaturity(
      requests,
      4,
      new Date("2026-12-24T12:00:00Z"),
    );

    expect(sorted.map(({ envio }) => envio)).toEqual([
      neverReviewed,
      old,
      recent,
    ]);
    expect(requests.map(({ envio }) => envio)).toEqual([
      recent,
      neverReviewed,
      old,
    ]);
  });
});
