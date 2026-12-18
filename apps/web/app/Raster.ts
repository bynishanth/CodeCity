// Compact orthographic software renderer for browsers that disable WebGL.
// Fill three camera-facing parallelograms per cuboid using a linear depth buffer.
import { Color } from "three";
import { blocks } from "./model";
import { advance, createPool, Position } from "./Life";
import { Plan } from "../../../packages/city-engine/plan";

const linear = new Uint8Array(1601);
for (let i = 0; i < linear.length; i++)
  linear[i] = Math.min(
    255,
    Math.round(
      255 * (i <= 3 ? 0.01292 * i : 1.055 * (i / 1000) ** (1 / 2.4) - 0.055),
    ),
  );
function rgba(r: number, g: number, b: number, k: number) {
  return (
    (255 << 24) |
    (linear[Math.min(1600, Math.round(b * k * 1000))] << 16) |
    (linear[Math.min(1600, Math.round(g * k * 1000))] << 8) |
    linear[Math.min(1600, Math.round(r * k * 1000))]
  );
}
export function raster(
  city: Plan,
  width: number,
  height: number,
  theme: number,
  cut: number,
  quality: number,
  mode: number,
  selected: number,
) {
  const { geo, mat } = blocks(city, theme, cut, quality > 0 && city.n <= 15);
  const { offset, dim, paint } = geo.attributes;
  const n = width * height,
    e = city.edge;
  const depth = new Float32Array(n),
    image = new Uint32Array(n),
    ids = new Float64Array(n);
  const cache = new Uint32Array(n),
    zcache = new Float32Array(n);
  const pool = createPool(e, quality, mode);
  const color = new Color();
  const motion = pool.all.map((a) =>
    a.kit.map((p) => color.set(p.c).toArray()),
  );
  const index = new Map(
    city.lots.filter((l) => l.r).map((l) => [l.x + "," + l.z, l.r!.id]),
  );
  const owners = new Float64Array(offset.count);
  const light = mat.uniforms.light.value;
  for (let i = 0; i < owners.length; i++) {
    if (geo.attributes.lag.getX(i) >= 0)
      owners[i] =
        index.get(
          8 * Math.round(offset.getX(i) / 8) +
            "," +
            8 * Math.round(offset.getZ(i) / 8),
        ) || 0;
  }
  const water = new Color(
    ["#103560", "#623445", "#297fbc", "#203858", "#4e9ac6", "#431e71"][theme],
  );
  const sea = rgba(water.r, water.g, water.b, 1);
  let last = "",
    cx = 0,
    cy = 0,
    scale = 1,
    s = 0,
    c = 0,
    k = 0,
    l = 0,
    lastId = 0,
    staticLayer = true;
  function face(
    x: number,
    y: number,
    z: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    col: number,
  ) {
    const det = ax * by - ay * bx;
    if (Math.abs(det) < 0.06) return;
    const dx = (az * by - bz * ay) / det,
      dy = (bz * ax - az * bx) / det;
    const y0 = Math.max(0, Math.ceil(y - Math.abs(ay) - Math.abs(by))),
      y1 = Math.min(height - 1, Math.floor(y + Math.abs(ay) + Math.abs(by)));
    for (let row = y0; row <= y1; row++) {
      const v = row - y;
      let left = 0,
        right = width - 1;
      if (Math.abs(by) > 1e-6) {
        const mid = x + (bx * v) / by,
          r = Math.abs(det / by);
        left = Math.max(left, Math.ceil(mid - r));
        right = Math.min(right, Math.floor(mid + r));
      }
      if (Math.abs(ay) > 1e-6) {
        const mid = x + (ax * v) / ay,
          r = Math.abs(det / ay);
        left = Math.max(left, Math.ceil(mid - r));
        right = Math.min(right, Math.floor(mid + r));
      }
      let z0 = z + dx * (left - x) + dy * v;
      for (
        let i = row * width + left, end = row * width + right;
        i <= end;
        i++, z0 += dx
      ) {
        if (z0 < depth[i]) continue;
        depth[i] = z0;
        image[i] = col;
        if (staticLayer) ids[i] = lastId;
      }
    }
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    g: number,
    b: number,
  ) {
    const a = x * s + z * c,
      X = cx + scale * (x * c - z * s),
      Y = cy + scale * (a * k - y * l),
      Z = a * l + y * k;
    w *= 0.5;
    h *= 0.5;
    d *= 0.5;
    const px = c * w * scale,
      py = s * w * k * scale,
      pz = s * w * l,
      qx = -s * d * scale,
      qy = c * d * k * scale,
      qz = c * d * l,
      hy = -h * l * scale,
      hz = h * k;
    if (
      X + Math.abs(px) + Math.abs(qx) < 0 ||
      X - Math.abs(px) - Math.abs(qx) > width ||
      Y + Math.abs(py) + Math.abs(qy) - hy < 0 ||
      Y - Math.abs(py) - Math.abs(qy) + hy > height
    )
      return;
    const sa = Math.sign(s),
      ca = Math.sign(c),
      lit = light * (lastId && lastId === selected ? 1.74 : 1);
    face(
      X + px * sa,
      Y + py * sa,
      Z + pz * sa,
      0,
      hy,
      hz,
      qx,
      qy,
      qz,
      rgba(r, g, b, lit * 0.57),
    );
    face(
      X + qx * ca,
      Y + qy * ca,
      Z + qz * ca,
      0,
      hy,
      hz,
      px,
      py,
      pz,
      rgba(r, g, b, lit * 0.94),
    );
    face(X, Y + hy, Z + hz, px, py, pz, qx, qy, qz, rgba(r, g, b, lit * 1.34));
  }
  const draw = (
    time: number,
    angle: number,
    pitch: number,
    zoom: number,
    originX: number,
    originY: number,
    hero: Position,
  ) => {
    const frame = [angle, pitch, zoom, originX, originY].join(";");
    if (last !== frame) {
      last = frame;
      staticLayer = true;
      cx = originX;
      cy = originY;
      scale = zoom;
      s = Math.sin(angle);
      c = Math.cos(angle);
      k = Math.sin(pitch);
      l = Math.cos(pitch);
      depth.fill(-1e6);
      ids.fill(0);
      image.fill(0);
      for (let j = 0; j < height; j++) {
        const a = ((j - cy) / scale - 2.76 * l) / k;
        for (let i = 0; i < width; i++) {
          const h = (i - cx) / scale;
          const distance =
            Math.max(Math.abs(s * a + c * h), Math.abs(c * a - s * h)) - e;
          if (distance > 15) continue;
          const opacity = Math.max(0, Math.min(1, (15 - distance) / 10));
          image[j * width + i] =
            (sea & 0xffffff) | (Math.floor(opacity * 243) << 24);
        }
      }
      for (let i = 0; i < offset.count; i++) {
        lastId = owners[i];
        box(
          offset.getX(i),
          offset.getY(i),
          offset.getZ(i),
          dim.getX(i),
          dim.getY(i),
          dim.getZ(i),
          paint.getX(i),
          paint.getY(i),
          paint.getZ(i),
        );
      }
      cache.set(image);
      zcache.set(depth);
    } else {
      depth.set(zcache);
      image.set(cache);
    }
    staticLayer = false;
    lastId = 0;
    advance(pool, e, time, hero);
    pool.all.forEach((o, idx) => {
      const sn = Math.sin(o.rotation),
        cs = Math.cos(o.rotation);
      o.kit.forEach((p, j) => {
        const z = p.z + (p.bend === 2 ? 0.083 : o.step * p.bend * 0.06);
        const rgb = motion[idx][j];
        box(
          o.x + (cs * p.x + sn * z) * o.scale,
          o.y + p.y * o.scale,
          o.z + (cs * z - sn * p.x) * o.scale,
          (Math.abs(cs) * p.w + Math.abs(sn) * p.d) * o.scale,
          p.h * o.scale,
          (Math.abs(sn) * p.w + Math.abs(cs) * p.d) * o.scale,
          rgb[0],
          rgb[1],
          rgb[2],
        );
      });
    });
    return image;
  };
  return {
    draw,
    ids,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
