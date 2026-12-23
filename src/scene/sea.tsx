import { useFrame } from "@react-three/fiber";
import { Color, MeshBasicMaterial } from "three";
import type { LevelId } from "@/sim/types";
import { calmQuery } from "./driver";

/** One for each level. Level 0 is the home page. */
const SEA: Record<0 | LevelId, Color> = {
  0: new Color(0xf4a08a),
  1: new Color(0xf4a08a),
  2: new Color(0x2f7f8f),
  3: new Color(0x7cc3dc),
  4: new Color(0x7cc3dc),
};
const WHITE = new Color(0xffffff);

/** The sea and sky right now. It lives here so a new page fades from the old one. */
const current = SEA[0].clone();
const seaMaterial = new MeshBasicMaterial({ color: current });
/** The sea colour mixed with some white, for things far away. */
export const farMaterials = {
  tower: new MeshBasicMaterial(),
  base: new MeshBasicMaterial(),
};

/** An opaque sheet in the sky colour, so anything below it is truly hidden. */
export function Sea({ level }: { level: 0 | LevelId }) {
  useFrame((_, delta) => {
    current.lerp(SEA[level], calmQuery().matches ? 1 : Math.min(1, delta * 4));
    seaMaterial.color.copy(current);
    farMaterials.tower.color.copy(current).lerp(WHITE, 0.2);
    farMaterials.base.color.copy(current).lerp(WHITE, 0.1);
  });

  return (
    <>
      <primitive object={current} attach="background" />
      <mesh rotation-x={-Math.PI / 2} material={seaMaterial}>
        <planeGeometry args={[240, 240]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial color={0x5a1a3a} opacity={0.24} />
      </mesh>
    </>
  );
}
