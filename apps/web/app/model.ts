import * as T from "three";
import { Plan, year } from "../../../packages/city-engine/plan";
import { rng, tint } from "../../../packages/shared/data";
export const themes = [
  "Midnight",
  "Golden Hour",
  "Daylight",
  "Rainy Night",
  "Snow City",
  "Retro Pixel",
];
export function blocks(
  city: Plan,
  theme: number,
  cut: number,
  detail: boolean,
) {
  const { edge: e, lots, n } = city,
    day = theme === 2 || theme === 4,
    snow = theme === 4,
    gold = theme === 1;
  const rand = rng(657),
    colors: number[] = [],
    positions: number[] = [],
    sizes: number[] = [],
    delays: number[] = [];
  let delay = -1;
  const c = new T.Color();
  function b(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string | T.Color,
  ) {
    positions.push(x, y + h / 2, z);
    sizes.push(w, h, d);
    c.set(color);
    colors.push(c.r, c.g, c.b);
    delays.push(delay);
  }
  const ground = day ? "#a8bdd4" : "#536393",
    road = day ? "#536377" : "#252c50",
    grass = snow ? "#effbff" : day ? "#6bcc88" : "#168382";
  b(0, -2.9, 0, e * 2 + 3.5, 2.86, e * 2 + 3.5, "#263960");
  b(0, -1.45, 0, e * 2 + 3.65, 0.24, e * 2 + 3.65, "#2d829c");
  b(0, -0.2, 0, e * 2 + 3.6, 0.21, e * 2 + 3.6, road);
  for (const sign of [-1, 1]) {
    for (let i = -e - 1; i <= e + 1; i += 2) {
      const color = i % 4 === 1 ? "#ffd291" : "#6d82a6";
      b(i, -0.48, sign * (e + 1.82), 1, 0.18, 0.18, color);
      b(sign * (e + 1.82), -0.48, i, 0.18, 0.18, 1, color);
    }
  }
  for (let i = -e; i <= e; i += 8)
    for (let j = -e + 1.6; j < e; j += 1.6) {
      b(i, 0.022, j, 0.068, 0.022, 0.69, "#eaa975");
      b(j, 0.022, i, 0.69, 0.022, 0.068, "#eaa975");
    }
  // Pier, lighthouse, cargo and crane on the eastern quay
  const px = e + 3.3,
    pz = e * 0.52;
  b(px, -2.83, pz, 3.6, 2.78, 6, "#43516e");
  b(px, -0.12, pz, 3.8, 0.18, 6.2, "#9da5b9");
  for (let y = 0; y < 6; y++) {
    const width = 1.78 - y * 0.131;
    b(px, y * 0.69, pz + 1, width, 0.69, width, y % 2 ? "#ed4e3d" : "#fff7dc");
  }
  b(px, 4.14, pz + 1, 1.81, 0.17, 1.81, "#253154");
  b(px, 4.31, pz + 1, 1.14, 0.88, 1.14, "#ffe079");
  for (const dx of [-0.6, 0.6])
    for (const dz of [-0.6, 0.6])
      b(px + dx, 4.31, pz + 1 + dz, 0.085, 0.89, 0.085, "#253154");
  b(px, 5.2, pz + 1, 1.55, 0.34, 1.55, "#ed493e");
  b(px, 5.54, pz + 1, 1.03, 0.28, 1.03, "#d73a34");
  b(px, 5.82, pz + 1, 0.18, 0.96, 0.18, "#e0e2ce");
  b(px, 6.66, pz + 1, 0.24, 0.18, 0.24, "#ffc875");
  for (let i = 0; i < 3; i++)
    b(
      px - 1 + i,
      0.12,
      pz - 1.62,
      0.86,
      0.75,
      1.45,
      ["#eca338", "#3a6caa", "#1bb2a9"][i],
    );
  const quay = -e * 0.58;
  b(e + 3, -2.81, quay, 3.35, 2.91, 8.5, "#4d668b");
  for (let i = 0; i < 4; i++)
    b(e + 4, 0.12, quay - 3 + 2 * i, 0.19, 0.32, 1.5, "#ffd596");
  for (const v of [-1, 1])
    for (const u of [-1, 1])
      b(e + 3.25 + 0.57 * u, 0.1, quay + v * 0.62, 0.25, 4.4, 0.24, "#e19034");
  b(e + 4.31, 4.54, quay, 5.1, 0.4, 1.53, "#ffc453");
  b(e + 2.48, 4.95, quay, 1.4, 0.9, 1.03, "#468eb0");
  for (const z of [-0.39, 0.39])
    b(e + 6.36, 1.93, quay + z, 0.05, 2.72, 0.05, "#a6c6cd");
  b(e + 6.36, 1.67, quay, 1, 0.43, 1.42, "#ff6431");
  // Surface glints and a broken reflection below the seawall.
  for (let i = 0; i < 440; i++) {
    const x = (rand() - 0.5) * e * 3.4,
      z = (rand() - 0.5) * e * 3.4;
    const delta = Math.max(Math.abs(x), Math.abs(z)) - e;
    if (delta < 2 || delta > 13) continue;
    b(
      x,
      -2.735,
      z,
      0.3 + rand() * 1.95,
      0.035,
      0.08 + rand() * 0.2,
      delta < 5
        ? ["#468dca", "#519ddd", "#2675c7", "#ffc98c"][i % 4]
        : ["#29629b", "#174073", "#23497b"][i % 3],
    );
  }
  function tree(x: number, z: number, s: number) {
    b(x, 0.24, z, 0.18, s, 0.18, "#72435a");
    const shade = rand() > 0.55;
    for (let i = 0; i < 3; i++)
      b(
        x,
        0.26 + s * (0.44 + i * 0.45),
        z,
        s * (1 - i * 0.21),
        s * 0.6,
        s * (1 - i * 0.21),
        snow && i === 2
          ? "#ffffff"
          : (shade
              ? ["#126d69", "#1ba97e", "#68eeb0"]
              : ["#0f5964", "#108588", "#42c59e"])[i],
      );
  }
  for (const l of lots) {
    const { x, z, r, h, seed } = l,
      roll = rng(seed * 3931),
      park = !r || year(r) > cut;
    b(x, 0.02, z, 6.35, 0.22, 6.35, ground);
    b(x, 0.24, z, 5.63, 0.08, 5.63, park ? grass : day ? "#8698bb" : "#334363");
    // Crossing and street lamps
    for (let i = -2; i <= 2; i++)
      b(x + 4, 0.044, z + 2.5 + i * 0.22, 1.39, 0.03, 0.115, "#9daacc");
    b(x + 2.91, 0.24, z - 2.91, 0.095, 1.26, 0.095, "#1f2c54");
    b(x + 2.91, 1.5, z - 2.91, 0.24, 0.32, 0.24, "#fff4ac");
    for (let j = 0; j < (park ? 9 : 3); j++)
      tree(
        x + (park ? roll() * 4.6 - 2.3 : j === 0 ? -2.57 : 2.53),
        z + (park ? roll() * 4.6 - 2.3 : j === 2 ? 1.95 : -1.85),
        0.52 + roll() * 0.64,
      );
    if (!r || park) continue;
    delay = 0.03 + 0.42 * roll();
    const accent = tint(r.language),
      facade = new T.Color(accent).lerp(
        new T.Color(day ? "#becfea" : gold ? "#653752" : "#152453"),
        day ? 0.55 : 0.88,
      );
    if (r.archived) facade.set("#686f86");
    const w = 3.28 + roll() * 1.03,
      d = 3.26 + roll() * 0.94;
    b(x, 0.32, z, w + 0.65, 0.46, d + 0.65, "#172444");
    const style = [
      "Python",
      "JavaScript",
      "TypeScript",
      "Java",
      "C++",
      "Go",
      "Rust",
    ].indexOf(r.language || "");
    const band = style === 2 || style === 5,
      stepped = style === 0 || style === 3 || h > 13;
    const floors = Math.max(2, Math.round(h / (detail ? 0.91 : 1.35))),
      step = h / floors;
    for (let i = 0; i < floors; i++) {
      const inset = stepped && i >= floors * 0.69 ? 0.7 : 0,
        W = w - inset,
        D = d - inset,
        y = 0.78 + i * step;
      b(x, y, z, W, step + 0.006, D, facade);
      const trim = i === floors - 1 || i === 0 || i % 7 === 5;
      if (trim || band)
        b(
          x,
          y + step - 0.13,
          z,
          W + 0.14,
          0.145,
          D + 0.14,
          trim ? accent : ground,
        );
      for (const s of [-1, 1]) {
        const columns = band ? 1 : detail ? 4 : 2;
        for (let a = 0; a < columns; a++) {
          const off = (a + 0.5) / columns - 0.5;
          const glass = () =>
            roll() < (r.archived ? 0.12 : day ? 0.24 : 0.55)
              ? roll() > 0.55
                ? accent
                : roll() > 0.4
                  ? "#ffbc67"
                  : "#fff2ac"
              : day
                ? "#4982af"
                : roll() > 0.4
                  ? "#142447"
                  : "#395581";
          b(
            x + off * W,
            y + step * 0.24,
            z + s * D * 0.501,
            (W / columns) * (band ? 0.87 : 0.58),
            step * 0.45,
            0.028,
            glass(),
          );
          b(
            x + s * W * 0.501,
            y + step * 0.24,
            z + off * D,
            0.028,
            step * 0.45,
            (D / columns) * (band ? 0.87 : 0.58),
            glass(),
          );
        }
        if (style === 3 || style === 2 || h > 15)
          b(x + s * (W / 2 - 0.09), y, z + D * 0.5, 0.125, step, 0.13, accent);
      }
    }
    // Entrances, awnings, rooftop cooling fins and a pair of bollards.
    for (const side of [-1, 1]) {
      b(x, 0.32, z + side * (d * 0.5 + 0.18), 1.36, 1.06, 0.15, "#122947");
      b(x, 1.35, z + side * (d * 0.5 + 0.37), 1.94, 0.135, 0.68, accent);
      for (const dx of [-0.32, 0.32])
        b(
          x + dx,
          0.38,
          z + side * (d * 0.5 + 0.27),
          0.53,
          0.86,
          0.06,
          "#73cade",
        );
      b(x + side * (w * 0.5 + 0.2), 0.39, z, 0.1, 0.91, 1.16, "#eea568");
      b(x + side * (w * 0.5 + 0.38), 1.32, z, 0.66, 0.13, 1.75, accent);
      if (detail)
        for (let k = 0; k < 5; k++)
          b(
            x - 0.79 + k * 0.194,
            0.8 + h + 0.823,
            z,
            0.087,
            0.06,
            0.93,
            "#182e4c",
          );
    }
    const top = 0.8 + h;
    b(x, top, z, w - 0.69, 0.26, d - 0.69, day ? "#f4efe2" : "#7990ae");
    b(x - 0.4, top + 0.26, z, 0.96, 0.55, 1.22, ground);
    b(x + 0.58, top + 0.26, z + 0.26, 0.6, 0.35, 0.81, "#384a6b");
    if (style === 0 || style === 5)
      b(x + 0.45, top + 0.28, z - 0.67, 1.34, 0.31, 0.73, grass);
    if (r.stargazers_count > 10 || h > 10) {
      const mast = h > 14 ? 3.3 : 1.18;
      b(x - 0.4, top + 0.81, z, 0.17, mast, 0.17, "#ccd9ed");
      b(x - 0.4, top + 0.81 + mast, z, 0.32, 0.33, 0.32, "#ff5250");
      if (h > 14) {
        b(x - 0.4, top + 0.91, z, 0.61, 0.91, 0.61, accent);
        b(x - 0.4, top + 2, z, 0.37, 0.7, 0.37, "#fff4ac");
      }
    }
    if (style === 4 || style === 6)
      for (let i = 0; i < 2; i++)
        b(x + 0.8, top + 0.25, z + i * 0.6 - 0.68, 0.38, 1.25, 0.4, "#fb9369");
    delay = -1;
  }
  const geo = new T.InstancedBufferGeometry().copy(
    new T.BoxGeometry() as unknown as T.InstancedBufferGeometry,
  );
  geo.instanceCount = delays.length;
  for (const [key, arr] of Object.entries({
    offset: positions,
    dim: sizes,
    paint: colors,
    lag: delays,
  }))
    geo.setAttribute(
      key,
      new T.InstancedBufferAttribute(
        new Float32Array(arr),
        key === "lag" ? 1 : 3,
      ),
    );
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 2 }, light: { value: day ? 1.23 : 1 } },
    vertexShader: `
 attribute vec3 offset,dim,paint;
 attribute float lag;
 uniform float time,light;
 varying vec3 v;
 void main(){
 vec3 p=position*dim+offset;
 if(lag>=0.)p.y*=smoothstep(0.,.85,time-lag);
 float shade=normal.y>.5?1.35:(normal.x>.5?.5:normal.z>.5?.92:.64);
 v=paint*shade*light;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 v;
 void main(){
 gl_FragColor=vec4(v,1.);
 #include <colorspace_fragment>
 }`,
  });
  return { geo, mat, n };
}
