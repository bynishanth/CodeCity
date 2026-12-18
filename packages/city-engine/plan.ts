import { Repo, rng, Profile } from "../shared/data";
export const height = (size: number) =>
  Math.min(28, 2 + 0.65 * Math.log10(1 + Math.max(0, size)) ** 2);
export type Lot = { x: number; z: number; r?: Repo; h: number; seed: number };
export function plan(p: Profile) {
  const n = Math.max(3, Math.ceil(Math.sqrt(p.repos.length)) | 1);
  const rand = rng(120);
  const lots: Lot[] = Array.from({ length: n * n }, (_, i) => ({
    x: ((i % n) - (n - 1) / 2) * 8,
    z: (Math.floor(i / n) - (n - 1) / 2) * 8,
    h: 0,
    seed: i + 99,
  }));
  const list = p.repos
    .slice()
    .sort(
      (a, b) =>
        Number(p.pins?.includes(b.name) || false) -
          Number(p.pins?.includes(a.name) || false) ||
        a.created_at.localeCompare(b.created_at) ||
        a.id - b.id,
    );
  const free = lots.slice();
  const anchors = new Map<string, Lot>();
  for (const r of list) {
    const key = r.language || "Other",
      anchor = anchors.get(key);
    let best = 0,
      min = Infinity;
    free.forEach(({ x, z }, i) => {
      const score =
        Math.hypot(x, z) +
        (anchor && !p.demo
          ? 0.75 * Math.hypot(anchor.x - x, anchor.z - z)
          : 0) +
        rand() * 4;
      if (score < min) {
        best = i;
        min = score;
      }
    });
    const lot = free.splice(best, 1)[0];
    if (!anchor) anchors.set(key, lot);
    Object.assign(lot, { r, h: height(r.size), seed: r.id });
  }
  return { lots, n, edge: n * 4 };
}
export type Plan = ReturnType<typeof plan>;
export function passable(x: number, z: number, city: Plan) {
  return (
    Math.max(Math.abs(x), Math.abs(z)) <= city.edge + 0.5 &&
    (Math.abs(x - 8 * Math.round(x / 8)) > 2.95 ||
      Math.abs(z - 8 * Math.round(z / 8)) > 2.95)
  );
}
export const year = (r: Repo) => Number(r.created_at.slice(0, 4));
export function stats(p: Profile) {
  const rs = p.repos,
    langs = new Set(rs.map((r) => r.language).filter(Boolean)),
    stars = rs.reduce((s, r) => s + r.stargazers_count, 0);
  return {
    languages: langs.size,
    stars,
    forks: rs.reduce((s, r) => s + r.forks_count, 0),
    badges: [
      rs.length && "First Brick",
      rs.length >= 10 && "Architect",
      rs.length >= 25 && "Skyline Builder",
      langs.size >= 5 && "Polyglot",
      stars >= 100 && "Rising Star",
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
