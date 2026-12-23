import { Suspense, use } from "react";
import { Tree } from "./background";
import type { Pose } from "./driver";
import { Merged } from "./merged";
import {
  Box,
  Cylinder,
  GROUND,
  LAPTOP_X,
  pictures,
  screenPlane,
  SERVER_X,
} from "./parts";
import { Impostor, Tower } from "./tower";

export function Ground({ width }: { width: number }) {
  return (
    <>
      <Box size={[width, 1.4, width]} at={[0, -1.1, 0]} paint="rock" />
      <Box
        size={[width + 0.35, 0.5, width + 0.35]}
        at={[0, -0.32, 0]}
        paint="rock2"
      />
      <Box
        size={[width - 0.15, 0.2, width - 0.15]}
        at={[0, 0.3, 0]}
        paint="sand"
      />
    </>
  );
}

function Screen() {
  return (
    <mesh
      geometry={screenPlane}
      material={use(pictures).screen}
      position={[0, 1.2, 0.09]}
    />
  );
}

const LAPTOP = [-0.35, GROUND, -0.75] as const;
const LID = { position: [0, 0.16, -1], "rotation-x": -0.2 } as const;

/** Door 8080 stands where the letter box is in the other levels. */
export function LaptopIsland({ withDoor }: { withDoor: boolean }) {
  return (
    <group position-x={LAPTOP_X}>
      {/* The key makes `Merged` read its children again. */}
      <Merged key={String(withDoor)}>
        <Ground width={5.4} />
        <group position={LAPTOP}>
          <Box size={[3.5, 0.2, 2.2]} at={[0, 0, 0.1]} paint="cream" />
          <Box size={[3, 0.03, 1.05]} at={[0, 0.2, -0.2]} paint="ink" />
          <Box size={[0.95, 0.02, 0.55]} at={[0, 0.2, 0.8]} paint="sand" />
          <group {...LID}>
            <Box size={[3.5, 2.35, 0.16]} at={[0, 0, 0]} paint="cream" />
          </group>
        </group>
        {!withDoor && (
          <>
            <Cylinder
              top={0.06}
              height={0.8}
              sides={8}
              at={[0.9, GROUND, 2]}
              paint="ink"
            />
            <Box
              size={[0.62, 0.42, 0.42]}
              at={[0.9, GROUND + 0.75, 2]}
              paint="red"
            />
            <Tree x={2.1} z={1.9} size={0.6} />
          </>
        )}
        <Tree x={-2.1} z={1.5} />
        <Tree x={-1.3} z={2.05} size={0.75} />
        <Tree x={2.05} z={-2} size={0.9} />
      </Merged>
      <group position={LAPTOP}>
        <group {...LID}>
          <Suspense fallback={null}>
            <Screen />
          </Suspense>
        </group>
      </group>
    </group>
  );
}

export function ServerIsland({
  pose,
  withImpostor,
}: {
  pose: Pose;
  withImpostor: boolean;
}) {
  return (
    <group position-x={SERVER_X}>
      <Merged>
        <Ground width={6.1} />
        <Box size={[1.7, 0.05, 1.7]} at={[-2.1, GROUND, 0]} paint="cream" />
        <Tree x={-2.3} z={2.4} size={0.85} />
        <Tree x={-1.5} z={-2.5} />
        <Tree x={2.4} z={2.4} size={1.1} />
        <Tree x={1.5} z={2.65} size={0.7} />
      </Merged>
      <Tower pose={pose} />
      {withImpostor && <Impostor pose={pose} />}
    </group>
  );
}
