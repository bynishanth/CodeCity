import Lite from "./Lite";
import { Board, shareable, pageURL } from "./Board";
import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { motion } from "motion/react";
import {
  Trophy,
  Volume2,
  VolumeX,
  ArrowRight,
  Gamepad2,
  BookOpen,
  Search,
  X,
  Settings2,
  History,
  RotateCcw,
  SunMoon,
  Camera,
  Share2,
  Map,
  Compass,
  Move3D,
  ChevronRight,
  GitCompare,
  Bookmark,
  Pause,
  Play,
  Building2,
} from "lucide-react";
import {
  sample,
  Profile,
  profile,
  tint,
  rng,
} from "../../../packages/shared/data";
import { plan, year } from "../../../packages/city-engine/plan";
import { CommunityList, refresh, hosted, useClub } from "./community";
import WebGLScene from "./Scene";
import { themes } from "./model";
import { Inspector, MapView, Metrics, Guide, Exporter } from "./Tools";
import { useView, view, set, reset, keys, modes } from "./state";
function Logo() {
  return (
    <svg width="38" height="38" viewBox="0 0 36 36" fill="currentColor">
      <path d="M1 30V16l8-4v18zm11 0V7l9-5v28zm12 0V13l5-3 6 4v16z" />
      <path
        d="M4 18h2v3H4zm11-7h3v3h-3zm0 6h3v3h-3zm12 0h4v3h-4z"
        fill="#081125"
      />
    </svg>
  );
}
function Git() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .7a11.6 11.6 0 0 0-3.66 22.6c.58.1.8-.26.8-.57v-2.15c-3.23.7-3.91-1.36-3.91-1.36-.53-1.34-1.3-1.7-1.3-1.7-1.05-.72.09-.71.09-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.77 2.72 1.26 3.38.96.1-.75.41-1.26.74-1.55-2.57-.29-5.28-1.28-5.28-5.74 0-1.26.45-2.3 1.2-3.11-.12-.29-.52-1.47.12-3.07 0 0 .98-.31 3.19 1.19a11.2 11.2 0 0 1 5.81 0c2.22-1.5 3.19-1.19 3.19-1.19.64 1.6.24 2.78.12 3.07.75.81 1.2 1.85 1.2 3.11 0 4.47-2.72 5.44-5.3 5.73.42.36.78 1.07.78 2.16v3.15c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7" />
    </svg>
  );
}
const tools = [
  ["Repositories", Search],
  ["Camera", Compass],
  ["Theme", SunMoon],
  ["Time machine", History],
  ["City guide", Map],
  ["Compare", GitCompare],
  ["Studio", Camera],
  ["Share", Share2],
  ["Settings", Settings2],
] as const;
function stars() {
  const rand = rng(100);
  return Array.from({ length: 161 }, (_, i) => (
    <i
      key={i}
      className={i % 14 === 1 ? "plus" : ""}
      style={{
        left: rand() * 100 + "%",
        top: rand() * 100 + "%",
        opacity: rand() * 0.7 + 0.2,
      }}
    />
  ));
}
function read(key: string) {
  try {
    return localStorage.getItem("cc-" + key) || "";
  } catch {
    return "";
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem("cc-" + key, value);
  } catch {
    /* session only */
  }
}
function canRender() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}
const supported = canRender();
const Scene = supported ? WebGLScene : Lite;
const noop = () => {};
export default function City() {
  const [tour, stopAt] = useState(-1);
  const [p, put] = useState<Profile>(sample),
    [other, compare] = useState<Profile>(),
    [home, landing] = useState(true),
    [panel, open] = useState(""),
    [name, user] = useState(""),
    [message, msg] = useState(""),
    [loading, stage] = useState(""),
    [q, search] = useState(""),
    [rival, rivalName] = useState(""),
    [playing, play] = useState(false),
    [delay, speed] = useState(1000),
    [sound, audio] = useState(false),
    [saved, saveList] = useState<string[]>(() =>
      read("cities").split(",").filter(Boolean),
    ),
    [intro, anim] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const { me } = useClub();
  const city = useMemo(
      () => plan(me?.login === p.login ? { ...p, pins: me.pins } : p),
      [p, me],
    ),
    second = useMemo(() => (other ? plan(other) : null), [other]);
  const { mode, cut, theme, selected, quality, monitor, room } = useView();
  const featured = useMemo(
    () =>
      p.repos
        .slice()
        .sort((a, b) => b.stargazers_count - a.stargazers_count)
        .slice(0, 5),
    [p],
  );
  const r = p.repos.find((a) => a.id === selected);
  const first = Math.min(new Date().getFullYear(), ...p.repos.map(year)),
    last = new Date().getFullYear();
  const visible = p.repos.filter((a) => year(a) <= cut);
  const bg = useMemo(stars, []);
  const [historyRows, rows] = useState<string[]>([]);
  useEffect(() => {
    if (p.demo || home) return;
    const day = new Date().toISOString().slice(0, 10),
      key = "history-" + p.login;
    const items = read(key)
      .split("|")
      .filter((x) => x && !x.startsWith(day))
      .slice(-11);
    const line =
      day +
      " · " +
      p.repos.length +
      " repos · " +
      p.repos.reduce((s, r) => s + r.stargazers_count, 0) +
      " stars";
    rows([...items, line]);
    save(key, [...items, line].join("|"));
  }, [p, home]);
  const choose = useCallback((id: number) => {
    set({ selected: id, mode: 0, event: "" });
    stopAt(-1);
    open(id ? "Building" : "");
    msg("");
    if (!id) reset();
  }, []);
  const show = useCallback((s: string) => {
    msg("");
    stopAt(-1);
    search("");
    open(s);
    play(false);
    if (s !== "Building") {
      const restore = view().selected || view().mode >= 3;
      if (restore) reset();
      set({ cut: 3000 });
    }
  }, []);
  const enter = useCallback(
    (person: Profile) => {
      put(person);
      landing(false);
      show(
        !person.repos.length || person.public_repos > person.repos.length
          ? "Repositories"
          : "",
      );
      reset();
      const skip = matchMedia("(prefers-reduced-motion: reduce)").matches;
      set({ skip });
      anim(!skip && supported);
      if (shareable)
        history.replaceState(
          null,
          "",
          person.demo
            ? pageURL({ demo: "1" })
            : hosted
              ? "/city/" + person.login
              : pageURL({ city: person.login }),
        );
    },
    [show],
  );
  const activeRequest = useRef(0);
  const run = useCallback(
    async (n: string, type = "load", old?: Profile) => {
      const job = ++activeRequest.current;
      try {
        msg("");
        const data = await profile(
          n
            .trim()
            .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
            .replace(/\/$/, "")
            .replace(/^@/, ""),
          (s) => {
            if (activeRequest.current === job) stage(s);
          },
          old ? old.page + 1 : 1,
          old,
        );
        if (activeRequest.current !== job) return;
        if (type === "compare") compare(data);
        else if (old) put(data);
        else enter(data);
      } catch (e) {
        if (activeRequest.current === job)
          msg(
            e instanceof TypeError
              ? "Cannot reach GitHub. Check your connection or try the demo."
              : (e as Error).message,
          );
      } finally {
        if (activeRequest.current === job) stage("");
      }
    },
    [enter],
  );
  useEffect(() => {
    void refresh().catch(() => {});
    set({
      quality: Number(read("quality") || (window.innerWidth < 600 ? 0 : 1)),
      theme: Number(read("theme") || 0),
    });
    const query = new URLSearchParams(location.search);
    if (query.has("friends")) show("Community");
    else if (query.has("city")) void run(query.get("city") || "");
    else if (hosted && location.pathname.startsWith("/city/"))
      void run(location.pathname.split("/")[2]);
    else if (location.search === "?demo=1") enter(sample);
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        show("");
        reset();
        return;
      }
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey)
        return;
      keys.add(e.key.toLowerCase());
      if (e.key === "0") reset();
    }
    function clear() {
      keys.clear();
    }
    const release = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", clear);
    };
  }, [run, enter, show]);
  useEffect(() => {
    if (intro) {
      const t = setTimeout(() => {
        anim(false);
        set({ skip: true });
      }, 2300);
      return () => clearTimeout(t);
    }
  }, [intro]);
  useEffect(() => {
    if (playing) {
      const t = setInterval(() => {
        if (view().cut >= last) {
          play(false);
          return;
        }
        set({ cut: view().cut + 1 });
      }, delay);
      return () => clearInterval(t);
    }
  }, [playing, delay, last]);
  function tourStep(i: number) {
    const item = featured[i];
    if (!item) {
      close();
      return;
    }
    choose(item.id);
    stopAt(i);
  }
  useEffect(() => {
    if (tour >= 0) {
      const timer = setTimeout(() => tourStep(tour + 1), 8000);
      return () => clearTimeout(timer);
    }
  }, [tour]);
  function toggle() {
    if (sound) {
      void context.current?.close();
      context.current = null;
      audio(false);
      return;
    }
    const a = (context.current = new AudioContext());
    for (const f of [110, 164.81, 220, 329.63, 440]) {
      const wave = a.createOscillator(),
        gain = a.createGain(),
        mod = a.createOscillator(),
        depth = a.createGain();
      wave.frequency.value = f;
      gain.gain.value = 0.015;
      depth.gain.value = 0.012;
      mod.frequency.value = f / 1800;
      mod.connect(depth).connect(gain.gain);
      wave.connect(gain).connect(a.destination);
      wave.start();
      mod.start();
    }
    audio(true);
  }
  const pair = !!(second && panel === "Compare");
  function close() {
    show("");
    if (selected) reset();
  }
  function homePage() {
    activeRequest.current++;
    stage("");
    landing(true);
    reset();
    show("");
    put(sample);
    if (shareable) history.replaceState(null, "", pageURL({}));
  }
  const communityButton = (
    <button
      aria-label="Community"
      className="boardbtn"
      onClick={() => show(panel === "Community" ? "" : "Community")}
    >
      <Trophy />
      <span>Community</span>
    </button>
  );
  const iconSound = (
    <button
      className="sound"
      aria-label={sound ? "Mute" : "Sound on"}
      onClick={toggle}
    >
      {sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
  const status = <div role="status">{loading || message}</div>;
  return (
    <main
      className={
        "t" + theme + (home ? " home" : " explore") + (pair ? " pair" : "")
      }
    >
      <div className="sky">
        {bg}
        <div className="moon" />
      </div>
      {
        <div className="world">
          <Scene city={city} home={home} choose={choose} />
        </div>
      }
      {pair && second && (
        <div className="world other">
          <Scene city={second} home={false} choose={noop} mini />
        </div>
      )}
      {theme === 3 || theme === 4 ? <div className="weather" /> : null}
      <header>
        <button className="brand" onClick={homePage}>
          <Logo />
          CodeCity
        </button>
        {home ? (
          <nav>
            {communityButton}
            <button
              aria-label="How it works"
              onClick={() => show("How it works")}
            >
              <BookOpen />
              How it works
            </button>
            {iconSound}
          </nav>
        ) : (
          <>
            <button className="profile" onClick={() => show("Repositories")}>
              <Building2 />
              {p.demo ? "Demo city" : p.login}
              <span>{visible.length} repos</span>
            </button>
            <nav>
              {communityButton}
              {iconSound}
              <button
                title="Reset camera"
                aria-label="Reset camera"
                onClick={() => {
                  close();
                  reset();
                }}
              >
                <RotateCcw />
              </button>
            </nav>
          </>
        )}
      </header>
      {home ? (
        <>
          <div className="hero">
            <h1>
              Your code.
              <br />
              <em>Your city.</em>
            </h1>
            <p>Turn your GitHub profile into a living 3D world.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(name);
              }}
            >
              <label>
                <Git />
                <input
                  value={name}
                  aria-label="GitHub username"
                  onChange={(e) => user(e.target.value)}
                  placeholder="GitHub username"
                  required
                  maxLength={80}
                  autoCapitalize="off"
                />
              </label>
              <button className="primary" disabled={!!loading}>
                Generate my city <ArrowRight />
              </button>
            </form>
            {status}
            <button
              disabled={!!loading}
              className="demo"
              onClick={() => enter(sample)}
            >
              <Gamepad2 />
              Explore demo
              <ChevronRight />
            </button>
          </div>
          <footer>
            <span>
              <i /> {supported ? "Interactive demo" : "Interactive demo · Lite"}
            </span>
            {
              <span>
                <Move3D />
                Drag to rotate · Scroll to zoom
              </span>
            }
          </footer>
        </>
      ) : (
        <>
          {intro && (
            <button
              className="skip"
              onClick={() => {
                set({ skip: true });
                anim(false);
              }}
            >
              Skip intro
            </button>
          )}
          {monitor && <small id="fps" />}
          {!panel && (
            <div className="hint">
              {mode === 6
                ? "Harbour · Drag to orbit · Scroll to zoom"
                : mode >= 3
                  ? (room ? "Shared · " : "") +
                    "W / S move · A / D turn" +
                    (mode === 3 && supported ? " · Q / E altitude" : "") +
                    " · 0 reset"
                  : "Select a building to inspect a repository"}
            </div>
          )}
          {mode >= 3 && mode !== 6 && <MapView city={city} />}
          <div className="toolbar">
            {tools.map(([s, Icon]) => (
              <button
                aria-label={s}
                title={s}
                key={s}
                className={panel === s ? "on" : ""}
                onClick={() => show(panel === s ? "" : s)}
              >
                <Icon />
              </button>
            ))}
          </div>
        </>
      )}
      {panel && (
        <motion.aside
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={pair ? "comparison" : panel === "Community" ? "board" : ""}
          aria-label={panel}
        >
          <button aria-label="Close" className="close" onClick={close}>
            <X />
          </button>
          {panel === "Community" && (
            <>
              {status}
              <Board visit={(n) => run(n)} me={p.demo ? "" : p.login} />
            </>
          )}
          {panel === "How it works" && (
            <>
              <h2>How it works</h2>
              <p>
                Enter a public GitHub username or explore the fictional Skyport
                demo. Each public repository gets a building.
              </p>
              <h3>Read the skyline</h3>
              <p>
                Taller buildings use more repository storage. Colours show the
                primary language. Roof beacons highlight starred or tall
                projects. Traffic and roads are decorative.
              </p>
              <h3>Look around</h3>
              <p>
                Drag to orbit, scroll or pinch to zoom, and Shift-drag to pan.
                Select a building for details. Press 0 to reset.
              </p>
              <button className="primary" onClick={() => enter(sample)}>
                Explore demo <ArrowRight />
              </button>
            </>
          )}
          {panel === "Building" && r && <Inspector key={r.id} r={r} p={p} />}
          {tour >= 0 && (
            <button className="row" onClick={() => tourStep(tour + 1)}>
              {tour + 1} / {featured.length} ·{" "}
              {tour + 1 < featured.length ? "Next project" : "Finish tour"}{" "}
              <ArrowRight />
            </button>
          )}
          {panel === "Repositories" && (
            <>
              <Metrics p={p} />
              {!p.demo && (
                <a
                  className="link"
                  rel="noreferrer"
                  target="_blank"
                  href={"https://github.com/" + p.login}
                >
                  <Git />
                  GitHub profile
                </a>
              )}
              <p>{p.bio}</p>
              {featured.length > 0 && (
                <button className="row" onClick={() => tourStep(0)}>
                  <Play />
                  Tour top projects by stars
                </button>
              )}
              {!p.demo && (
                <button
                  onClick={() => {
                    const list = saved.includes(p.login)
                      ? saved.filter((s) => s !== p.login)
                      : [p.login, ...saved];
                    saveList(list);
                    save("cities", list.join(","));
                  }}
                >
                  <Bookmark />
                  {saved.includes(p.login)
                    ? "Remove favourite"
                    : "Save favourite"}
                </button>
              )}
              {!p.repos.length && <p>No available public repositories.</p>}
              {p.page * 100 < p.public_repos && (
                <button
                  disabled={!!loading}
                  className="row"
                  onClick={() => run(p.login, "more", p)}
                >
                  Load next page · {p.public_repos} total
                </button>
              )}
              <input
                placeholder="Find repository"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
              {p.repos
                .filter((a) => a.name.toLowerCase().includes(q.toLowerCase()))
                .map((a) => (
                  <button
                    className="row"
                    key={a.id}
                    onClick={() => choose(a.id)}
                  >
                    <i style={{ background: tint(a.language) }} />
                    {a.name}
                    <ChevronRight />
                  </button>
                ))}
            </>
          )}
          {panel === "Camera" && (
            <>
              <h2>Camera</h2>
              {modes.map((s, i) => (
                <button
                  className={"row " + (mode === i ? "on" : "")}
                  key={s}
                  onClick={() => {
                    reset();
                    set({ mode: i });
                    open("");
                  }}
                >
                  <Compass />
                  {s}
                </button>
              ))}
              {hosted && supported && (
                <>
                  <button
                    className="row"
                    onClick={() => {
                      reset();
                      set({
                        mode: 5,
                        room: (p.demo ? "_demo" : p.login) + "_" + p.page,
                      });
                      open("");
                    }}
                  >
                    Drive together
                  </button>
                  <p className="note">
                    Share car position in this city with visitors on this
                    server. Other cars are pink. Reset to leave.
                  </p>
                </>
              )}
            </>
          )}
          {panel === "Theme" && (
            <>
              <h2>City lighting</h2>
              {themes.map((s, i) => (
                <button
                  className={"row " + (theme === i ? "on" : "")}
                  key={s}
                  onClick={() => {
                    set({ theme: i });
                    save("theme", String(i));
                  }}
                >
                  <SunMoon />
                  {s}
                </button>
              ))}
            </>
          )}
          {panel === "Time machine" && (
            <>
              <h2>Time machine</h2>
              <h3>
                {Math.min(last, cut)} · {visible.length} projects
              </h3>
              <input
                aria-label="Year"
                type="range"
                min={first}
                max={last}
                value={Math.min(last, cut)}
                onChange={(e) => set({ cut: +e.target.value })}
              />
              <div className="wrap">
                <button
                  onClick={() => {
                    if (cut >= last) set({ cut: first });
                    play(!playing);
                  }}
                >
                  {playing ? <Pause /> : <Play />}
                  {playing ? "Pause" : "Play"}
                </button>
                <button onClick={() => speed(delay === 1000 ? 500 : 1000)}>
                  {delay === 1000 ? "1×" : "2×"}
                </button>
              </div>
              <p>
                Reconstructed from creation dates. Sizes and stars reflect
                current data.
              </p>
              {!p.demo && (
                <>
                  <h3>Local visits</h3>
                  <p className="note">
                    Daily snapshots of the loaded pages on this device.
                  </p>
                  {historyRows.map((row) => (
                    <p key={row}>{row}</p>
                  ))}
                </>
              )}
            </>
          )}
          {panel === "Settings" && (
            <>
              <h2>Graphics</h2>
              {["Performance", "Balanced", "High", "Cinematic"].map((s, i) => (
                <button
                  key={s}
                  className={"row " + (quality === i ? "on" : "")}
                  onClick={() => {
                    set({ quality: i });
                    save("quality", String(i));
                  }}
                >
                  {s}
                </button>
              ))}
              <button
                className="row"
                onClick={() => set({ monitor: !monitor })}
              >
                FPS monitor · {monitor ? "On" : "Off"}
              </button>
              <CommunityList visit={(s) => run(s)} />
              <h3>Saved cities</h3>
              {!saved.length && (
                <p>Save a favourite from the repository list.</p>
              )}
              {saved.map((s) => (
                <button key={s} className="row" onClick={() => run(s)}>
                  {s}
                </button>
              ))}
            </>
          )}
          {panel === "Studio" && <Exporter p={p} />}
          {panel === "City guide" && <Guide pick={choose} p={p} />}
          {panel === "Share" && (
            <>
              <h2>Share</h2>
              <p>
                {!shareable
                  ? "This copy is local. Save a city poster to share."
                  : "Copy this link to reopen the city. Anyone you share it with will be able to see the username."}
              </p>
              {shareable && (
                <button
                  className="row"
                  onClick={() =>
                    navigator.clipboard?.writeText(location.href).then(
                      () => msg("Link copied"),
                      () => msg(location.href),
                    ) ?? msg(location.href)
                  }
                >
                  Copy city link
                </button>
              )}
              {shareable &&
                !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (
                  <a
                    className="row link"
                    target="_blank"
                    rel="noreferrer"
                    href={
                      "https://www.linkedin.com/sharing/share-offsite/?url=" +
                      encodeURIComponent(location.href)
                    }
                  >
                    Open LinkedIn share dialog
                  </a>
                )}
              <button className="row" onClick={() => show("Studio")}>
                Open studio
              </button>
            </>
          )}
          {panel === "Compare" && (
            <>
              <h2>Compare cities</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(rival, "compare");
                }}
              >
                <input
                  placeholder="Second GitHub username"
                  required
                  value={rival}
                  onChange={(e) => rivalName(e.target.value)}
                />
                <button className="primary" disabled={!!loading}>
                  Compare
                </button>
              </form>
              <div className="metrics">
                <div>
                  <Metrics p={p} />
                </div>
                {other && (
                  <div>
                    <Metrics p={other} />
                  </div>
                )}
              </div>
              <p className="note">
                Loaded repositories only · up to 100 per page.
              </p>
            </>
          )}
          {!home && panel !== "Community" && status}
        </motion.aside>
      )}
    </main>
  );
}
