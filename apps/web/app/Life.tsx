import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as T from "three";
import { useView } from "./state";
import { rng } from "../../../packages/shared/data";

export type Position = { x: number; z: number; angle: number };
const paints = [
  "#ed5844",
  "#36c4aa",
  "#74bdff",
  "#ffe4be",
  "#dba4ff",
  "#eeb442",
  "#ff805a",
  "#f8fbef",
];
const hair = ["#472738", "#251d2b", "#6c3e25", "#d88c46"];
const skins = ["#fbca95", "#cb875d", "#8c5643", "#ffdcb6"];
const black = "#11192e",
  glass = "#327198",
  brass = "#ffba3d",
  ivory = "#e7f2f3";
type Part = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  c: string;
  bend: number;
};
type Kit = Part[];
function kit() {
  const parts: Kit = [];
  function add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    bend = 0,
  ) {
    parts.push({ x, y, z, w, h, d, c, bend });
  }
  return { parts, add };
}
// Nose points down local -Z, so road and chase cameras share one convention.
function car(color: string, kind: number, hero = false) {
  const { parts, add } = kit(),
    bus = kind === 3,
    taxi = kind === 1,
    van = kind === 2;
  const body = bus ? "#fd8046" : taxi ? "#ffbe24" : color;
  const len = bus ? 2.2 : van ? 1.43 : 1.21,
    half = len / 2;
  add(0, 0.065, 0, 0.66, 0.04, len + 0.06, "#171d36");
  add(0, 0.2, 0, 0.577, 0.19, len, body);
  add(0, 0.12, 0, 0.59, 0.045, len + 0.015, black);
  add(0, 0.32, 0, 0.55, 0.07, len - 0.04, body);
  if (bus || van) {
    add(0, 0.48, 0.01, 0.555, 0.31, len - 0.06, glass);
    add(0, 0.67, 0, 0.59, 0.1, len, ivory);
    add(0, 0.74, 0.13, 0.37, 0.065, 0.55, "#96aaba");
    for (let j = 0; j < (bus ? 6 : 4); j++)
      add(
        0,
        0.5,
        -half + 0.1 + (j * (len - 0.2)) / (bus ? 5 : 3),
        0.562,
        0.31,
        0.052,
        body,
      );
    if (van) add(0, 0.489, 0.205, 0.58, 0.35, len - 0.44, ivory);
  } else {
    add(0, 0.4, 0.047, 0.49, 0.185, 0.676, glass);
    add(0, 0.413, 0.073, 0.501, 0.197, 0.055, body);
    add(0, 0.423, 0.065, 0.497, 0.132, 0.548, "#173552");
    add(0, 0.509, 0.072, 0.498, 0.048, 0.584, body);
    if (taxi) add(0, 0.572, 0.06, 0.26, 0.084, 0.137, "#ffef9c");
    if (hero) {
      add(0, 0.542, 0.063, 0.106, 0.013, 0.6, ivory);
      add(0, 0.375, -0.45, 0.11, 0.032, 0.27, ivory);
      add(0, 0.414, 0.557, 0.63, 0.06, 0.081, black);
    }
  }
  add(0, 0.24, -half - 0.012, 0.236, 0.082, 0.032, black);
  add(0, 0.19, half + 0.014, 0.18, 0.059, 0.038, ivory);
  for (const sign of [-1, 1]) {
    for (const j of [-1, 1]) {
      add(sign * 0.285, 0.151, j * (half - 0.22), 0.101, 0.224, 0.193, black);
      add(sign * 0.285, 0.151, j * (half - 0.22), 0.103, 0.16, 0.23, black);
      add(
        sign * 0.341,
        0.151,
        j * (half - 0.22),
        0.026,
        0.091,
        0.099,
        "#a8bad3",
      );
    }
    add(sign * 0.215, 0.26, -half - 0.02, 0.125, 0.081, 0.044, "#fffde1");
    add(sign * 0.205, 0.262, half + 0.018, 0.151, 0.083, 0.046, "#ff2d33");
    add(sign * 0.303, 0.386, -half + 0.25, 0.068, 0.051, 0.091, body);
    if (taxi || bus) add(sign * 0.292, 0.28, 0, 0.018, 0.04, len * 0.54, black);
  }
  return parts;
}
function walker(i: number) {
  const { parts, add } = kit(),
    skin = skins[(i * 7) % skins.length],
    shirt = paints[i % 8],
    cap = i % 3 === 0;
  add(0, 0.018, 0, 0.24, 0.018, 0.21, "#293858");
  add(0, 0.365, 0, 0.182, 0.253, 0.132, shirt);
  add(0, 0.55, -0.012, 0.161, 0.153, 0.151, skin);
  add(0, 0.626, 0, 0.176, 0.066, 0.172, cap ? brass : hair[i % 4]);
  add(0, 0.566, 0.059, 0.172, 0.116, 0.047, hair[i % 4]);
  if (cap) add(0, 0.606, -0.093, 0.168, 0.025, 0.08, brass);
  if (i % 2) add(0, 0.373, 0.094, 0.152, 0.195, 0.076, "#243758");
  for (const s of [-1, 1]) {
    add(s * 0.043, 0.565, -0.094, 0.024, 0.025, 0.021, black);
    add(s * 0.058, 0.163, 0, 0.073, 0.208, 0.087, black, s);
    add(s * 0.058, 0.066, -0.019, 0.082, 0.07, 0.14, ivory, s);
    add(s * 0.122, 0.403, 0, 0.061, 0.134, 0.092, shirt, -s);
    add(s * 0.122, 0.306, 0, 0.052, 0.102, 0.07, skin, -s);
  }
  return parts;
}
function ship(type: number) {
  const { parts, add } = kit(),
    cargo = type === 0,
    ferry = type === 1,
    len = cargo ? 9 : ferry ? 5.5 : 3.5,
    w = cargo ? 2.43 : ferry ? 1.82 : 1.17;
  const col = cargo ? "#273553" : ferry ? "#f05e3d" : "#207d99";
  for (let j = 0; j < 5; j++) {
    const t = j / 5;
    add(
      0,
      0.19 + j * 0.026,
      -len * (0.32 + t * 0.22),
      w * (1 - 0.185 * j),
      0.62 + j * 0.07,
      len * 0.096,
      col,
    );
    add(
      0,
      0.522 + j * 0.064,
      -len * (0.32 + t * 0.22),
      w * (1 - 0.185 * j),
      0.123,
      len * 0.1,
      ivory,
    );
  }
  add(0, 0.23, 0.084 * len, w, 0.62, len * 0.84, col);
  add(0, 0.054, 0.084 * len, w + 0.05, 0.184, len * 0.86, "#e54835");
  add(0, 0.58, 0.084 * len, w + 0.07, 0.145, len * 0.84, ivory);
  add(0, 0.664, 0.078 * len, w - 0.2, 0.05, len * 0.8, "#8394a9");
  const cabin = cargo ? len * 0.312 : len * 0.074;
  const wide = w * 0.78,
    deep = cargo ? 1.5 : len * 0.53;
  for (let j = 0; j < (cargo || ferry ? 2 : 1); j++) {
    const y = 0.82 + j * 0.49;
    add(0, y, cabin, wide, 0.31, deep, ivory);
    add(0, y + 0.215, cabin, wide + 0.01, 0.18, deep + 0.01, glass);
    for (let i = 0; i < 6; i++)
      add(
        0,
        y + 0.216,
        cabin + deep * (i / 5 - 0.5),
        wide + 0.04,
        0.187,
        0.074,
        ivory,
      );
    add(0, y + 0.337, cabin, wide + 0.137, 0.081, deep + 0.18, ivory);
  }
  const top = cargo || ferry ? 1.73 : 1.23;
  add(0, top + 0.48, cabin, 0.094, 1.15, 0.094, ivory);
  add(0, top + 0.81, cabin, 0.56, 0.054, 0.099, ivory);
  add(0, top + 1.07, cabin, 0.141, 0.154, 0.148, brass);
  add(0, top + 0.18, cabin + 0.41, 0.42, 0.49, 0.31, "#ea6746");
  add(0, top + 0.43, cabin + 0.41, 0.43, 0.13, 0.32, black);
  if (cargo)
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 3; j++)
        for (let h = 0; h < (k === 0 ? 1 : 2); h++) {
          const x = (j - 1) * 0.724,
            z = -2.34 + k * 1.54;
          add(
            x,
            0.987 + h * 0.608,
            z,
            0.68,
            0.58,
            1.465,
            paints[(k * 3 + j + h * 5) % 8],
          );
          for (let rib = 0; rib < 3; rib++)
            add(
              x - 0.18 + rib * 0.18,
              1.283 + h * 0.608,
              z,
              0.034,
              0.018,
              1.35,
              "#dde1de",
            );
        }
  for (const s of [-1, 1]) {
    add(s * w * 0.49, 0.806, 0.08 * len, 0.036, 0.038, len * 0.81, ivory);
    add(
      s * w * 0.46,
      0.84,
      -len * 0.316,
      0.118,
      0.128,
      0.119,
      s > 0 ? "#64ffe0" : "#ff483a",
    );
    for (let i = 0; i < 8; i++)
      add(s * w * 0.49, 0.69, (i / 10 - 0.3) * len, 0.035, 0.236, 0.034, ivory);
    for (let j = 0; j < 7; j++)
      add(
        s * (w * 0.36 + j * 0.14),
        0.018,
        len * 0.49 + j * 0.5,
        0.115,
        0.04,
        0.32,
        "#87dcfa",
        2,
      );
  }
  return parts;
}
type Agent = {
  kit: Kit;
  x: number;
  z: number;
  y: number;
  rotation: number;
  step: number;
  scale: number;
};
const actor = (parts: Kit): Agent => ({
  kit: parts,
  x: 0,
  z: 0,
  y: 0,
  rotation: 0,
  step: 0,
  scale: 1,
});
export function createPool(
  e: number,
  quality: number,
  mode: number,
  peers: Position[] = [],
) {
  const n = e / 4,
    rand = rng(451);
  const vehicles = Array.from(
    { length: Math.min((n + 1) * 2, quality ? 48 : 16) },
    (_, i) =>
      actor(
        car(
          paints[(i * 5 + 1) % 8],
          i % 11 === 3 ? 3 : i % 8 === 2 ? 2 : i % 5 === 1 ? 1 : 0,
        ),
      ),
  );
  const people = Array.from(
    { length: Math.min(quality ? 116 : 28, n * 10) },
    (_, i) => ({
      ...actor(walker(i)),
      seed: rand(),
      lane: Math.floor(rand() * (n + 1)),
      side: rand() > 0.5 ? 1 : -1,
    }),
  );
  const ships = [0, 1, 2, 1, 2].map((i) => actor(ship(i)));
  const player = actor(car("#ff563c", 0, true)),
    friends = peers.map(() => actor(car("#fa78e1", 0)));
  const all = [
    ...vehicles,
    ...people,
    ...ships,
    ...(mode === 5 ? [player, ...friends] : []),
  ];
  return {
    vehicles,
    people,
    ships,
    all,
    player,
    friends,
    total: all.reduce((a, b) => a + b.kit.length, 0),
  };
}
export function advance(
  pool: ReturnType<typeof createPool>,
  e: number,
  t: number,
  hero: Position,
  peers: Position[] = [],
) {
  const { vehicles, people, ships, player, friends } = pool;
  const span = 2 * e,
    n = e / 4;
  vehicles.forEach((o, i) => {
    const axis = i % 2,
      dir = (Math.floor(i / 2) % 2 === 0 ? 1 : -1) * (axis ? 1 : -1);
    const line = 8 * ((Math.floor(i / 2) + axis * 2) % (n + 1)) - e;
    // Offset the two flows by half a crossing interval.
    const u = line + (axis ? -1 : 1) * dir * 0.399;
    const p = (((t * 3.2 + axis * 4 + Math.floor(i / 2) * 8) % span) - e) * dir;
    o.x = axis ? p : u;
    o.z = axis ? u : p;
    o.rotation = axis ? (-dir * Math.PI) / 2 : dir === 1 ? Math.PI : 0;
  });
  people.forEach((o, i) => {
    const dir = i % 2 ? -1 : 1;
    const axis = i % 4 < 2;
    const line = o.lane * 8 - e,
      side = o.lane === 0 ? 1 : o.lane === n ? -1 : o.side;
    const p = (((t * (0.41 + o.seed * 0.32) + o.seed * span) % span) - e) * dir;
    const u = line + side * (1.03 + 0.12 * o.seed);
    o.x = axis ? p : u;
    o.z = axis ? u : p;
    o.y = Math.abs(p - 8 * Math.round(p / 8)) > 3.16 ? 0.04 : 0.24;
    o.step = Math.sin(t * 6 + i);
    o.rotation = axis ? (-dir * Math.PI) / 2 : dir === 1 ? Math.PI : 0;
  });
  ships.forEach((o, i) => {
    const dir = i % 2 ? -1 : 1,
      axis = i === 3 || i === 4;
    const p =
      (((t * (i === 0 ? 0.68 : 1.13) + e * (i === 0 ? 0.72 : 1.45)) % span) -
        e) *
      dir;
    const u = (e + (i === 2 ? 10.5 : 5.6)) * (i === 1 || i === 4 ? -1 : 1);
    o.x = axis ? u : p;
    o.z = axis ? p : u;
    o.y = -2.67 + Math.sin(t * 1.12 + i) * 0.08;
    o.rotation = axis ? (dir === 1 ? Math.PI : 0) : (-dir * Math.PI) / 2;
    o.step = Math.sin(t * 5);
  });
  player.x = hero.x;
  player.z = hero.z;
  player.rotation = hero.angle;
  player.scale = 1.13;
  friends.forEach((a, i) => {
    a.x = peers[i].x;
    a.z = peers[i].z;
    a.rotation = peers[i].angle;
  });
}
export function Life({
  clock,
  edge: e,
  hero,
  peers,
}: {
  clock: { current: number };
  edge: number;
  hero: Position;
  peers: Position[];
}) {
  const mesh = useRef<T.InstancedMesh>(null);
  const { quality, mode } = useView();
  const pool = useMemo(
    () => createPool(e, quality, mode, peers),
    [e, quality, mode, peers.length],
  );
  const temp = useMemo(() => new T.Object3D(), []);
  useFrame(() => {
    const inst = mesh.current;
    if (!inst) return;
    const t = clock.current;
    advance(pool, e, t, hero, peers);
    const { all } = pool;
    let index = 0;
    const init = !inst.userData.ready;
    for (const o of all) {
      const sina = Math.sin(o.rotation),
        cosa = Math.cos(o.rotation);
      for (const p of o.kit) {
        const swing = p.bend !== 2 && p.bend !== 0;
        const z =
          p.z +
          (swing
            ? o.step * p.bend * (p.y < 0.12 ? 0.078 : 0.046)
            : p.bend === 2
              ? o.step * 0.1
              : 0);
        temp.position.set(
          o.x + (cosa * p.x + sina * z) * o.scale,
          o.y + p.y * o.scale,
          o.z + (cosa * z - sina * p.x) * o.scale,
        );
        temp.rotation.set(
          swing && p.y > 0.11 ? -o.step * p.bend * 0.32 : 0,
          o.rotation,
          0,
          "YXZ",
        );
        temp.scale.set(p.w * o.scale, p.h * o.scale, p.d * o.scale);
        temp.updateMatrix();
        inst.setMatrixAt(index, temp.matrix);
        if (init) inst.setColorAt(index, new T.Color(p.c));
        index++;
      }
    }
    inst.userData.ready = true;
    inst.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <hemisphereLight args={["#edfbff", "#9daae5", 1.87]} />
      <directionalLight intensity={1.86} position={[2, 9, 6]} />
      <instancedMesh
        key={pool.total + "-" + e}
        args={[undefined, undefined, pool.total]}
        ref={mesh}
        frustumCulled={false}
      >
        <boxGeometry />
        <meshLambertMaterial />
      </instancedMesh>
    </>
  );
}
