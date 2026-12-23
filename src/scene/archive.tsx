import { useFrame } from "@react-three/fiber";
import { Suspense, use, useRef } from "react";
import type { Group, Mesh } from "three";
import { Ripples } from "./bridge";
import type { Pose } from "./driver";
import { Ground } from "./islands";
import { Merged } from "./merged";
import { parcelAt } from "./motion";
import {
  arch,
  Box,
  GROUND,
  pictures,
  ringArch,
  signPlane,
  Solid,
  tunnelMaterial,
  tunnelShell,
} from "./parts";
import { ARCHIVE_PLACE, LAPTOP_DOOR, TUNNEL_JOIN } from "./places";

type Vec3 = [number, number, number];

/** `position` and `turn` are for a sign that faces the camera side. */
function Sign({ port, position, turn = 0 }: { port: 80 | 8080; position: Vec3; turn?: number }) {
  return (
    <mesh
      geometry={signPlane}
      material={use(pictures)[port]}
      position={position}
      rotation-y={turn}
    />
  );
}

const ISLAND = 3.8;
/** The footbridge fills the water between the two islands. */
const WATER = -3.05 - (ARCHIVE_PLACE.z + ISLAND / 2);

/** A walled house behind the tower. Its bridge has no tunnel, so no encryption. */
export function Archive({ pose }: { pose: Pose }) {
  return (
    <group position={[ARCHIVE_PLACE.x, 0, ARCHIVE_PLACE.z]}>
      <Ripples x={0} size={ISLAND} pose={pose} />
      <Merged>
        <Ground width={ISLAND} />
        <group position-y={GROUND}>
          <Box size={[2, 1.75, 1.5]} at={[0, 0, -0.5]} paint="cream" />
          <Box size={[2.25, 0.2, 1.75]} at={[0, 1.75, -0.5]} paint="teal" />
          <Box size={[1.4, 0.5, 1]} at={[0, 1.95, -0.5]} paint="cream" />
          <Box size={[1.65, 0.16, 1.25]} at={[0, 2.45, -0.5]} paint="teal" />
          <group position-z={0.25} rotation-y={Math.PI / 2}>
            <Solid geometry={arch(0.94, 1.14, 0.05)} paint="teal" />
            <Solid geometry={arch(0.7, 1, 0.07)} paint="ink" />
            <Solid geometry={arch(0.62, 0.95, 0.1)} paint="rock" />
          </group>
          {/* The wall, with a gate at the footbridge. */}
          <Box size={[3.4, 0.7, 0.2]} at={[0, 0, -1.6]} paint="rock" />
          {[-1, 1].map((side) => (
            <group key={side}>
              <Box size={[0.2, 0.7, 3.4]} at={[side * 1.6, 0, 0]} paint="rock" />
              <Box size={[1.1, 0.7, 0.2]} at={[side * 1.1, 0, 1.6]} paint="rock" />
              <Box size={[0.3, 0.95, 0.3]} at={[side * 0.6, 0, 1.6]} paint="teal" />
              <Box
                size={[0.12, 0.2, WATER]}
                at={[side * 0.5, 0, (ISLAND + WATER) / 2]}
                paint="teal"
              />
            </group>
          ))}
          <Box
            size={[1.15, 0.2, WATER + 0.1]}
            at={[0, -0.2, (ISLAND + WATER) / 2]}
            paint="cream"
          />
        </group>
      </Merged>
      <Suspense fallback={null}>
        <Sign port={80} position={[0, GROUND + 1.42, 0.27]} />
      </Suspense>
    </group>
  );
}

const ACROSS = TUNNEL_JOIN.x - LAPTOP_DOOR.x;
const ALONG = TUNNEL_JOIN.z - LAPTOP_DOOR.z;
const LENGTH = Math.hypot(ACROSS, ALONG);

/** Door 8080 and the small tunnel that joins the big one. */
export function LaptopDoor({ pose }: { pose: Pose }) {
  const leaf = useRef<Mesh>(null);
  const tunnel = useRef<Group>(null);

  useFrame(() => {
    if (leaf.current) leaf.current.position.y = -1.35 * pose.forward;
    if (!tunnel.current) return;
    tunnel.current.visible = pose.forward > 0;
    tunnel.current.scale.x = Math.max(0.001, pose.forward);
  });

  return (
    <group
      position={[LAPTOP_DOOR.x, GROUND, LAPTOP_DOOR.z]}
      rotation-y={-Math.atan2(ALONG, ACROSS)}
    >
      <Merged>
        <Solid geometry={arch(1.14, 1.34, 0.12)} paint="teal" />
        <Solid geometry={arch(0.9, 1.2, 0.14)} paint="ink" />
        <Box size={[0.1, 0.54, 1]} at={[-0.06, 1.3, 0]} paint="teal" />
      </Merged>
      <Solid
        ref={leaf}
        geometry={arch(0.82, 1.15, 0.17)}
        paint="sun"
      />
      <Suspense fallback={null}>
        <Sign port={8080} position={[-0.13, 1.57, 0]} turn={-Math.PI / 2} />
      </Suspense>
      <group ref={tunnel} visible={false}>
        <group scale-y={1.75}>
          <mesh
            geometry={tunnelShell}
            material={tunnelMaterial}
            position-x={LENGTH / 2}
            rotation-z={Math.PI / 2}
            scale={[0.5, LENGTH, 0.5]}
          />
          <Merged>
            {[0.25, 0.5, 0.75].map((place) => (
              <Solid
                key={place}
                geometry={ringArch}
                paint="teal"
                position-x={LENGTH * place}
                rotation-y={Math.PI / 2}
                scale={0.5}
              />
            ))}
          </Merged>
        </group>
      </group>
    </group>
  );
}

/** The question for the archive. It comes back with a page. */
export function Parcel({ pose }: { pose: Pose }) {
  const parcel = useRef<Group>(null);
  const page = useRef<Group>(null);

  useFrame(() => {
    if (!parcel.current || !page.current) return;
    const { size, to, flight } = pose.parcel;
    parcel.current.visible = size > 0;
    parcel.current.position.copy(parcelAt(to, flight));
    parcel.current.scale.setScalar(Math.max(0.001, size));
    page.current.visible = pose.parcel.page;
  });

  return (
    <group ref={parcel} visible={false}>
      {/* Turned to the camera's normal place. */}
      <group rotation-y={-0.72}>
        <Merged>
          <Box size={[0.55, 0.45, 0.55]} at={[0, 0, 0]} paint="red" />
          <Box size={[0.57, 0.47, 0.12]} at={[0, 0, 0]} paint="sun" />
        </Merged>
        <group ref={page} visible={false} position-y={0.4}>
          <Merged>
            <Box size={[0.6, 0.65, 0.06]} at={[0, 0, 0]} paint="white" />
            {[0.2, 0.34, 0.48].map((y) => (
              <Box key={y} size={[0.4, 0.05, 0.02]} at={[0, y, 0.04]} paint="ink" />
            ))}
          </Merged>
        </group>
      </group>
    </group>
  );
}
