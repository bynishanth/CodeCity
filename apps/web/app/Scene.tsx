import { Harbor } from "./Harbor";
import { Life } from "./Life";
import { Activity } from "./Activity";
import * as T from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { blocks } from "./model";
import { Plan, passable, year } from "../../../packages/city-engine/plan";
import { useView, view, keys } from "./state";

export const sceneColors = [
  "#08122e",
  "#442137",
  "#82c5f5",
  "#101f39",
  "#a1bcdb",
  "#291743",
];
const linked = { az: 0.68, el: 0.57, zoom: 1 };
const start = () => ({
  az: 0.68,
  el: 0.57,
  zoom: 1,
  focus: new T.Vector3(0, 4, 0),
  x: 4,
  z: 4,
  y: 16,
  yaw: 0,
  speed: 0,
  time: 0,
  sel: 0,
});
const clamp = T.MathUtils.clamp;
export const driver = { x: 4, z: 4, angle: 0 };
type Props = {
  city: Plan;
  home: boolean;
  choose: (id: number) => void;
  mini?: boolean;
};
function Terrain({ city, home, choose, mini }: Props) {
  const { camera, gl } = useThree(),
    cam = camera as T.PerspectiveCamera;
  const { mode, theme, quality, cut, reset, selected, room } = useView();
  const [peers, update] = useState<(typeof driver)[]>([]);
  useEffect(() => {
    if (!room || mode !== 5 || mini) return;
    let stopped = false;
    const session = crypto.randomUUID();
    async function tick() {
      try {
        const result = await fetch("/api/drive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session, room, ...driver }),
          signal: AbortSignal.timeout(3000),
        });
        if (!result.ok) throw Error();
        const list = await result.json();
        if (!stopped) update(list);
      } catch {
        if (!stopped) useView.setState({ room: "" });
        return;
      }
      if (!stopped)
        setTimeout(() => {
          if (!stopped) void tick();
        }, 250);
    }
    void tick();
    return () => {
      stopped = true;
      update([]);
    };
  }, [room, mode, mini]);
  const model = useMemo(
    () => blocks(city, theme, cut, quality > 0 && city.n <= 15),
    [city, theme, cut, quality],
  );
  const state = useRef(start()),
    clock = useRef(0);
  const focusLot = city.lots.find((l) => l.r?.id === selected);
  const watch = useRef({ t: 0, f: 0 });
  useEffect(
    () => () => {
      model.geo.dispose();
      model.mat.dispose();
    },
    [model],
  );
  useEffect(() => {
    state.current = { ...start(), time: home || mini || view().skip ? 4 : 0 };
  }, [city, home, reset, mini]);
  useEffect(() => {
    const el = gl.domElement;
    let moved = 0,
      span = 0;
    const pts = new Map<number, [number, number]>();
    const distance = () => {
      const [a, b] = [...pts.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    function down(e: PointerEvent) {
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved = pts.size > 1 ? 20 : 0;
      if (pts.size === 2) span = distance();
    }
    function move(e: PointerEvent) {
      const old = pts.get(e.pointerId);
      if (!old) return;
      const s = state.current,
        dx = e.clientX - old[0],
        dy = e.clientY - old[1];
      moved += Math.abs(dx) + Math.abs(dy);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const d = distance();
        s.zoom = clamp((s.zoom * span) / Math.max(1, d), 0.12, 2);
        span = d;
        return;
      }
      if (mini) return;
      if (mode >= 3 && mode !== 6) s.yaw -= dx * 0.005;
      else if (e.buttons === 2 || e.shiftKey) {
        s.focus.x -=
          0.05 * (dx * Math.cos(s.az) + dy * Math.sin(s.az)) * s.zoom;
        s.focus.z +=
          0.05 * (dx * Math.sin(s.az) - dy * Math.cos(s.az)) * s.zoom;
      } else {
        s.az -= dx * 0.006;
        s.el = clamp(s.el + dy * 0.005, 0.13, 1.54);
      }
    }
    function up(e: PointerEvent) {
      pts.delete(e.pointerId);
      if (e.type !== "pointerup" || moved > 5 || home || mode >= 3 || mini)
        return;
      const b = el.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - b.left) / b.width) * 2 - 1,
          1 - ((e.clientY - b.top) / b.height) * 2,
        ),
        cam,
      );
      let near = Infinity,
        id = 0;
      for (const { r, x, z, h } of city.lots) {
        if (!r || year(r) > cut) continue;
        const pt = ray.ray.intersectBox(
          new T.Box3(
            new T.Vector3(x - 2, 0, z - 2),
            new T.Vector3(x + 2, h + 1.5, z + 2),
          ),
          new T.Vector3(),
        );
        if (pt && cam.position.distanceTo(pt) < near) {
          near = cam.position.distanceTo(pt);
          id = r.id;
        }
      }
      choose(id);
    }
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const s = state.current;
      s.zoom = clamp(s.zoom * Math.exp(e.deltaY * 0.001), 0.1, 2);
    }
    function prevent(e: Event) {
      e.preventDefault();
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("contextmenu", prevent);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("contextmenu", prevent);
    };
  }, [city, cam, gl, choose, mode, cut, home, mini]);
  useFrame(({ size }, dt) => {
    clock.current += Math.min(0.08, dt);
    const s = state.current,
      { edge: e } = city,
      { width: w, height: h } = size,
      small = w < 780;
    const t = (s.time += Math.min(0.1, dt)),
      delta = Math.min(dt, 0.05),
      intro = view().skip ? 0 : Math.max(0, 1 - t / 2) ** 2;
    model.mat.uniforms.time.value = view().skip ? 3 : t;
    const { f, t: elapsed } = watch.current;
    watch.current = { f: f + 1, t: elapsed + dt };
    if (elapsed > 1) {
      const label = document.getElementById("fps");
      if (label)
        label.textContent =
          Math.round(f / elapsed) + " FPS · " + gl.info.render.calls + " draws";
      watch.current = { t: 0, f: 0 };
    }
    cam.clearViewOffset();
    cam.aspect = w / h;
    const turn = Number(keys.has("d")) - Number(keys.has("a")),
      throttle = Number(keys.has("w")) - Number(keys.has("s"));
    if (mode === 6 && !home && !mini) {
      const p = ((clock.current * 0.68 + e * 0.72) % (2 * e)) - e;
      cam.fov = 51;
      cam.position.set(
        p + Math.sin(s.az) * (small ? 21 : 13) * clamp(s.zoom, 0.6, 2),
        4.5 + (s.el - 0.55) * 11,
        e + 6 + Math.cos(s.az) * (small ? 21 : 13) * clamp(s.zoom, 0.6, 2),
      );
      cam.lookAt(p, -0.3, e + 4);
    } else if (mode < 3 || home || mini) {
      const iso = mode === 1;
      if (s.sel !== selected) {
        s.sel = selected;
        s.zoom = focusLot
          ? clamp((focusLot.h + 17) / (e * 3.1), 0.095, 0.78)
          : 1;
        s.el = focusLot ? 0.69 : 0.57;
      }
      if (focusLot)
        s.focus.lerp(
          new T.Vector3(focusLot.x, focusLot.h * 0.41, focusLot.z),
          1 - Math.exp(-7 * delta),
        );
      if (home && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        s.az += delta * 0.018;
      if (mode === 2 && !mini) s.az += delta * 0.31;
      s.az += turn * delta;
      s.zoom = clamp(s.zoom - throttle * delta * 0.6, 0.1, 2);
      if (mini) Object.assign(s, linked);
      else Object.assign(linked, { az: s.az, el: s.el, zoom: s.zoom });
      const angle = s.az + intro * 0.7,
        pitch = (iso ? 0.615 : s.el) + 0.45 * intro;
      cam.fov = iso ? 5 : 28;
      const scale = Math.max(e, 17);
      const visible = home
        ? small
          ? Math.max((3.25 * scale * h) / w, scale * 4.9)
          : Math.max(2.55 * scale, (5.26 * scale * h) / w)
        : Math.max(2.64 * scale, (3.36 * scale * h) / w);
      const dist =
        (visible * s.zoom * (1 + intro * 0.45)) /
        (2 * Math.tan((cam.fov * Math.PI) / 360));
      cam.far = Math.max(3000, dist * 3);
      cam.position
        .set(
          Math.sin(angle) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(angle) * Math.cos(pitch),
        )
        .multiplyScalar(dist)
        .add(s.focus);
      cam.lookAt(s.focus);
      if (home)
        cam.setViewOffset(
          w,
          h,
          small ? 0 : -w * 0.205,
          small ? -h * 0.212 : -h * 0.018,
          w,
          h,
        );
      else if (focusLot)
        cam.setViewOffset(
          w,
          h,
          small ? 0 : w * 0.13,
          small ? h * 0.17 : 0,
          w,
          h,
        );
    } else {
      const drive = mode === 5,
        fly = mode === 3;
      s.yaw -= turn * delta * (drive ? 1.85 : 2.4);
      s.speed = T.MathUtils.damp(
        s.speed,
        throttle * (drive ? 11 : fly ? 20 : 5),
        drive ? 4 : 12,
        delta,
      );
      const a = Math.sin(s.yaw),
        b = Math.cos(s.yaw),
        x = s.x - a * s.speed * delta,
        z = s.z - b * s.speed * delta;
      if (fly) {
        s.x = clamp(x, -e * 2, e * 2);
        s.z = clamp(z, -e * 2, e * 2);
        s.y = clamp(
          s.y + delta * 14 * (Number(keys.has("e")) - Number(keys.has("q"))),
          2,
          90,
        );
      } else if (passable(x, z, city)) {
        s.x = x;
        s.z = z;
      } else s.speed = 0;
      driver.x = s.x;
      driver.z = s.z;
      driver.angle = s.yaw;
      const back = drive ? 1.98 : 0,
        y = fly ? s.y : drive ? 1.4 : 0.78;
      cam.fov = 75;
      cam.position.set(s.x + a * back, y, s.z + b * back);
      cam.lookAt(s.x - a * 3, fly ? y - 2 : drive ? 0.1 : 1.3, s.z - b * 3);
    }
    if (!home && !focusLot && mode < 3)
      cam.setViewOffset(w, h, 0, h * 0.053, w, h);
    cam.updateProjectionMatrix();
  });
  return (
    <>
      <mesh geometry={model.geo} material={model.mat} frustumCulled={false} />
      <Harbor edge={city.edge} theme={theme} />
      <Life clock={clock} edge={city.edge} hero={driver} peers={peers} />
      {focusLot && <Activity key={selected} lot={focusLot} />}
      {focusLot && (
        <mesh position={[focusLot.x, focusLot.h / 2 + 0.7, focusLot.z]}>
          <boxGeometry args={[4.78, focusLot.h + 1, 4.78]} />
          <meshBasicMaterial color="#67ffee" transparent opacity={0.32} />
        </mesh>
      )}
    </>
  );
}
export default function Scene(props: Props) {
  const { quality, theme } = useView();
  return (
    <Canvas
      dpr={[0.82, 1.25, 1.6, 2][quality] * (theme === 5 ? 0.55 : 1)}
      camera={{ near: 0.045, far: 3000 }}
      gl={{
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: T.NoToneMapping,
      }}
    >
      <Terrain {...props} />
    </Canvas>
  );
}
