import { describe, expect, test } from "bun:test";
import {
  formatReviewRequest,
  parseArguments,
} from "../scripts/listar-revisiones.ts";
import { Envio } from "../src/index.ts";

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
    const output = formatReviewRequest(envio, new Date(reviewedAt), 4, now);

    expect(output.startsWith(`\x1b[38;5;${color}m`)).toBe(true);
    expect(output.endsWith("\x1b[0m")).toBe(true);
  });

  test("does not dim mature or never-reviewed requests", () => {
    const mature = formatReviewRequest(
      envio,
      new Date("2026-12-20T12:00:00Z"),
      4,
      now,
    );
    const neverReviewed = formatReviewRequest(envio, null, 4, now);

    expect(mature).not.toContain("\x1b[");
    expect(neverReviewed).not.toContain("\x1b[");
  });
});
