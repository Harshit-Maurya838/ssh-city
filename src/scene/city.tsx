"use client";

import { Canvas, invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { OrthographicCamera } from "three";
import type { LevelId } from "@/sim/types";
import { Clouds, FarTowers, Sailboat } from "./background";
import { Bridge, Ripples, Tunnel } from "./bridge";
import { Player, Spy } from "./characters";
import { createDriver, type Driver } from "./driver";
import { frame } from "./frame";
import { LaptopIsland, ServerIsland } from "./islands";
import { LabelRig, Labels, type Says } from "./labels";
import { GROUND, LAPTOP_X, SERVER_X } from "./parts";

export type CityProps = {
  /** Level 0 is the home page. */
  level: 0 | LevelId;
  /** The bridge and tunnel before a game takes over. Later changes are ignored. */
  bridgeUp?: boolean;
  tunnelSealed?: boolean;
  /** Speech bubbles. Not shown on the home page. */
  says?: Says;
  /** Gets the driver when the 3D view is ready, and null when it goes away. */
  connect?: (driver: Driver | null) => void;
};

const SEA = [0xf4a08a, 0xf4a08a, 0x2f7f8f, 0x7cc3dc];
const AIM_Y = 3.9;
const TURN = 0.72;

/** First in the Canvas, so everything else sees this frame's pose. */
function DriverRig({
  driver,
  connect,
}: {
  driver: Driver;
  connect: CityProps["connect"];
}) {
  useEffect(() => {
    connect?.(driver);
    return () => {
      connect?.(null);
      driver.stop();
    };
  }, [driver, connect]);

  useFrame((_, delta) => driver.tick(delta));
  return null;
}

function CameraRig({ intro }: { intro: boolean }) {
  useFrame(({ camera, size }) => {
    Object.assign(camera, frame(size.width, size.height, intro));
    camera.position.set(-Math.sin(TURN) * 20, AIM_Y + 13.2, Math.cos(TURN) * 20);
    camera.lookAt(0, AIM_Y, 0);
    (camera as OrthographicCamera).updateProjectionMatrix();
    // The labels need the new camera before the renderer updates it.
    camera.updateMatrixWorld();
  });
  return null;
}

function Light() {
  return (
    <>
      <hemisphereLight args={[0xffffff, 0xd98a86, 1.9]} />
      <directionalLight
        color={0xfff0d8}
        intensity={2.5}
        position={[-9, 17, 11]}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-normalBias={0.04}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />
    </>
  );
}

/** An opaque sheet in the sky colour, so anything below it is truly hidden. */
function Sea({ color }: { color: number }) {
  return (
    <>
      <color attach="background" args={[color]} />
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[240, 240]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial color={0x5a1a3a} opacity={0.24} />
      </mesh>
    </>
  );
}

export default function City({
  level,
  bridgeUp = false,
  tunnelSealed = false,
  says = {},
  connect,
}: CityProps) {
  const intro = level === 0;
  const labels = useRef<HTMLDivElement>(null);
  const [driver] = useState(() =>
    createDriver({ bridgeUp, tunnelSealed }, () => invalidate()),
  );

  return (
    <>
      <Canvas
        orthographic
        // `manual` stops the Canvas from resetting the edges CameraRig sets.
        camera={{ manual: true, near: -60, far: 120 }}
        dpr={[1, 2]}
        flat
        frameloop="demand"
        gl={{ powerPreference: "low-power" }}
        shadows="percentage"
      >
        <DriverRig driver={driver} connect={connect} />
        <CameraRig intro={intro} />
        {!intro && <LabelRig layerRef={labels} says={says} />}
        <Light />
        <Sea color={SEA[level]} />
        <Ripples x={LAPTOP_X} size={5.5} />
        <Ripples x={SERVER_X} size={6.2} />
        <LaptopIsland />
        <ServerIsland />
        <Bridge pose={driver.pose} />
        <Tunnel pose={driver.pose} />
        {intro ? (
          <Player position={[-1.2, GROUND, 0]} rotation-y={Math.PI / 2} />
        ) : (
          <Player position={[LAPTOP_X + 1.75, GROUND, 0.4]} rotation-y={-0.5} />
        )}
        <Spy />
        <Sailboat />
        <Clouds intro={intro} />
        <FarTowers sea={SEA[level]} intro={intro} />
      </Canvas>
      {!intro && <Labels layerRef={labels} says={says} />}
    </>
  );
}
