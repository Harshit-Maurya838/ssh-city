import {
  Box,
  GROUND,
  LAPTOP_X,
  ringArch,
  rippleMaterial,
  rippleSquare,
  SERVER_X,
  Solid,
  tunnelMaterial,
  tunnelShell,
} from "./parts";

const COUNT = 8;
const START = LAPTOP_X + 2.62;
const END = SERVER_X - 2.98;
const STEP = (END - START) / COUNT;
const LENGTH = END - START;
/** Low enough for the sea to hide the railings too. */
const LOWERED = -2.2;

const slabs = Array.from({ length: COUNT }, (_, index) => index);
const rings = Array.from({ length: COUNT + 1 }, (_, index) => index);

/** The bridge is the connection. */
export function Bridge({ up }: { up: boolean }) {
  return slabs.map((index) => (
    <group
      key={index}
      position={[START + STEP * (index + 0.5), up ? 0 : LOWERED, 0]}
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
export function Tunnel({ sealed }: { sealed: boolean }) {
  return (
    <group position={[(START + END) / 2, GROUND, 0]} scale-y={1.75}>
      <mesh
        geometry={tunnelShell}
        material={tunnelMaterial}
        rotation-z={Math.PI / 2}
        scale-y={LENGTH}
        visible={sealed}
      />
      {rings.map((index) => (
        <Solid
          key={index}
          geometry={ringArch}
          paint="teal"
          position-x={STEP * index - LENGTH / 2}
          rotation-y={Math.PI / 2}
          visible={sealed}
        />
      ))}
    </group>
  );
}

/** Three pale squares on the water around an island. */
export function Ripples({ x, size }: { x: number; size: number }) {
  return [0, 1 / 3, 2 / 3].map((phase) => (
    <mesh
      key={phase}
      geometry={rippleSquare}
      material={rippleMaterial}
      position={[x, 0.03, 0]}
      rotation-x={-Math.PI / 2}
      scale={size * 0.7072 * (1.04 + phase * 0.22)}
    />
  ));
}
