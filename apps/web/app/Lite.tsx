import { useEffect, useRef } from "react";
import { Plan, passable } from "../../../packages/city-engine/plan";
import { keys, useView } from "./state";
import { driver } from "./Scene";
import { raster } from "./Raster";
type Props = {
  city: Plan;
  home: boolean;
  choose: (id: number) => void;
  mini?: boolean;
};
export default function Lite({ city, home, choose, mini }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { theme, mode, selected, quality, reset, cut, monitor } = useView();
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d")!;
    let w = 0,
      h = 0,
      ratio = 1,
      az = 0.696,
      pitch = 0.57,
      zoom = 1,
      start = 0,
      last = 0,
      frame = 0,
      draw: ReturnType<typeof raster>,
      pixels: ImageData;
    let down = false,
      X = 0,
      Y = 0,
      motion = 0,
      panX = 0,
      panY = 0;
    const focus = city.lots.find((l) => l.r?.id === selected);
    const { edge: e } = city;
    const pawn = { x: 4, z: 4, angle: 0 };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < (mode === 2 || mode >= 3 ? 57 : 90) && !down) return;
      if (!start) start = now;
      const dt = Math.min(0.12, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;
      if (el.width === 0 || !el.clientWidth) return;
      if (w !== el.clientWidth || h !== el.clientHeight) {
        w = el.clientWidth;
        h = el.clientHeight;
        ratio = Math.min(
          [0.8, 1.25, 1.5, 2][quality],
          Math.sqrt(1800000 / (w * h)),
        );
        el.width = Math.round(w * ratio);
        el.height = Math.round(h * ratio);
        draw?.dispose();
        draw = raster(
          city,
          el.width,
          el.height,
          theme,
          cut,
          quality,
          mode,
          selected,
        );
        pixels = ctx.createImageData(el.width, el.height);
      }
      const small = w < 780;
      const span = Math.max(e, 14);
      let scale = home
        ? small
          ? Math.min(w / (3.2 * span), h / (5 * span))
          : Math.min(w / (5.28 * span), h / (2.65 * span))
        : Math.min(w / (3.25 * span), h / (2.78 * span));
      let cx = w * (home && !small ? 0.706 : 0.5),
        cy = h * (home ? (small ? 0.74 : 0.566) : 0.507);
      let fx = 0,
        fz = 0,
        fy = 0;
      if (mode === 2) az += dt * 0.28;
      if (mode === 1) {
        pitch = 0.615;
        az = Math.PI / 4;
      }
      if (focus) {
        fx = focus.x;
        fz = focus.z;
        fy = focus.h * 0.48;
        cx = small ? w * 0.5 : w * 0.37;
        cy = h * (small ? 0.32 : 0.46);
        scale = Math.min(
          (w * 0.64) / (focus.h + 6),
          (h * 0.66) / (focus.h + 7),
        );
      }
      if (mode >= 3 && mode <= 5) {
        const u = Number(keys.has("w")) - Number(keys.has("s"));
        pawn.angle -=
          (Number(keys.has("d")) - Number(keys.has("a"))) * dt * 1.8;
        const nx = pawn.x - Math.sin(pawn.angle) * u * dt * 5,
          nz = pawn.z - Math.cos(pawn.angle) * u * dt * 5;
        if (passable(nx, nz, city) || mode === 3) {
          pawn.x = nx;
          pawn.z = nz;
        }
        Object.assign(driver, pawn);
        fx = pawn.x;
        fz = pawn.z;
        scale = Math.min(w, h) / (mode === 3 ? 34 : 12);
        pitch = mode === 3 ? 0.8 : mode === 4 ? 1.305 : 1.45;
        az = pawn.angle;
      }
      if (mode === 6) {
        fx = ((t * 0.68 + e * 0.72) % (e * 2)) - e;
        fz = e + 5.6;
        fy = -1;
        scale = Math.min(w / 16, h / 12);
        cy = h * 0.55;
      }
      scale *= zoom;
      cx -= scale * (Math.cos(az) * fx - Math.sin(az) * fz);
      cy -=
        scale *
        (Math.sin(pitch) * (Math.sin(az) * fx + Math.cos(az) * fz) -
          Math.cos(pitch) * fy);
      const a = draw.draw(
        t,
        az,
        pitch,
        scale * ratio,
        (cx + panX) * ratio,
        (cy + panY) * ratio,
        pawn,
      );
      new Uint32Array(pixels.data.buffer).set(a);
      ctx.putImageData(pixels, 0, 0);
      const label = document.getElementById("fps");
      if (monitor && label && !mini)
        label.textContent = Math.round(1 / dt) + " FPS · Lite";
    };
    function move(ev: PointerEvent) {
      if (!down) return;
      const dx = ev.clientX - X,
        dy = ev.clientY - Y;
      X = ev.clientX;
      Y = ev.clientY;
      motion += Math.abs(dx) + Math.abs(dy);
      if (ev.shiftKey) {
        panX += dx;
        panY += dy;
      } else {
        az -= dx * 0.007;
        pitch = Math.min(1.45, Math.max(0.19, pitch + dy * 0.005));
      }
    }
    function press(ev: PointerEvent) {
      el.setPointerCapture(ev.pointerId);
      down = true;
      motion = 0;
      X = ev.clientX;
      Y = ev.clientY;
    }
    function up(ev: PointerEvent) {
      down = false;
      if (motion > 6 || !draw || home || mini || mode >= 3) return;
      const id =
        draw.ids[
          Math.floor(ev.offsetY * ratio) * el.width +
            Math.floor(ev.offsetX * ratio)
        ];
      choose(id || 0);
    }
    function wheel(ev: WheelEvent) {
      ev.preventDefault();
      zoom = Math.min(7, Math.max(0.35, zoom * Math.exp(-ev.deltaY * 0.001)));
    }
    el.addEventListener("pointerdown", press);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointermove", move);
    el.addEventListener("wheel", wheel, { passive: false });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      draw?.dispose();
      el.removeEventListener("pointerdown", press);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("wheel", wheel);
    };
  }, [
    city,
    home,
    choose,
    mini,
    mode,
    cut,
    quality,
    theme,
    selected,
    monitor,
    reset,
  ]);
  return (
    <canvas
      aria-label="City in compatibility mode"
      ref={ref}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
