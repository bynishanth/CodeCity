import { describe, it, expect, vi, afterEach } from "vitest";
import { ranked, inviteParam, query, leaders } from "./rank";
const a = { id: 7, login: "octo", followers: 8, public_repos: 21 },
  b = { id: 8, login: "city", followers: 18, public_repos: 2 };
describe("community", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("ranks public repo totals, eliminating duplicates", () =>
    expect(ranked([b, a, a], "public_repos")).toEqual([a, b]));
  it("orders by followers independently", () =>
    expect(ranked([a, b], "followers")).toEqual([b, a]));
  it("limits and validates friend links", () => {
    expect(inviteParam("abc,@ABC,bad/name,xyz")).toEqual(["abc", "xyz"]);
    expect(
      inviteParam(
        Array(22)
          .fill(0)
          .map((_, i) => "dev" + i)
          .join(","),
      ),
    ).toHaveLength(10);
  });
  it("validates search qualifiers", () => {
    expect(query("Chennai", "C++")).toContain(
      'location:"Chennai" language:C++',
    );
    expect(() => query("foo repos:2", "")).toThrow();
  });
  it("reports missing profiles without ranking made-up data", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.endsWith("absent")
        ? new Response("", { status: 404 })
        : Response.json(a),
    );
    const result = await leaders(
      "Friends",
      "",
      "",
      "octo,absent",
      "public_repos",
      0,
    );
    expect(result.rows).toEqual([a]);
    expect(result.failed).toEqual(1);
  });
  it("only counts unique individual opt-ins", async () => {
    const owner = { login: "city", type: "User" };
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("search/repositories")
        ? Response.json({
            items: [
              { owner },
              { owner },
              { owner: { type: "Organization", login: "org" } },
            ],
          })
        : Response.json(b),
    );
    const result = await leaders("Members", "", "", "", "public_repos", 0);
    expect(result.rows).toEqual([b]);
  });
});
