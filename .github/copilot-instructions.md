# IVdash repository instructions

## Runtime and commands

- This project uses Bun 1.1 or newer. Install dependencies with `bun install`.
- `bun run dev` starts `src/index.ts` with watch mode.
- `bun run start` executes the application once.
- `bun run build` bundles `src/index.ts` to `dist/` for Bun.
- `bun run test` runs the complete Bun test suite.
- `bun run typecheck` runs `tsc --noEmit`.
- To run one test file: `bun test test/envio.test.ts`,
  `bun test test/index.test.ts`, or `bun test test/github-pull-requests.test.ts`.
- To filter tests by name: `bun test test/envio.test.ts -t "extracts the submission attributes"`.
- There is no lint script or lint configuration in the repository.

The GitHub Actions workflow in `.github/workflows/test.yml` installs with
`bun install --frozen-lockfile`, then runs both `bun run test` and
`bun run typecheck`.

## Architecture

- `src/index.ts` is the public entry point and package barrel. It exports `Envio`,
  exposes `run()`, and prints `run()` only when executed directly.
- `src/envio.ts` contains the `Envio` submission value object. It parses a
  GitHub pull-request URL, exposes owner/repository/PR fields, validates the
  objective, preserves an immutable snapshot of the URL, and compares submissions
  by exact URL.
- `src/github-pull-requests.ts` exports `readGithubPullRequestUrls`, an async
  helper that reads a text file and returns GitHub pull-request URLs in document
  order as `URL` objects. It is also exported from `src/index.ts`.
- Tests live in `test/` and use Bun's built-in test runner. `test/index.test.ts`
  checks the entry-point behavior; `test/envio.test.ts` checks URL parsing,
  reconstruction, equality, validation, and immutability;
  `test/github-pull-requests.test.ts` checks the domain and pull-request path of
  extracted URLs using an existing fixture.
- Markdown files under `test/fixtures/` are synthetic objective documents used as
  representative review tables, not application runtime data.

## Code conventions

- TypeScript is strict and ES modules (`tsconfig.json`). Source imports include
  explicit `.ts` extensions, as in `./envio.ts`.
- Preserve the project's Spanish public API and messages: class and method names
  such as `Envio`, `objetivo`, `esIgualA`, and `usuario` are intentional.
- Keep `Envio` immutable as a value object: public fields are `readonly`,
  the private URL snapshot cannot be mutated, and the instance is frozen.
- Validate constructor inputs at the boundary. Objectives must be safe,
  non-negative integers; PR URLs must exactly match
  `https://github.com/{owner}/{repository}/pull/{positive-integer}`.
- `#url` and `url` getter behavior are security/immutability boundaries: return
  a fresh `URL` and compare canonical stored strings, so caller mutations do not
  alter the submission.
- Tests use `bun:test`, `describe`, `test`, and `expect`; place new tests beside
  the existing tests in `test/`.
- For extraction tests, reuse existing fixtures and assert semantic properties
  of the results (URL objects, GitHub domain, and pull-request path) instead of
  hard-coding every URL in the fixture or creating duplicate test fixtures.
- Error messages and all user-facing UI needs to be in Spanish
- Always respect best practices in modularization and types.
- Always add docstrings when functions and classes are created

