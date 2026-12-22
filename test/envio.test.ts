import { describe, expect, test } from "bun:test";
import { Envio } from "../src/index.ts";

describe("Envio", () => {
  test("extracts the submission attributes from a GitHub pull request URL", () => {
    const url = new URL("https://github.com/student-a17/ivdash-alpha/pull/22");
    const envio = new Envio(url, 0);

    expect(envio.url.href).toBe(url.href);
    expect(envio.objetivo).toBe(0);
    expect(envio.usuario).toBe("student-a17");
    expect(envio.repositorio).toBe("ivdash-alpha");
    expect(envio.numeroPullRequest).toBe(22);
  });

  test("reconstructs the URL from its extracted attributes", () => {
    const envio = new Envio(
      new URL("https://github.com/student-a17/ivdash-alpha/pull/22"),
      3,
    );
    const url = `https://github.com/${envio.usuario}/${envio.repositorio}/pull/${envio.numeroPullRequest}`;

    expect(url).toBe(envio.url.href);
  });

  test("compares exact URLs independently of the objective", () => {
    const first = new Envio(new URL("https://github.com/User/repo/pull/1"), 1);
    const sameUrl = new Envio(new URL("https://github.com/User/repo/pull/1"), 2);
    const differentCase = new Envio(
      new URL("https://github.com/user/repo/pull/1"),
      1,
    );
    const differentPr = new Envio(new URL("https://github.com/User/repo/pull/2"), 1);

    expect(first.esIgualA(sameUrl)).toBe(true);
    expect(first.esIgualA(differentCase)).toBe(false);
    expect(first.esIgualA(differentPr)).toBe(false);
  });

  test("is immutable, including its URL", () => {
    const url = new URL("https://github.com/user/repo/pull/1");
    const envio = new Envio(url, 1);

    expect(Object.isFrozen(envio)).toBe(true);
    expect(Reflect.set(envio, "objetivo", 2)).toBe(false);
    expect(Reflect.set(envio, "usuario", "other")).toBe(false);
    expect(Reflect.set(envio, "repositorio", "other")).toBe(false);
    expect(Reflect.set(envio, "numeroPullRequest", 2)).toBe(false);
    expect(Reflect.set(envio, "url", new URL("https://github.com/other/repo/pull/2"))).toBe(false);
    expect(Reflect.set(envio, "extra", true)).toBe(false);
    url.pathname = "/other/repo/pull/2";
    envio.url.pathname = "/another/repo/pull/3";

    expect(envio.url.href).toBe("https://github.com/user/repo/pull/1");
    expect(envio.objetivo).toBe(1);
    expect(envio.usuario).toBe("user");
    expect(envio.repositorio).toBe("repo");
    expect(envio.numeroPullRequest).toBe(1);
  });
});
