import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import type { Lot } from "../../../packages/city-engine/plan";
import { useView } from "./state";

function Part({
  x = 0,
  y = 0,
  z = 0,
  w,
  h,
  d,
  c,
}: {
  x?: number;
  y?: number;
  z?: number;
  w: number;
  h: number;
  d: number;
  c: string;
}) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[w, h, d]} />
      <meshBasicMaterial color={c} />
    </mesh>
  );
}
// Display a temporary, explicitly requested illustration for verified data.
export function Activity({ lot }: { lot: Lot }) {
  const { event } = useView(),
    rot = useRef<Group>(null),
    time = useRef(0);
  useFrame((_, delta) => {
    const g = rot.current;
    if (!g) return;
    const t = (time.current += delta);
    if (event === "commit") g.rotation.y = t * 0.45;
    if (event === "bug" || event === "pr")
      g.position.z = lot.z - 4 + ((t * 2) % 8);
    if (event === "release") {
      g.children.forEach((obj, i) => {
        const f = (t + (i % 3) * 0.36) % 1.65;
        obj.position.set(
          Math.cos(i * 2.4) * f * 2,
          Math.sin(i * 2.4) * f * 2 + 2 - f * f,
          (i % 3) - 1,
        );
        obj.scale.setScalar(1.7 - f);
      });
    }
  });
  const { x, z, h } = lot;
  if (event === "commit")
    return (
      <group position={[x + 2.48, 0, z]}>
        <Part y={h / 2 + 2} w={0.22} h={h + 4} d={0.22} c="#ffbb32" />
        <group position={[0, h + 4, 0]} ref={rot}>
          <Part x={-1.6} w={6} h={0.25} d={0.25} c="#ffbd39" />
          <Part x={1.18} w={0.8} h={0.64} d={0.55} c="#df7e2c" />
          <Part x={-4.45} y={-0.67} w={0.08} h={1.4} d={0.08} c="#fff3ce" />
        </group>
      </group>
    );
  if (event === "release")
    return (
      <group position={[x, h + 4, z]} ref={rot}>
        {Array.from({ length: 48 }, (_, i) => (
          <Part
            key={i}
            w={0.15}
            h={0.15}
            d={0.15}
            c={["#ffae47", "#5fffc1", "#ef88ff"][i % 3]}
          />
        ))}
      </group>
    );
  if (event === "bug" || event === "pr")
    return (
      <group ref={rot} position={[x + 3.58, 0.41, z]}>
        <Part
          w={0.6}
          h={0.65}
          d={1.28}
          c={event === "bug" ? "#ff2e36" : "#ff9625"}
        />
        <Part y={0.39} w={0.48} h={0.17} d={0.26} c="#f3fcff" />
      </group>
    );
  return null;
}
