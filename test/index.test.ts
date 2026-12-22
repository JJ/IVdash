import { describe, expect, test } from "bun:test";
import { run } from "../src/index.ts";

describe("IVdash", () => {
  test("returns the application description", () => {
    expect(run()).toBe(
      "IVdash: panel de control para revisiones de proyectos de IV",
    );
  });
});
