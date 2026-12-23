import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import type { Group } from "three";
import type { Pose } from "./driver";
import { Merged } from "./merged";
import { keyAt, mix, noteAt, padlockAt } from "./motion";
import {
  Ball,
  Box,
  Cylinder,
  cylinder,
  keyRing,
  shackleArch,
  Solid,
} from "./parts";

type Ref = RefObject<Group | null>;

function Key({ ref }: { ref: Ref }) {
  return (
    <group ref={ref}>
      <Merged>
        <Solid geometry={keyRing} paint="sun" position-y={0.62} />
        <Box size={[0.2, 1.35, 0.2]} at={[0, -1.12, 0]} paint="sun" />
        <Box size={[0.36, 0.17, 0.18]} at={[0.24, -1.05, 0]} paint="sun" />
        <Box size={[0.28, 0.17, 0.18]} at={[0.2, -0.72, 0]} paint="sun" />
      </Merged>
    </group>
  );
}

function Padlock({ ref, shackle }: { ref: Ref; shackle: Ref }) {
  return (
    <group ref={ref}>
      <group ref={shackle}>
        <Merged>
          <Solid geometry={shackleArch} paint="cream" position-y={0.28} />
          {/* Long enough to stay in the body when the padlock opens. */}
          {[-0.37, 0.37].map((x) => (
            <Cylinder
              key={x}
              top={0.11}
              height={0.6}
              sides={10}
              at={[x, -0.3, 0]}
              paint="cream"
            />
          ))}
        </Merged>
      </group>
      <Merged>
        <Box size={[1.15, 0.95, 0.42]} at={[0, -0.95, 0]} paint="sun" />
        <Ball radius={0.13} at={[0, -0.42, 0.2]} paint="ink" />
        <Box size={[0.1, 0.32, 0.06]} at={[0, -0.78, 0.2]} paint="ink" />
      </Merged>
    </group>
  );
}

function Note({ ref, stamp }: { ref: Ref; stamp: Ref }) {
  return (
    <group ref={ref}>
      <Merged>
        <Box size={[1.05, 0.72, 0.06]} at={[0, -0.36, 0]} paint="white" />
        {[0.14, -0.02].map((y) => (
          <Box key={y} size={[0.46, 0.05, 0.02]} at={[-0.2, y, 0.04]} paint="ink" />
        ))}
      </Merged>
      <group ref={stamp}>
        <Solid
          geometry={cylinder(0.2, 0.2, 0.04, 20)}
          paint="sun"
          position={[0.27, -0.1, 0.04]}
          rotation-x={Math.PI / 2}
        />
      </group>
    </group>
  );
}

/** The private key, its public padlock, and the note the key signs. */
export function KeyPair({ pose }: { pose: Pose }) {
  const key = useRef<Group>(null);
  const keyTurn = useRef<Group>(null);
  const padlock = useRef<Group>(null);
  const padlockTurn = useRef<Group>(null);
  const shackle = useRef<Group>(null);
  const note = useRef<Group>(null);
  const stamp = useRef<Group>(null);

  useFrame(({ camera }) => {
    for (const [{ current: group }, at, size] of [
      [key, keyAt(pose.keyDip), pose.keySize],
      [padlock, padlockAt(pose.padlock), pose.padlockSize * mix(1, 0.8, pose.padlock)],
      [note, noteAt(pose.note.flight), pose.note.size],
    ] as const) {
      if (!group) continue;
      group.visible = size > 0;
      group.position.copy(at);
      group.scale.setScalar(Math.max(0.001, size));
      group.quaternion.copy(camera.quaternion);
    }
    if (keyTurn.current) {
      keyTurn.current.rotation.y = Math.sin(pose.time * 0.9) * 0.5;
    }
    if (padlockTurn.current) {
      // Once sent, it hangs still.
      padlockTurn.current.rotation.y =
        pose.padlock > 0 ? 0 : Math.sin(pose.time * 0.9 + 1) * 0.35;
    }
    if (shackle.current) shackle.current.position.y = 0.24 * pose.shackle;
    if (stamp.current) stamp.current.visible = pose.note.signed;
  });

  return (
    <>
      <group ref={key} visible={false}>
        <Key ref={keyTurn} />
      </group>
      <group ref={padlock} visible={false}>
        <Padlock ref={padlockTurn} shackle={shackle} />
      </group>
      <Note ref={note} stamp={stamp} />
    </>
  );
}
