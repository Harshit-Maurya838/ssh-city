import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Mesh } from "three";
import type { Pose } from "./driver";
import { ringSize, SLABS, slabHeight } from "./motion";
import {
  Box,
  GROUND,
  LAPTOP_X,
  ringArch,
  rippleMaterials,
  rippleSquare,
  SERVER_X,
  Solid,
  tunnelMaterial,
  tunnelShell,
} from "./parts";

const START = LAPTOP_X + 2.62;
const END = SERVER_X - 2.98;
const STEP = (END - START) / SLABS;
const LENGTH = END - START;

const slabs = Array.from({ length: SLABS }, (_, index) => index);
const rings = Array.from({ length: SLABS + 1 }, (_, index) => index);

/** The bridge is the connection. */
export function Bridge({ pose }: { pose: Pose }) {
  const groups = useRef<(Group | null)[]>([]);

  useFrame(() => {
    groups.current.forEach((group, index) => {
      if (group) group.position.y = slabHeight(index, pose.bridge, pose.rising);
    });
  });

  return slabs.map((index) => (
    <group
      key={index}
      ref={(group) => {
        groups.current[index] = group;
      }}
      position-x={START + STEP * (index + 0.5)}
    >
      <Box
        size={[STEP - 0.06, 0.26, 1.9]}
        at={[0, GROUND - 0.26, 0]}
        paint="cream"
      />
      {[-0.85, 0.85].map((z) => (
        <Box
          key={z}
          size={[STEP - 0.06, 0.24, 0.16]}
          at={[0, GROUND, z]}
          paint="teal"
        />
      ))}
      {index % 2 === 1 && (
        <Box size={[0.5, 1.6, 1.3]} at={[0, GROUND - 1.86, 0]} paint="rock2" />
      )}
    </group>
  ));
}

/** The tunnel is encryption. */
export function Tunnel({ pose }: { pose: Pose }) {
  const tunnel = useRef<Group>(null);
  const glass = useRef<Mesh<typeof tunnelShell, typeof tunnelMaterial>>(null);
  const arches = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    if (tunnel.current) tunnel.current.visible = pose.tunnel > 0;
    if (glass.current) glass.current.material.opacity = 0.3 * pose.tunnel;
    arches.current.forEach((arch, index) => {
      // A size of exactly 0 can't be turned into a valid matrix.
      arch?.scale.setScalar(
        Math.max(0.001, ringSize(index, pose.tunnel, pose.sealing)),
      );
    });
  });

  return (
    <group
      ref={tunnel}
      position={[(START + END) / 2, GROUND, 0]}
      scale-y={1.75}
    >
      <mesh
        ref={glass}
        geometry={tunnelShell}
        material={tunnelMaterial}
        rotation-z={Math.PI / 2}
        scale-y={LENGTH}
      />
      {rings.map((index) => (
        <Solid
          key={index}
          ref={(arch) => {
            arches.current[index] = arch;
          }}
          geometry={ringArch}
          paint="teal"
          position-x={STEP * index - LENGTH / 2}
          rotation-y={Math.PI / 2}
        />
      ))}
    </group>
  );
}

/** Three pale squares that spread on the water around an island. */
export function Ripples({
  x,
  size,
  pose,
}: {
  x: number;
  size: number;
  pose: Pose;
}) {
  const squares = useRef<
    (Mesh<typeof rippleSquare, (typeof rippleMaterials)[number]> | null)[]
  >([]);

  useFrame(() => {
    squares.current.forEach((square, index) => {
      if (!square) return;
      const spread = (pose.time * 0.16 + index / 3) % 1;
      square.scale.setScalar(size * 0.7072 * (1.04 + spread * 0.22));
      // Standing still, all three stay visible.
      square.material.opacity =
        pose.time === 0
          ? 0.2
          : 0.42 * (1 - spread) * Math.min(1, spread * 6);
    });
  });

  return rippleMaterials.map((material, index) => (
    <mesh
      key={index}
      ref={(square: (typeof squares.current)[number]) => {
        squares.current[index] = square;
      }}
      geometry={rippleSquare}
      material={material}
      position={[x, 0.03, 0]}
      rotation-x={-Math.PI / 2}
    />
  ));
}
