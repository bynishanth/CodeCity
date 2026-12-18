import { expect, it, vi } from "vitest";
import { profile } from "./data";
it("uses public data and no secrets in the portable release", async () => {
  vi.stubGlobal("document", { documentElement: { hasAttribute: () => true } });
  const fetcher = vi.fn(async (url: string) =>
    Response.json(
      url.includes("/repos?")
        ? [{ id: 65, name: "demo" }]
        : { login: "city-test", public_repos: 1 },
    ),
  );
  vi.stubGlobal("fetch", fetcher);
  try {
    const p = await profile("city-test", () => {});
    expect(p.repos[0].id).toBe(65);
    expect(fetcher.mock.calls.map((c) => c[0])).toEqual([
      "https://api.github.com/users/city-test",
      "https://api.github.com/users/city-test/repos?per_page=100&page=1",
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});
