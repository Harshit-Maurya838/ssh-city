import { type ThreeElements, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import type { Pose } from "./driver";
import { Merged } from "./merged";
import {
  Ball,
  Box,
  Cylinder,
  cylinder,
  dome,
  GROUND,
  Solid,
  unitBox,
} from "./parts";

const EYES = [-0.12, 0.12];

export function Player(props: ThreeElements["group"]) {
  return (
    <group scale={1.12} {...props}>
      <Merged>
        <Cylinder
          top={0.3}
          bottom={0.44}
          height={0.8}
          sides={18}
          at={[0, 0.16, 0]}
          paint="sun"
        />
        <Ball radius={0.34} at={[0, 1.2, 0]} paint="skin" />
        <Solid
          geometry={dome}
          paint="red"
          position-y={1.24}
          scale={[0.37, 0.3145, 0.37]}
        />
        <Solid
          geometry={cylinder(0.24, 0.24, 0.05, 16)}
          paint="red"
          position={[0, 1.275, 0.3]}
          scale-z={0.9}
        />
        {EYES.map((x) => (
          <group key={x}>
            <Ball radius={0.05} at={[x, 1.15, 0.31]} paint="ink" />
            <Box size={[0.18, 0.18, 0.28]} at={[x * 1.3, 0, 0.03]} paint="ink" />
          </group>
        ))}
        <Box size={[0.5, 0.36, 0.2]} at={[-0.1, 0.42, -0.42]} paint="ink" />
        <Solid
          geometry={unitBox}
          paint="ink"
          position={[0, 0.825, 0.36]}
          rotation-z={0.6}
          scale={[0.09, 0.855, 0.06]}
        />
      </Merged>
    </group>
  );
}

/** The player in a level, who can walk. */
export function Walker({ pose }: { pose: Pose }) {
  const place = useRef<Group>(null);
  const body = useRef<Group>(null);

  useFrame(() => {
    if (!place.current || !body.current) return;
    const { x, z, turn, walking, visible } = pose.player;
    place.current.visible = visible;
    place.current.position.set(x, GROUND, z);
    place.current.rotation.y = turn;
    const step = walking ? Math.sin(x * 3.4) : 0;
    body.current.position.y = Math.abs(step) * 0.22;
    body.current.rotation.z = step * 0.07;
  });

  return (
    <group ref={place}>
      <Player ref={body} />
    </group>
  );
}

/** The guard is sshd. */
export function Guard() {
  return (
    <group position={[-1.75, 0, 1.02]}>
      <Cylinder
        top={0.3}
        bottom={0.4}
        height={0.95}
        sides={16}
        at={[0, 0.08, 0]}
        paint="teal"
      />
      <Ball radius={0.33} at={[0, 1.22, 0]} paint="cream" />
      <Cylinder top={0.4} height={0.07} sides={16} at={[0, 1.4, 0]} paint="ink" />
      <Cylinder
        top={0.27}
        bottom={0.29}
        height={0.3}
        sides={16}
        at={[0, 1.45, 0]}
        paint="ink"
      />
      <group position-y={1.22} rotation-y={-0.9}>
        {EYES.map((x) => (
          <Ball key={x} radius={0.055} at={[x, 0, 0.31]} paint="ink" />
        ))}
      </group>
      <Box size={[0.05, 1.5, 0.05]} at={[0.02, 0, 0.5]} paint="ink" />
      <Cylinder
        top={0}
        bottom={0.1}
        height={0.26}
        sides={8}
        at={[0.02, 1.49, 0.5]}
        paint="sun"
      />
    </group>
  );
}

/** The eavesdropper, in a red boat. */
export function Spy({ pose }: { pose: Pose }) {
  const boat = useRef<Group>(null);

  useFrame(() => {
    if (!boat.current) return;
    boat.current.position.y = Math.sin(pose.time * 1.3) * 0.06;
    boat.current.rotation.z = Math.sin(pose.time * 1.1) * 0.03;
  });

  return (
    <group ref={boat} position-x={0.2} position-z={5.4}>
      <Merged>
        <Solid
          geometry={cylinder(0.75, 0.45, 0.55, 4)}
          paint="red"
          position-y={0.24}
          rotation-y={Math.PI / 4}
          scale-x={1.7}
        />
        <Cylinder
          top={0.24}
          bottom={0.34}
          height={0.7}
          sides={14}
          at={[0.2, 0.45, 0]}
          paint="ink"
        />
        <Ball radius={0.27} at={[0.2, 1.36, 0]} paint="skin" />
        <Cylinder
          top={0.42}
          height={0.05}
          sides={16}
          at={[0.2, 1.5, 0]}
          paint="ink"
        />
        <Cylinder
          top={0.24}
          bottom={0.26}
          height={0.26}
          sides={16}
          at={[0.2, 1.54, 0]}
          paint="ink"
        />
        <Solid
          geometry={cylinder(0.12, 0.07, 0.95, 12)}
          paint="sun"
          position={[-0.05, 1.525, -0.4]}
          rotation={[-1.15, 0, 0.15]}
        />
      </Merged>
    </group>
  );
}
