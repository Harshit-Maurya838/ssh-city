import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import type { Pose } from "./driver";
import {
  ball,
  cloudMaterial,
  Cylinder,
  cylinder,
  dome,
  GROUND,
  sailMaterial,
  sailShape,
  Solid,
  unitBox,
} from "./parts";
import { Merged } from "./merged";
import { farMaterials } from "./sea";

export function Tree({ x, z, size = 1 }: { x: number; z: number; size?: number }) {
  return (
    <group position={[x, GROUND, z]} scale={size}>
      <Cylinder
        top={0.07}
        bottom={0.1}
        height={0.4}
        sides={8}
        at={[0, 0, 0]}
        paint="ink"
      />
      <Cylinder
        top={0}
        bottom={0.42}
        height={1.7}
        sides={10}
        at={[0, 0.35, 0]}
        paint="leaf"
      />
    </group>
  );
}

export function Sailboat({ pose }: { pose: Pose }) {
  const boat = useRef<Group>(null);

  useFrame(() => {
    boat.current?.position.set(
      3.2 + Math.sin(pose.time * 0.07) * 1.2,
      Math.sin(pose.time) * 0.06,
      9.4,
    );
  });

  return (
    <group ref={boat}>
      <Solid
        geometry={cylinder(0.7, 0.4, 0.45, 4)}
        paint="cream"
        position-y={0.2}
        rotation-y={Math.PI / 4}
        scale-x={1.7}
      />
      <Cylinder top={0.04} height={2} sides={8} at={[0, 0.4, 0]} paint="ink" />
      <mesh
        geometry={sailShape}
        material={sailMaterial}
        position={[0.07, 0.65, 0]}
        castShadow
      />
    </group>
  );
}

const CLOUDS = [
  { x: 2.1, y: 8.2, z: -6.2, size: 0.6, intro: false },
  { x: 15.5, y: 2.2, z: 2.5, size: 0.9, intro: true },
  { x: -1.5, y: 9.4, z: -9, size: 0.6, intro: false },
];
const PUFFS = [
  { x: -1.3, y: 0, radius: 0.75 },
  { x: 0, y: 0.25, radius: 1.1 },
  { x: 1.25, y: 0, radius: 0.8 },
  { x: 2.2, y: -0.15, radius: 0.5 },
];

/** The home page keeps only what does not sit behind its text. */
export function Clouds({ intro, pose }: { intro: boolean; pose: Pose }) {
  const sky = useRef<Group>(null);

  useFrame(() => {
    // They drift there and back, so the sky is never empty.
    if (sky.current) sky.current.position.x = Math.sin(pose.time * 0.05) * 1.2;
  });

  const clouds = CLOUDS.filter((cloud) => !intro || cloud.intro).map((cloud) => (
    <group
      key={cloud.x}
      position={[cloud.x, cloud.y, cloud.z]}
      scale={cloud.size}
    >
      {PUFFS.map(({ x, y, radius }) => (
        <mesh
          key={x}
          geometry={ball}
          material={cloudMaterial}
          position={[x, y, 0]}
          scale={[radius, radius * 0.72, radius]}
        />
      ))}
    </group>
  ));
  return (
    <group ref={sky}>
      <Merged>{clouds}</Merged>
    </group>
  );
}

/** `across` runs along the screen, `depth` away from the player. */
const FAR_TOWERS = [
  { across: -10.5, depth: 9, width: 1.9, height: 4 },
  { across: -7.6, depth: 12.5, width: 1.5, height: 5.4 },
  { across: -5.4, depth: 11.4, width: 2.1, height: 3.4 },
  { across: -2.6, depth: 13.4, width: 1.5, height: 4.6 },
  { across: 10.2, depth: 8.5, width: 1.8, height: 4.4 },
  { across: 12.6, depth: 6, width: 2.2, height: 3.2 },
  { across: -13.5, depth: 11, width: 2.2, height: 5 },
];

export function FarTowers({ intro }: { intro: boolean }) {
  const { tower, base } = farMaterials;

  const towers = FAR_TOWERS.filter(({ across }) => !intro || across > 0).map(
    ({ across, depth, width, height }) => (
      <group
        key={across}
        position={[
          across * 0.752 + depth * 0.659,
          0,
          across * 0.659 - depth * 0.752,
        ]}
      >
        <mesh
          geometry={unitBox}
          material={tower}
          position-y={height * 0.3}
          scale={[width, height * 0.6, width]}
        />
        <mesh
          geometry={unitBox}
          material={tower}
          position-y={height * 0.75}
          scale={[width * 0.7, height * 0.3, width * 0.7]}
        />
        <mesh
          geometry={dome}
          material={tower}
          position-y={height * 0.9}
          scale={width * 0.34}
        />
        <mesh
          geometry={unitBox}
          material={base}
          position-y={0.1}
          scale={[width * 2, 0.3, width * 2]}
        />
      </group>
    ),
  );
  return <Merged>{towers}</Merged>;
}
