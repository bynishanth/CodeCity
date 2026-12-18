import { valid } from "./data";
export const topic = "codecity-skyline-club";
export type Member = {
  login: string;
  public_repos: number;
  followers: number;
  id: number;
};
export type SortKey = "public_repos" | "followers";
export function ranked(people: Member[], sort: SortKey) {
  return [
    ...new Map(
      people
        .filter(
          (p) =>
            valid(p.login) &&
            Number.isSafeInteger(p.public_repos) &&
            Number.isSafeInteger(p.followers),
        )
        .map((p) => [p.id, p]),
    ).values(),
  ].sort((a, b) => b[sort] - a[sort] || a.login.localeCompare(b.login));
}
export function query(place: string, language: string) {
  const region = place.trim();
  if (region && !/^[\p{L}\p{M} .'-]{1,42}$/u.test(region))
    throw Error("Use a city or region name.");
  if (language && !/^[a-zA-Z#+.]+$/.test(language))
    throw Error("Unknown language.");
  return [
    "type:user",
    "repos:>0",
    region ? 'location:"' + region + '"' : "",
    language ? "language:" + language : "",
  ]
    .filter(Boolean)
    .join(" ");
}
export function inviteParam(value: string) {
  return [
    ...new Set(
      value
        .split(",")
        .map((s) => s.trim().replace(/^@/, "").toLowerCase())
        .filter(valid),
    ),
  ].slice(0, 10);
}
const cache = new Map<string, { time: number; data: Promise<unknown> }>();
async function github<T>(path: string): Promise<T> {
  const item = cache.get(path);
  if (item && item.time > Date.now()) return item.data as Promise<T>;
  const data = fetch("https://api.github.com/" + path, {
    signal: AbortSignal.timeout(13000),
  })
    .then(async (r) => {
      if ([403, 429].includes(r.status))
        throw Error("GitHub limit reached. Try again later.");
      if (!r.ok)
        throw Error(
          r.status === 422
            ? "Try a different location or language."
            : "GitHub could not load that result.",
        );
      return r.json();
    })
    .catch((e) => {
      cache.delete(path);
      throw e;
    });
  cache.set(path, { time: Date.now() + 300000, data });
  return data;
}
export type Source = "Discover" | "Members" | "Friends";
export async function leaders(
  source: Source,
  place: string,
  language: string,
  list: string,
  sort: SortKey,
  page: number,
) {
  let logins: string[] = [],
    more = false;
  if (source === "Friends") {
    logins = inviteParam(list);
    if (!logins.length) throw Error("Add one or more GitHub usernames.");
  } else if (source === "Members") {
    const rows = await github<{
      items: { owner: { type: string; login: string } }[];
    }>(
      "search/repositories?q=topic:" +
        topic +
        "+fork:false&sort=updated&per_page=100",
    );
    const group = [
      ...new Set(
        rows.items
          .filter((a) => a.owner.type === "User")
          .map((a) => a.owner.login),
      ),
    ];
    logins = group.slice(page * 10, page * 10 + 10);
    more = group.length > (page + 1) * 10;
  } else {
    const args = new URLSearchParams({
      q: query(place, language),
      sort: sort === "followers" ? "followers" : "repositories",
      order: "desc",
      per_page: "10",
      page: String(page + 1),
    });
    const rows = await github<{
      items: { login: string }[];
      total_count: number;
    }>("search/users?" + args);
    logins = rows.items.map((a) => a.login);
    more = rows.total_count > (page + 1) * 10 && page < 99;
  }
  const found: Member[] = [];
  let failed = 0;
  for (let i = 0; i < logins.length; i += 3) {
    const results = await Promise.allSettled(
      logins
        .slice(i, i + 3)
        .filter(valid)
        .map((name) => github<Member>("users/" + name)),
    );
    results.forEach((r) => {
      if (r.status === "fulfilled") found.push(r.value);
      else failed++;
    });
  }
  if (failed && !found.length)
    throw Error(
      "No profiles could be verified. Check the usernames or try again after GitHub’s rate limit resets.",
    );
  return { rows: ranked(found, sort), more, failed };
}
