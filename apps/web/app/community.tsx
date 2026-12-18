import { useState, useEffect } from "react";
import { create } from "zustand";
export const hosted =
  !document.documentElement.hasAttribute("data-portable") &&
  location.protocol.startsWith("http");
type Community = {
  enabled: boolean;
  me?: { login: string; pins: string[]; listed: boolean };
  cities: string[];
};
export const useClub = create<Community>(() => ({
  enabled: false,
  cities: [],
}));
export async function refresh(action = "") {
  if (!hosted) return;
  const r = await fetch("/api/community" + (action ? "/" + action : ""), {
    cache: "no-store",
    method: action ? "POST" : "GET",
  });
  if (!r.ok)
    throw Error("Community unavailable. Check your server origin and session.");
  useClub.setState(await r.json());
}
export function CommunityList({ visit }: { visit: (name: string) => void }) {
  const { me, enabled, cities } = useClub();
  const [message, say] = useState("");
  useEffect(() => {
    refresh().catch((e) => say(e.message));
  }, []);
  if (!enabled) return null;
  const update = (s: string) => refresh(s).catch((e) => say(e.message));
  return (
    <>
      <h3>Developer islands</h3>
      <p>
        Opt in to show your GitHub username here for this server session, up to
        one hour.
      </p>
      {me ? (
        <>
          <p>Connected as {me.login}</p>
          <button
            className="row"
            onClick={() => update(me.listed ? "hide" : "list")}
          >
            {me.listed ? "Hide my city" : "List my city"}
          </button>
          <button className="row" onClick={() => update("logout")}>
            Disconnect
          </button>
        </>
      ) : (
        <a href="/api/connect" className="link">
          Connect GitHub
        </a>
      )}
      {cities.map((n) => (
        <button key={n} className="row" onClick={() => visit(n)}>
          Visit {n}
        </button>
      ))}
      <p>{message}</p>
    </>
  );
}
