import { describe, it, expect } from "vitest";
import { raster } from "../../apps/web/app/Raster";
import { createPool, advance } from "../../apps/web/app/Life";
import { sample } from "../shared/data";
import { plan } from "./plan";
describe("city simulation", () => {
  const city = plan(sample);
  const hero = { x: 4, z: 4, angle: 0 };
  it("keeps cars on roads and ships outside the shore", () => {
    const p = createPool(28, 1, 5);
    for (let i = 0; i < 50; i++) {
      advance(p, 28, i * 0.4, hero);
      expect(
        p.ships.every((s) => Math.max(Math.abs(s.x), Math.abs(s.z)) >= 33),
      ).toBe(true);
      expect(
        p.vehicles.every(
          (v) =>
            Math.min(
              ...[v.x, v.z].map((c) =>
                Math.abs(c - 8 * Math.round(c / 8 + 0.5) + 4),
              ),
            ) < 0.5,
        ),
      ).toBe(true);
    }
    expect(p.people[0].kit.length).toBeGreaterThan(10);
    expect(p.player.kit.length).toBeGreaterThan(20);
  });
  it("renders a selectable skyline with moving traffic without WebGL", () => {
    const r = raster(city, 480, 300, 0, 3000, 1, 0, 0);
    const a = r.draw(1, 0.65, 0.5, 5, 240, 160, hero).slice();
    expect(r.ids.some((id) => id > 0)).toBe(true);
    const b = r.draw(2, 0.65, 0.5, 5, 240, 160, hero);
    expect(b.some((val, i) => val !== a[i])).toBe(true);
    r.dispose();
  });
});
