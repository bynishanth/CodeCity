export type Repo = {
  id: number;
  name: string;
  language: string | null;
  description: string | null;
  size: number;
  stargazers_count: number;
  forks_count: number;
  created_at: string;
  pushed_at: string | null;
  archived: boolean;
  open_issues_count: number;
  private?: boolean;
  disabled?: boolean;
};
export type Profile = {
  login: string;
  bio?: string;
  avatar_url?: string;
  public_repos: number;
  repos: Repo[];
  demo?: boolean;
  pins?: string[];
  page: number;
};
export const colors: Record<string, string> = {
  TypeScript: "#489cff",
  JavaScript: "#ffc852",
  Python: "#49edcb",
  Rust: "#ff835c",
  Java: "#f875a7",
  Go: "#38d7ff",
  "C++": "#b499ff",
  HTML: "#ff705f",
  CSS: "#a088ff",
  C: "#adc4cb",
  "Jupyter Notebook": "#ffa140",
};
export function tint(lang: string | null) {
  return colors[lang || ""] || "#b1bfdf";
}
export function rng(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const names =
  "horizon tidepool mono atlas pocket-db switchboard prisma flowkit spectre signal creek terra evergreen alpine drift arc forge lucid sketch cosmos transit stencil pilot glint prisma-cli microgrid radium graphite lumen neon windmill quartz metric glass circuit palette tempo spark marble mesh pulse nova kepler willow grove nebula pixel ark flux".split(
    " ",
  );
const random = rng(991);
export const sample: Profile = {
  demo: true,
  login: "Skyport",
  public_repos: names.length,
  page: 1,
  bio: "An offline example with fictional projects.",
  repos: names.map((name, i) => ({
    id: i + 1,
    name,
    description:
      "A fictional " +
      [
        "visualisation toolkit",
        "developer workspace",
        "design system",
        "data explorer",
      ][i % 4] +
      " in the CodeCity demo.",
    language: Object.keys(colors)[(i * 3) % 7],
    size: Math.round(
      10 ** (i === 0 ? 6.25 : i < 9 ? 3 + random() * 2.35 : 1 + random() * 2.4),
    ),
    stargazers_count: Math.round(random() * 350),
    forks_count: i,
    open_issues_count: i % 9,
    archived: i === 39,
    created_at: new Date(Date.UTC(2019, 2 * i)).toISOString(),
    pushed_at: "2026-05-01",
  })),
};
export const valid = (s: string) =>
  /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(s) && !s.includes("--");
const cache = new Map<string, { until: number; value: unknown }>();
export async function request<T>(path: string): Promise<T> {
  const hit = cache.get(path);
  if (hit && hit.until > Date.now()) return hit.value as T;
  const local =
    document.documentElement.hasAttribute("data-portable") ||
    location.protocol === "file:" ||
    location.protocol === "blob:";
  const response = await fetch(
    (local ? "https://api.github.com" : "/api") + path,
    { signal: AbortSignal.timeout(22000) },
  );
  if (!response.ok)
    throw Error(
      response.status === 404
        ? "No public result for this name."
        : [403, 429].includes(response.status)
          ? "GitHub request limit reached. Try later or explore the demo."
          : "GitHub is unavailable. Try again or explore the demo.",
    );
  const value = await response.json();
  cache.set(path, { value, until: Date.now() + 300000 });
  return value;
}
export function normalize(repos: Repo[]) {
  return Array.from(
    new Map(
      repos.filter((r) => !r.private && !r.disabled).map((r) => [r.id, r]),
    ).values(),
  );
}
export async function profile(
  name: string,
  stage: (s: string) => void,
  page = 1,
  current?: Profile,
): Promise<Profile> {
  if (!valid(name)) throw Error("Enter a GitHub username, without a URL.");
  stage("Reading GitHub profile…");
  const user = current || (await request<Profile>("/users/" + name));
  stage(
    "Reading repositories · page " +
      page +
      " of " +
      Math.max(1, Math.ceil(user.public_repos / 100)),
  );
  const rows = await request<Repo[]>(
    "/users/" + name + "/repos?per_page=100&page=" + page,
  );
  return {
    ...user,
    page,
    repos: normalize([...(current?.repos || []), ...rows]),
  };
}
