import { it, expect } from "vitest";
import { plan, passable, height, stats, year } from "./plan";
import { normalize, sample, valid } from "../shared/data";
const c = plan(sample);
it("rebuilds even if input order changes", () =>
  expect(plan({ ...sample, repos: sample.repos.slice().reverse() })).toEqual(
    c,
  ));
it("has exactly one lot per building", () => {
  expect(c.lots.filter((l) => l.r)).toHaveLength(sample.repos.length);
  expect(new Set(c.lots.map((l) => l.x + "," + l.z)).size).toBe(c.n * c.n);
});
it("keeps buildings separated and avenues connected", () => {
  for (const l of c.lots) expect(passable(l.x, l.z, c)).toBe(false);
  for (let x = -c.edge; x <= c.edge; x += 8)
    for (let z = -c.edge; z <= c.edge; z++) {
      expect(passable(x, z, c) && passable(z, x, c)).toBe(true);
    }
  expect(passable(4, 1000, c)).toBe(false);
});
it("grows with diminishing returns and caps height", () => {
  expect(height(1)).toBeGreaterThan(height(0));
  expect(height(1e9)).toBe(28);
  expect(height(1e5) - height(1e4)).toBeLessThan(height(1e4) - height(10));
});
it("uses creation year for history", () =>
  expect(sample.repos.filter((r) => year(r) <= 2019)).toHaveLength(6));
it("unlocks cosmetic labels only at thresholds", () => {
  expect(stats(sample).badges).toContain("Polyglot");
  expect(stats({ ...sample, repos: [] }).badges).toBe("");
});
it("deduplicates, drops private and disabled rows", () => {
  const r = sample.repos[0];
  expect(
    normalize([
      r,
      r,
      { ...r, id: 89, private: true },
      { ...r, id: 87, disabled: true },
    ]),
  ).toEqual([r]);
});
it("validates login and handles empty profiles", () => {
  expect(valid("test-dev")).toBe(true);
  expect(valid("../example")).toBe(false);
  expect(plan({ ...sample, repos: [] }).lots.every((l) => !l.r)).toBe(true);
});
