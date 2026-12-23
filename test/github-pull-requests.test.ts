import { describe, expect, test } from "bun:test";
import { readGithubPullRequestUrls } from "../src/index.ts";

describe("readGithubPullRequestUrls", () => {
  test("returns GitHub pull request URLs from an objective fixture", async () => {
    const urls = await readGithubPullRequestUrls("test/fixtures/objetivo-4.md");

    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url).toBeInstanceOf(URL);
      expect(url.hostname).toBe("github.com");
      expect(url.pathname).toMatch(/^\/[^/]+\/[^/]+\/pull\/[1-9][0-9]*$/);
    }
  });
});
