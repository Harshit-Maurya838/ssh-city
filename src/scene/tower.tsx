import { useFrame } from "@react-three/fiber";
import { Suspense, use, useRef } from "react";
import { Color, type Group, type Mesh } from "three";
import { Guard } from "./characters";
import type { Pose } from "./driver";
import { mix } from "./motion";
import {
  arch,
  ball,
  Box,
  Cylinder,
  dome,
  GROUND,
  impostorMaterials,
  ledMaterial,
  ledOffMaterial,
  materials,
  Palette,
  pictures,
  signPlane,
  Solid,
  unitBox,
} from "./parts";

/** The tower's middle, and the wall with the doors. */
const MIDDLE = 0.75;
const FRONT = MIDDLE - 1.7;

const DOORS = [
  { port: 80, z: -1.62, width: 0.86, height: 1.3 },
  { port: 22, z: 0, width: 1.35, height: 2 },
  { port: 443, z: 1.62, width: 0.86, height: 1.3 },
] as const;

type DoorProps = (typeof DOORS)[number];

function DoorSign({ port }: { port: DoorProps["port"] }) {
  return <mesh geometry={signPlane} material={use(pictures)[port]} />;
}

function Door({ port, z, width, height, pose }: DoorProps & { pose: Pose }) {
  const leaf = useRef<Mesh>(null);

  useFrame(() => {
    if (port === 22 && leaf.current) leaf.current.position.y = -2.05 * pose.door;
  });

  return (
    <group position={[FRONT, 0, z]}>
      <Solid geometry={arch(width + 0.24, height + 0.14, 0.05)} paint="teal" />
      <Solid geometry={arch(width, height, 0.07)} paint="ink" />
      {/* It opens by sinking into the ground. */}
      <Solid
        ref={leaf}
        geometry={arch(width - 0.08, height - 0.05, 0.1)}
        paint={port === 22 ? "sun" : "rock"}
      />
      <group position={[-0.03, height + 0.32, 0]} rotation-y={-Math.PI / 2}>
        <Suspense fallback={null}>
          <DoorSign port={port} />
        </Suspense>
      </group>
    </group>
  );
}

function Led({
  position,
  index,
  pose,
}: {
  position: [number, number, number];
  index: number;
  pose: Pose;
}) {
  const light = useRef<Mesh>(null);

  useFrame(() => {
    if (!light.current) return;
    // Every light has its own start and speed, so they never blink together.
    const wave = Math.sin(pose.time * (1 + ((index * 1.7) % 3)) + index * 2.4);
    light.current.material = wave > -0.2 ? ledMaterial : ledOffMaterial;
  });

  return (
    <mesh
      ref={light}
      geometry={unitBox}
      material={ledMaterial}
      position={position}
      scale={0.11}
    />
  );
}

/** One floor of the tower: a server rack with three units. */
function Rack({
  width,
  depth,
  y,
  firstLed,
  pose,
}: {
  width: number;
  depth: number;
  y: number;
  firstLed: number;
  pose: Pose;
}) {
  return (
    <group position={[MIDDLE, y, 0]}>
      <Box size={[width, 1.6, depth]} at={[0, 0, 0]} paint="cream" />
      {[0.17, 0.67, 1.17].map((unitY, unit) => (
        <group key={unitY} position-y={unitY}>
          <Box
            size={[0.06, 0.27, depth * 0.8]}
            at={[-width / 2 - 0.01, 0, 0]}
            paint="ink"
          />
          <Box
            size={[width * 0.8, 0.27, 0.06]}
            at={[0, 0, depth / 2 + 0.01]}
            paint="ink"
          />
          {[0, 0.24, 0.48].map((shift, column) => {
            const led = { index: firstLed + unit * 3 + column, pose };
            return (
              <group key={shift} position-y={0.135}>
                <Led {...led} position={[-width / 2 - 0.05, 0, depth * 0.3 - shift]} />
                <Led {...led} position={[-width * 0.3 + shift, 0, depth / 2 + 0.05]} />
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}

export function Tower({
  pose,
  impostor = false,
}: {
  pose: Pose;
  impostor?: boolean;
}) {
  const tower = useRef<Group>(null);

  useFrame(() => {
    if (!tower.current) return;
    tower.current.visible = pose.impostor === impostor;
    tower.current.position.y = mix(GROUND, -12, pose.sunk);
    tower.current.rotation.z = pose.lean;
  });

  return (
    <group ref={tower}>
      <Box size={[3.4, 2.7, 4.7]} at={[MIDDLE, 0, 0]} paint="cream" />
      <Box size={[3.7, 0.24, 5]} at={[MIDDLE, 2.7, 0]} paint="teal" />
      <Rack width={2.8} depth={3.4} y={2.94} firstLed={0} pose={pose} />
      <Box size={[3, 0.18, 3.6]} at={[MIDDLE, 4.54, 0]} paint="teal" />
      <Rack width={2.1} depth={2.5} y={4.72} firstLed={9} pose={pose} />
      <Box size={[2.3, 0.18, 2.7]} at={[MIDDLE, 6.32, 0]} paint="teal" />
      <Cylinder top={0.8} height={0.55} at={[MIDDLE, 6.5, 0]} paint="cream" />
      <group position={[MIDDLE, 7.05, 0]} rotation-z={impostor ? 0.12 : 0}>
        <Solid geometry={dome} paint="teal" scale={0.95} />
        <Cylinder top={0.04} height={1} sides={8} at={[0, 0.9, 0]} paint="ink" />
        <Box size={[0.8, 0.42, 0.05]} at={[0.42, impostor ? 1.2 : 1.45, 0]} paint="red" />
      </group>
      {DOORS.map((door) => (
        <Door key={door.port} {...door} pose={pose} />
      ))}
      <Guard />
      {impostor && <Eyes pose={pose} />}
    </group>
  );
}

/** Angry eyes that open when the impostor is caught. They never turn red. */
function Eyes({ pose }: { pose: Pose }) {
  const eyes = useRef<Group>(null);

  useFrame(() => {
    if (eyes.current) eyes.current.visible = pose.reveal > 0;
  });

  return (
    <Palette value={materials}>
      <group
        ref={eyes}
        visible={false}
        position={[MIDDLE - 0.95, 3.8, 1.2]}
        rotation-y={-0.72}
      >
        {[-0.72, 0.72].map((x) => (
          <group key={x}>
            <Solid
              geometry={ball}
              paint="white"
              position={[x, 0, 0.95]}
              scale={[0.6, 0.6, 0.3]}
            />
            <Solid
              geometry={ball}
              paint="ink"
              position={[x * 0.86, -0.06, 1.22]}
              scale={[0.26, 0.26, 0.104]}
            />
            <Solid
              geometry={unitBox}
              paint="ink"
              position={[x, 0.55, 1.2]}
              rotation-z={x < 0 ? -0.42 : 0.42}
              scale={[1.15, 0.22, 0.16]}
            />
          </group>
        ))}
      </group>
    </Palette>
  );
}

const paints = Object.values(impostorMaterials).map((material) => ({
  material,
  calm: material.color.clone(),
}));
const RED = new Color(materials.red.color);

/** Almost the real tower: lighter trim and a crooked top. */
export function Impostor({ pose }: { pose: Pose }) {
  useFrame(() => {
    for (const { material, calm } of paints) {
      material.color.lerpColors(calm, RED, pose.reveal * 0.72);
    }
  });

  return (
    <Palette value={impostorMaterials}>
      <Tower pose={pose} impostor />
    </Palette>
  );
}
