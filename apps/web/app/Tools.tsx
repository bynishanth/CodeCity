import { useState, useEffect, useRef } from "react";
import { ArrowUpRight, Star, GitFork, CircleDot, MapPin } from "lucide-react";
import { Profile, Repo, request, tint } from "../../../packages/shared/data";
import { stats, Plan } from "../../../packages/city-engine/plan";
import { driver, sceneColors } from "./Scene";
import { view, set, keys } from "./state";
export function Inspector({ p, r }: { p: Profile; r: Repo }) {
  const [info, show] = useState(""),
    [pending, busy] = useState(false);
  async function load(kind: string) {
    busy(true);
    function illustrate(event: string) {
      if (view().selected === r.id) set({ event });
    }
    illustrate("");
    try {
      const path =
        "/repos/" + p.login + "/" + encodeURIComponent(r.name) + "/" + kind;
      if (kind === "languages") {
        const lang = Object.entries(
          await request<Record<string, number>>(path),
        );
        const sum = lang.reduce((s, [, v]) => s + v, 0);
        show(
          lang
            .map(([k, v]) => k + "   " + ((v / sum) * 100).toFixed(1) + "%")
            .join("\n") +
            "\n" +
            sum.toLocaleString() +
            " language bytes",
        );
      } else if (kind === "readme") {
        const data = await request<{ content: string }>(path);
        show(
          new TextDecoder()
            .decode(Uint8Array.from(atob(data.content), (a) => a.charCodeAt(0)))
            .slice(0, 3000) || "No preview",
        );
      } else if (kind === "releases") {
        const items =
          await request<{ tag_name: string; published_at: string }[]>(path);
        const latest = items.find((i) => i.published_at);
        if (latest) illustrate("release");
        show(
          latest
            ? "Fireworks for " +
                latest.tag_name +
                " · " +
                latest.published_at.slice(0, 10)
            : "No published release found.",
        );
      } else if (kind === "issues") {
        const items = await request<
          {
            title: string;
            labels: { name: string }[];
            pull_request?: unknown;
          }[]
        >(path);
        const bug = items.find(
          (i) =>
            !i.pull_request &&
            i.labels.some((l) => l.name.toLowerCase() === "bug"),
        );
        const pr = items.find((i) => i.pull_request);
        if (bug || pr) illustrate(bug ? "bug" : "pr");
        show(
          bug
            ? "Emergency vehicle · " + bug.title
            : pr
              ? "Delivery truck · " + pr.title
              : "No bug label or pull request on the first open page.",
        );
      } else if (kind === "commits") {
        const rows =
          await request<
            { commit: { message: string; committer?: { date: string } } }[]
          >(path);
        const recent =
          Date.parse(rows[0]?.commit.committer?.date || "") >
          Date.now() - 30 * 86400000;
        if (recent) illustrate("commit");
        show(
          (recent ? "Crane · commit within 30 days\n\n" : "") +
            rows
              .slice(0, 5)
              .map((row) => row.commit.message.split("\n")[0])
              .join("\n\n") || "No public commits.",
        );
      } else {
        const rows = await request<{ login: string }[]>(path);
        show(
          rows
            .slice(0, 10)
            .map((row) => "@" + row.login)
            .join("\n") || "No public contributors.",
        );
      }
    } catch (e) {
      show((e as Error).message);
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <small style={{ color: tint(r.language) }}>
        {r.language || "Unclassified"} {r.archived ? " · archived" : ""}
      </small>
      <h2>{r.name}</h2>
      <p>{r.description || "No description provided."}</p>
      <div className="numbers">
        <Star />
        {r.stargazers_count} <GitFork />
        {r.forks_count} <CircleDot />
        {r.open_issues_count}
      </div>
      <p className="note">
        Stars · forks · open issues including pull requests
      </p>
      <p>
        Created {r.created_at.slice(0, 10)}
        <br />
        Last push {r.pushed_at?.slice(0, 10) || "unknown"}
      </p>
      <p className="note">
        Height scales with {r.size.toLocaleString()} KB of repository storage.
        The main language sets the accent colour.
      </p>
      {!p.demo && (
        <>
          <div className="wrap">
            {[
              "languages",
              "commits",
              "contributors",
              "readme",
              "issues",
              "releases",
            ].map((k) => (
              <button key={k} disabled={pending} onClick={() => load(k)}>
                {k}
              </button>
            ))}
          </div>
          {(pending || info) && <pre>{pending ? "Reading GitHub…" : info}</pre>}
          <a
            className="link"
            href={"https://github.com/" + p.login + "/" + r.name}
            target="_blank"
            rel="noreferrer"
          >
            Open on GitHub <ArrowUpRight />
          </a>
        </>
      )}
    </>
  );
}
export function MapView({ city }: { city: Plan }) {
  const ref = useRef<SVGPathElement>(null);
  useEffect(() => {
    const t = setInterval(
      () =>
        ref.current?.setAttribute(
          "transform",
          "translate(" +
            driver.x +
            " " +
            driver.z +
            ") rotate(" +
            (-driver.angle * 180) / Math.PI +
            ")",
        ),
      60,
    );
    return () => clearInterval(t);
  }, []);
  return (
    <>
      <svg
        className="map"
        viewBox={[
          -city.edge - 3,
          -city.edge - 3,
          city.edge * 2 + 6,
          city.edge * 2 + 6,
        ].join(" ")}
      >
        {city.lots.map((l, i) => (
          <rect
            key={i}
            x={l.x - 3}
            y={l.z - 3}
            width={6}
            height={6}
            fill={l.r ? tint(l.r.language) : "#208257"}
          />
        ))}
        <path
          ref={ref}
          d="M0 -3L-2 2 0 1 2 2Z"
          stroke="#000"
          strokeWidth=".35"
          fill="white"
        />
      </svg>
      <div className="pad">
        {["a", "w", "s", "d"].map((k, i) => (
          <button
            key={k}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              keys.add(k);
            }}
            onLostPointerCapture={() => keys.delete(k)}
          >
            {["↶", "↑", "↓", "↷"][i]}
          </button>
        ))}
      </div>
    </>
  );
}
export function Metrics({ p }: { p: Profile }) {
  const s = stats(p);
  return (
    <>
      <h3>
        {p.demo ? "Demo · " : ""}
        {p.login}
      </h3>
      <p>
        {p.repos.length}
        {p.public_repos > p.repos.length
          ? " of " + p.public_repos + " public repositories loaded"
          : " repositories"}{" "}
        · {s.languages} languages
        <br />
        {s.stars.toLocaleString()} stars · {s.forks.toLocaleString()} forks
      </p>
      {s.badges && <small>{s.badges}</small>}
    </>
  );
}
export function Guide({ p, pick }: { p: Profile; pick: (id: number) => void }) {
  const [q, ask] = useState(""),
    [answer, say] = useState("");
  function respond(s: string) {
    const repos = p.repos.slice();
    let r: Repo | undefined;
    if (/old|first/i.test(s))
      r = repos.sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    else if (/star|attention|popular/i.test(s))
      r = repos.sort((a, b) => b.stargazers_count - a.stargazers_count)[0];
    else if (/active|recent|push/i.test(s))
      r = repos
        .filter((r) => r.pushed_at)
        .sort((a, b) =>
          String(b.pushed_at).localeCompare(String(a.pushed_at)),
        )[0];
    else if (/maint|issue/i.test(s))
      r = repos.sort((a, b) => b.open_issues_count - a.open_issues_count)[0];
    else if (/language/i.test(s)) {
      const counts = new Map<string, number>();
      for (const item of repos)
        if (item.language)
          counts.set(item.language, (counts.get(item.language) || 0) + 1);
      const best = [...counts].sort((a, b) => b[1] - a[1])[0];
      say(
        best
          ? best[0] + " leads by repository count (" + best[1] + ")."
          : "No language information.",
      );
      return;
    } else
      r = repos.find((r) => r.name.toLowerCase() === s.trim().toLowerCase());
    if (r) pick(r.id);
    else say("Try a project name or choose a question below.");
  }
  return (
    <>
      <h2>City guide</h2>
      <p>Find a building using rules over the loaded repositories.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          respond(q);
        }}
      >
        <input
          value={q}
          placeholder="Ask about your city"
          onChange={(e) => ask(e.target.value)}
        />
      </form>
      <p>{answer}</p>
      {[
        "Most stars",
        "Oldest repository",
        "Most recent push",
        "Most open issues including PRs",
        "Top language",
      ].map((s) => (
        <button className="row" key={s} onClick={() => respond(s)}>
          <MapPin />
          {s}
        </button>
      ))}
    </>
  );
}
function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
export function Exporter({ p }: { p: Profile }) {
  const [status, msg] = useState(""),
    [recording, rec] = useState(false);
  function exportImage(type: string) {
    const source = document.querySelector<HTMLCanvasElement>(".world canvas");
    if (!source) {
      msg("3D canvas unavailable.");
      return;
    }
    const v = document.createElement("canvas"),
      wide = type !== "Vertical";
    v.width = wide ? 1920 : 1080;
    v.height = wide ? 1080 : 1920;
    const ctx = v.getContext("2d")!,
      s = stats(p),
      color = sceneColors[view().theme];
    const draw = () => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, v.width, v.height);
      const scale = Math.min(v.width / source.width, v.height / source.height);
      const w = source.width * scale,
        h = source.height * scale;
      ctx.drawImage(source, (v.width - w) / 2, (v.height - h) / 2, w, h);
      ctx.fillStyle = "#071327d9";
      ctx.fillRect(0, 0, v.width, 140);
      ctx.fillRect(0, v.height - 124, v.width, 124);
      ctx.fillStyle = "#65f7bf";
      ctx.font = "bold 54px sans-serif";
      ctx.fillText(
        "CodeCity   /   " + (p.demo ? "DEMO · " : "") + p.login,
        56,
        88,
        v.width - 112,
      );
      ctx.fillStyle = "white";
      ctx.font = "38px sans-serif";
      ctx.fillText(
        p.repos.length +
          " projects     " +
          s.languages +
          " languages     " +
          s.stars +
          " stars",
        56,
        v.height - 50,
        v.width - 112,
      );
    };
    draw();
    if (type === "Poster") {
      v.toBlob((b) => {
        if (b) download(b, "CodeCity.png");
      });
      return;
    }
    if (!window.MediaRecorder || !v.captureStream) {
      msg("Video recording unavailable. Save a poster instead.");
      return;
    }
    const stream = v.captureStream(24),
      parts: Blob[] = [];
    try {
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = () => {
        download(
          new Blob(parts, { type: recorder.mimeType }),
          "CodeCity." + (recorder.mimeType.includes("mp4") ? "mp4" : "webm"),
        );
        stream.getTracks().forEach((t) => t.stop());
        rec(false);
        msg("Recording finished.");
      };
      recorder.start();
      set({ mode: 2 });
      rec(true);
      msg("Recording an 8-second orbit…");
      const loop = setInterval(draw, 42);
      setTimeout(() => {
        clearInterval(loop);
        recorder.stop();
        set({ mode: 0 });
      }, 8000);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      msg("Recording unavailable in this browser.");
    }
  }
  return (
    <>
      <h2>City studio</h2>
      <Metrics p={p} />
      <p>Capture your current skyline or record an eight-second tour.</p>
      {["Poster", "Horizontal", "Vertical"].map((k) => (
        <button
          className="row"
          disabled={recording}
          key={k}
          onClick={() => exportImage(k)}
        >
          {k} {k === "Poster" ? "PNG" : "video"}
        </button>
      ))}
      <p>{status}</p>
    </>
  );
}
