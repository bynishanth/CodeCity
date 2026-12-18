import { useEffect, useState } from "react";
import {
  ChevronRight,
  Users,
  Trophy,
  MapPin,
  Search,
  Link2,
  ArrowLeft,
  ArrowRight,
  GitFork,
} from "lucide-react";
import {
  leaders,
  Source,
  SortKey,
  Member,
  topic,
  inviteParam,
} from "../../../packages/shared/rank";
export const shareable = location.protocol.startsWith("http");
export const pageURL = (params: Record<string, string>) => {
  const u = new URL(location.href);
  u.hash = "";
  u.search = "";
  if (u.pathname.startsWith("/city/")) u.pathname = "/";
  for (const key in params) u.searchParams.set(key, params[key]);
  return u.href;
};
const initial = new URLSearchParams(location.search).get("friends") || "";
export function Board({
  visit,
  me,
}: {
  visit: (n: string) => void;
  me: string;
}) {
  const [source, tab] = useState<Source>(initial ? "Friends" : "Discover"),
    [place, city] = useState(""),
    [language, lang] = useState(""),
    [friends, names] = useState(initial || me);
  const [busy, loading] = useState(false),
    [message, msg] = useState(""),
    [people, list] = useState<Member[]>([]),
    [offset, page] = useState(0),
    [more, next] = useState(false),
    [by, sort] = useState<SortKey>("public_repos");
  const [input, fill] = useState(place),
    [group, edit] = useState(friends),
    [version, reload] = useState(0);
  useEffect(() => {
    let active = true;
    list([]);
    msg("");
    next(false);
    if (source === "Friends" && !friends) {
      loading(false);
      return;
    }
    loading(true);
    leaders(source, place, language, friends, by, offset)
      .then((data) => {
        if (!active) return;
        list(data.rows);
        next(data.more);
        if (!data.rows.length)
          msg(
            source === "Members"
              ? "No indexed member cities on this page. You can be the first to join."
              : "No matches. Try a broader search.",
          );
        if (data.failed)
          msg(data.failed + " unavailable profiles were omitted.");
      })
      .catch((e) => {
        if (active)
          msg(
            e instanceof TypeError
              ? "GitHub is unreachable. Check your network or try again."
              : e.message,
          );
      })
      .finally(() => {
        if (active) loading(false);
      });
    return () => {
      active = false;
    };
  }, [source, place, language, friends, offset, by, version]);
  const invite = pageURL({ friends: inviteParam(friends).join(",") });
  return (
    <>
      <small className="eyebrow">
        <Trophy /> COMMUNITY
      </small>
      <h2>City leaderboard</h2>
      <div className="tabs">
        {(["Discover", "Members", "Friends"] as const).map((s) => (
          <button
            className={source === s ? "chosen" : ""}
            key={s}
            onClick={() => {
              page(0);
              tab(s);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {source === "Discover" && (
        <>
          <p>Find public GitHub developers worldwide or near you.</p>
          <form
            className="filter"
            onSubmit={(e) => {
              e.preventDefault();
              page(0);
              city(input);
              reload((v) => v + 1);
            }}
          >
            <MapPin />
            <input
              aria-label="Location"
              placeholder="City or country"
              maxLength={42}
              value={input}
              onChange={(e) => fill(e.target.value)}
            />
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => {
                page(0);
                lang(e.target.value);
                city(input);
              }}
            >
              {[
                "",
                "Python",
                "TypeScript",
                "JavaScript",
                "Java",
                "C++",
                "Go",
                "Rust",
                "C",
                "Swift",
                "Kotlin",
                "HTML",
              ].map((l) => (
                <option key={l} value={l}>
                  {l || "All languages"}
                </option>
              ))}
            </select>
            <button aria-label="Search location">
              <Search />
            </button>
          </form>
        </>
      )}
      {source === "Members" && (
        <>
          <p>
            Add the topic <strong>{topic}</strong> to one of your public,
            non-fork GitHub repositories to join. Remove it to leave. Changes
            appear after GitHub indexes them.
          </p>
          <a
            className="link"
            target="_blank"
            rel="noreferrer"
            href="https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics"
          >
            <GitFork />
            How to add a topic
          </a>
        </>
      )}
      {source === "Friends" && (
        <>
          <p>
            Compare up to ten usernames separated by commas. A shared link
            includes the names. This won’t enroll anyone.
          </p>
          <form
            className="filter"
            onSubmit={(e) => {
              e.preventDefault();
              names(group.trim());
              reload((v) => v + 1);
            }}
          >
            <Users />
            <input
              required
              placeholder="octocat, friend"
              maxLength={420}
              value={group}
              onChange={(e) => edit(e.target.value)}
            />
            <button aria-label="Build friend board">
              <ArrowRight />
            </button>
          </form>
          {shareable && !!people.length && (
            <button
              className="row"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(invite);
                  msg("Invitation link copied");
                } catch {
                  msg(invite);
                }
              }}
            >
              <Link2 />
              Copy friend board link
            </button>
          )}
        </>
      )}
      <div className="sort">
        Rank by
        <select
          aria-label="Rank by"
          value={by}
          onChange={(e) => {
            sort(e.target.value as SortKey);
            page(0);
          }}
        >
          <option value="public_repos">Public repositories</option>
          <option value="followers">Followers</option>
        </select>
      </div>
      {busy && <p role="status">Checking public profiles…</p>}
      {message && (
        <div role="status">
          {message}
          {!people.length && (
            <button onClick={() => reload((v) => v + 1)}>Retry</button>
          )}
        </div>
      )}
      {people.map((u, i) => (
        <button key={u.id} onClick={() => visit(u.login)} className="leader">
          <b>{i + 1}</b>
          <img
            alt=""
            loading="lazy"
            src={"https://avatars.githubusercontent.com/u/" + u.id + "?s=72"}
          />
          <span>{u.login}</span>
          <strong>{u[by].toLocaleString()}</strong>
          <ChevronRight />
        </button>
      ))}
      {(more || offset > 0) && (
        <div className="paging">
          <button disabled={!offset || busy} onClick={() => page(offset - 1)}>
            <ArrowLeft />
            Back
          </button>
          Page {offset + 1}
          <button disabled={!more || busy} onClick={() => page(offset + 1)}>
            Next
            <ArrowRight />
          </button>
        </div>
      )}
      <p className="note">
        Ranks compare the verified profiles on this page.{" "}
        {source === "Discover"
          ? "GitHub search results are public. These developers haven’t necessarily joined CodeCity."
          : source === "Members"
            ? "Drawn from up to 100 recently updated tagged projects."
            : ""}{" "}
        Counts include public forks.
      </p>
    </>
  );
}
